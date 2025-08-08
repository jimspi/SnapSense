import { useEffect, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

interface Analysis { summary: string; suggestions: { text: string; why?: string; urgency?: string }[]; tags: string[] }

export default function Item() {
  const { id } = useLocalSearchParams();
  const [data, setData] = useState<Analysis | null>(null);

  async function load() {
    const { data } = await supabase.from('media_analysis').select('summary, suggestions, labels').eq('media_id', id).maybeSingle();
    if (data) setData({ summary: (data as any).summary, suggestions: (data as any).suggestions, tags: (data as any).labels });
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [id]);

  if (!data) return <View style={{ padding: 16 }}><Text>Processing…</Text></View>;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: '700' }}>Summary</Text>
      <Text>{data.summary}</Text>

      <Text style={{ fontSize: 20, fontWeight: '700', marginTop: 12 }}>Suggestions</Text>
      {data.suggestions?.map((s, idx) => (
        <Text key={idx}>• {s.text} {s.why ? `— ${s.why}` : ''} {s.urgency ? `(${s.urgency})` : ''}</Text>
      ))}

      <Text style={{ fontSize: 20, fontWeight: '700', marginTop: 12 }}>Tags</Text>
      <Text>{data.tags?.join(', ')}</Text>
    </ScrollView>
  );
}