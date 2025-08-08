import { View, Text, Pressable, FlatList, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { router } from 'expo-router';

interface Item { id: string; storage_path: string; media_type: 'image'|'video'; created_at: string }

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);

  async function pickAndUpload() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.All, quality: 0.9 });
    if (res.canceled) return;
    const asset = res.assets[0];
    const mediaType = (asset as any).type === 'video' ? 'video' : 'image';

    const fn = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/upload-url`;
    const token = (await supabase.auth.getSession()).data.session?.access_token;
    const r = await fetch(fn, { method: 'POST', headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ mediaType }) });
    const data = await r.json();

    const file = await fetch(asset.uri);
    const blob = await file.blob();
    await fetch(data.signedUrl, { method: 'PUT', body: blob, headers: { 'content-type': blob.type || 'application/octet-stream' } });

    await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/process`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ mediaId: data.mediaId }) });

    loadItems();
  }

  async function loadItems() {
    const { data, error } = await supabase.from('media_items').select('id, storage_path, media_type, created_at').order('created_at', { ascending: false }).limit(50);
    if (!error && data) setItems(data as Item[]);
  }

  useEffect(() => { loadItems(); }, []);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: 22, fontWeight: '700' }}>Your Captures</Text>
        <Pressable onPress={pickAndUpload} style={{ backgroundColor: '#111827', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 }}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>+ Upload</Text>
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/item/${item.id}`)} style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee', flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Image source={{ uri: `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/thumbs/${item.storage_path}.jpg?token=dev` }} style={{ width: 64, height: 64, borderRadius: 8, backgroundColor: '#f1f5f9' }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600' }}>{item.media_type.toUpperCase()}</Text>
              <Text style={{ color: '#64748b' }}>{new Date(item.created_at).toLocaleString()}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}