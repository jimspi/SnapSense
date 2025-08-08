create extension if not exists pgcrypto;

create table if not exists media_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  storage_path text not null,
  media_type text check (media_type in ('image','video')) not null,
  duration_seconds int,
  captured_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists media_analysis (
  id uuid primary key default gen_random_uuid(),
  media_id uuid references media_items(id) on delete cascade,
  ocr_text text,
  labels jsonb,
  entities jsonb,
  summary text,
  suggestions jsonb,
  confidence float,
  created_at timestamptz default now()
);

alter table media_items enable row level security;
alter table media_analysis enable row level security;

create policy "media_items_owner" on media_items
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "media_analysis_owner" on media_analysis
for select using (
  exists(select 1 from media_items mi where mi.id = media_id and mi.user_id = auth.uid())
);