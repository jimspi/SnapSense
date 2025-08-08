# Snap→Sense (MVP)

## Prereqs
- Node 18+, npm
- Expo account (optional for builds)
- Supabase project (get URL + anon key + service role)
- OpenAI API key

## 1) Clone & install
```bash
npm i
cp .env.example .env
# fill in env values
```

## 2) Supabase setup
- In Dashboard → SQL editor: paste `supabase/schema.sql` and run.
- Storage: create bucket `media` (private). (Optional) create public bucket `thumbs`.
- Edge Functions: create `upload-url` and `process` with code in `supabase/functions/*`.
  - Set env vars: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE`, `OPENAI_API_KEY`.

## 3) Run app
```bash
npm run dev
```
Open on device with Expo Go or run iOS/Android.

## Flow
- Login with magic link.
- Tap **+ Upload** to select photo/video.
- App asks `upload-url` → gets signed URL + `mediaId`.
- App uploads bytes to Storage; calls `process`.
- `process` fetches file, asks OpenAI for summary/suggestions/tags → inserts into `media_analysis`.
- Detail screen polls until the analysis appears.

## Notes
- For production, replace naive OpenAI payload with proper vision input (use base64 or hosted URL). Add retry and rate limiting. Consider cost controls and size limits.