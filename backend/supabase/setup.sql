-- Football2 Supabase setup
-- Run in Supabase SQL Editor (your project, e.g. dlbekctgiqwhbjqmxtvm)

-- 1) profiles table (used by /api/football/profiles/upsert)
create table if not exists public.profiles (
  id text primary key,
  role text not null,
  nom text not null,
  email text not null,
  tel text,
  poste text,
  club text,
  photo_url text,
  video_url text,
  youtube_link text,
  video_urls jsonb default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_created_at on public.profiles (created_at desc);
create index if not exists idx_profiles_role on public.profiles (role);

alter table public.profiles enable row level security;

-- MVP / dev : anon + authenticated. En prod, restreindre selon auth.uid().
-- Le backend Node doit utiliser SUPABASE_SERVICE_ROLE_KEY (contourne RLS).
drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all"
on public.profiles
for select
to anon, authenticated
using (true);

drop policy if exists "profiles_insert_all" on public.profiles;
create policy "profiles_insert_all"
on public.profiles
for insert
to anon, authenticated
with check (true);

drop policy if exists "profiles_update_all" on public.profiles;
create policy "profiles_update_all"
on public.profiles
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "profiles_delete_all" on public.profiles;
create policy "profiles_delete_all"
on public.profiles
for delete
to anon, authenticated
using (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.profiles to anon, authenticated;

-- 2) club_needs table
create table if not exists public.club_needs (
  id text primary key,
  club_name text not null,
  position text not null,
  age_min int not null default 16,
  age_max int not null default 35,
  required_traits text,
  style_of_play text,
  source text default 'manual',
  urgency text default 'normal',
  budget text,
  league text,
  country text,
  "desc" text,
  logo text default '🏴',
  created_at timestamptz not null default now()
);

create index if not exists idx_club_needs_created_at on public.club_needs (created_at desc);

-- 3) RLS policies for anon testing (adjust for production security)
alter table public.club_needs enable row level security;

drop policy if exists "club_needs_select_all" on public.club_needs;
create policy "club_needs_select_all"
on public.club_needs
for select
to anon
using (true);

drop policy if exists "club_needs_insert_all" on public.club_needs;
create policy "club_needs_insert_all"
on public.club_needs
for insert
to anon
with check (true);

drop policy if exists "club_needs_update_all" on public.club_needs;
create policy "club_needs_update_all"
on public.club_needs
for update
to anon
using (true)
with check (true);

drop policy if exists "club_needs_delete_all" on public.club_needs;
create policy "club_needs_delete_all"
on public.club_needs
for delete
to anon
using (true);

-- 3b) mandate_proposals — formulaire « Proposition de mandat » (intermédiaire)
create table if not exists public.mandate_proposals (
  id text primary key,
  agent_name text not null,
  email text not null,
  player_concerned text not null,
  mandate_type text not null,
  message text,
  photo_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_mandate_proposals_created_at on public.mandate_proposals (created_at desc);

alter table public.mandate_proposals enable row level security;

drop policy if exists "mandate_proposals_select_all" on public.mandate_proposals;
create policy "mandate_proposals_select_all"
on public.mandate_proposals
for select
to anon
using (true);

drop policy if exists "mandate_proposals_insert_all" on public.mandate_proposals;
create policy "mandate_proposals_insert_all"
on public.mandate_proposals
for insert
to anon
with check (true);

drop policy if exists "mandate_proposals_update_all" on public.mandate_proposals;
create policy "mandate_proposals_update_all"
on public.mandate_proposals
for update
to anon
using (true)
with check (true);

drop policy if exists "mandate_proposals_delete_all" on public.mandate_proposals;
create policy "mandate_proposals_delete_all"
on public.mandate_proposals
for delete
to anon
using (true);

-- 4) Storage buckets for media uploads
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('videos', 'videos', true)
on conflict (id) do nothing;

-- 5) Storage RLS policies for anon testing
drop policy if exists "avatars_select_all" on storage.objects;
create policy "avatars_select_all"
on storage.objects
for select
to anon
using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_all" on storage.objects;
create policy "avatars_insert_all"
on storage.objects
for insert
to anon
with check (bucket_id = 'avatars');

drop policy if exists "videos_select_all" on storage.objects;
create policy "videos_select_all"
on storage.objects
for select
to anon
using (bucket_id = 'videos');

drop policy if exists "videos_insert_all" on storage.objects;
create policy "videos_insert_all"
on storage.objects
for insert
to anon
with check (bucket_id = 'videos');
