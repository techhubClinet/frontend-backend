-- Store up to 3 player highlight videos (public Storage URLs). Run in Supabase SQL Editor.
alter table public.profiles add column if not exists video_urls jsonb default '[]'::jsonb;

comment on column public.profiles.video_urls is 'Array of public URLs (Supabase Storage) for up to 3 highlight videos; video_url remains primary/legacy first link.';
