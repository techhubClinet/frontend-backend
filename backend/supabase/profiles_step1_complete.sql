-- ═══════════════════════════════════════════════════════════════════
-- STEP 1 — public.profiles (table + indexes + RLS for inserts)
-- Run the whole block in Supabase SQL Editor → Run
-- ═══════════════════════════════════════════════════════════════════

-- 1) Table (safe if you already created it)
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
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_created_at on public.profiles (created_at desc);
create index if not exists idx_profiles_role on public.profiles (role);

-- 2) RLS — anon + authenticated (page HTML avec clé anon). Le backend avec
--    SUPABASE_SERVICE_ROLE_KEY contourne RLS et n’a pas besoin de ces policies.
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all"
on public.profiles for select to anon, authenticated using (true);

drop policy if exists "profiles_insert_all" on public.profiles;
create policy "profiles_insert_all"
on public.profiles for insert to anon, authenticated with check (true);

drop policy if exists "profiles_update_all" on public.profiles;
create policy "profiles_update_all"
on public.profiles for update to anon, authenticated using (true) with check (true);

drop policy if exists "profiles_delete_all" on public.profiles;
create policy "profiles_delete_all"
on public.profiles for delete to anon, authenticated using (true);

-- 3) Optional sanity check (should return 1 row)
-- insert into public.profiles (id, role, nom, email)
-- values ('_test_delete_me', 'joueur', 'Test SQL', 'test-sql@example.com');
-- select id, nom, email from public.profiles where id = '_test_delete_me';
-- delete from public.profiles where id = '_test_delete_me';
