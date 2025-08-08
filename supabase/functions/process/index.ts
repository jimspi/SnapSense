import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE')!;
  const supabase = createClient(supabaseUrl, supabaseKey, { global: { headers: { Authorization: req.headers.get('Authorization')! } } });
  const admin = createClient(supabaseUrl, adminKey);

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });

  const { mediaId } = await req.json();
  const { data: item } = await supabase.from('media_items').select('id, storage_path, media_type').eq('id', mediaId).single();
  if (!item) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: corsHeaders });

  const { data: file } = await admin.storage.from('media').download(item.storage_path);
  const bytes = file ? new Uint8Array(await file.arrayBuffer()) : undefined;

  const payload: any = {
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: 'You analyze a single user photo or video frame. Return JSON with summary, suggestions (3-7), tags (3-8). Do not invent facts.' },
      { role: 'user', content: [
        { type: 'input_text', text: 'Analyze the attached media and extract OCR if visible.' },
        { type: 'input_image', image_data: Array.from(bytes || []) }
      ] }
    ],
    temperature: 0.2
  };

  const openaiKey = Deno.env.get('OPENAI_API_KEY')!;
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${openaiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const j = await r.json();

  let result: any = {};
  try {
    const text = j.choices?.[0]?.message?.content || '{}';
    result = JSON.parse(text);
  } catch (_) {
    result = { summary: 'Unable to parse result', suggestions: [], tags: [] };
  }

  await admin.from('media_analysis').insert({ media_id: mediaId, summary: result.summary, suggestions: result.suggestions, labels: result.tags, entities: result.entities, confidence: 0.7 });

  return new Response(JSON.stringify({ status: 'ok' }), { headers: { 'content-type': 'application/json', ...corsHeaders } });
});