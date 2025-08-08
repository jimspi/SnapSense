// Deno/Edge function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey, { global: { headers: { Authorization: req.headers.get('Authorization')! } } });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });

  const { mediaType } = await req.json();
  const path = `${user.id}/${crypto.randomUUID()}`;

  const { data: row, error: dberr } = await supabase.from('media_items').insert({ user_id: user.id, storage_path: path, media_type: mediaType }).select('id').single();
  if (dberr) return new Response(JSON.stringify({ error: dberr.message }), { status: 400, headers: corsHeaders });

  const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE')!);
  const { data: signed, error } = await admin.storage.from('media').createSignedUploadUrl(path);
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 400, headers: corsHeaders });

  return new Response(JSON.stringify({ signedUrl: signed.signedUrl, mediaId: row.id, path }), { headers: { 'content-type': 'application/json', ...corsHeaders } });
});