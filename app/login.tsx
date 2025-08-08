import { useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { supabase } from '../lib/supabase';
import { Link } from 'expo-router';

export default function Login() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendMagicLink() {
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: 'snapsense://home' } });
    if (error) setError(error.message); else setSent(true);
  }

  return (
    <View style={{ flex: 1, padding: 24, gap: 16, justifyContent: 'center' }}>
      <Text style={{ fontSize: 28, fontWeight: '700' }}>Snap→Sense</Text>
      <Text>Sign in with your email (magic link)</Text>
      <TextInput
        placeholder="you@email.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        style={{ borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 8 }}
      />
      <Pressable onPress={sendMagicLink} style={{ backgroundColor: '#111827', padding: 14, borderRadius: 10 }}>
        <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '700' }}>Send Link</Text>
      </Pressable>
      {sent && <Text>Check your email for the sign-in link.</Text>}
      {error && <Text style={{ color: 'red' }}>{error}</Text>}
      <Link href="/home" asChild>
        <Pressable><Text style={{ textAlign: 'center', marginTop: 20 }}>Skip (dev)</Text></Pressable>
      </Link>
    </View>
  );
}