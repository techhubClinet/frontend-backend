-- Fix "new row violates row-level security policy for table profiles" (browser fallback / anon key)
-- Run once in Supabase → SQL Editor after creating public.profiles.
-- Also ensures anon + authenticated can read/write rows (dev-friendly; tighten in production).

alter table public.profiles enable row level security;

-- Remove any existing policies (including misnamed ones from experiments)
do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', pol.policyname);
  end loop;
end $$;

create policy "profiles_select_all"
on public.profiles
for select
to anon, authenticated
using (true);

create policy "profiles_insert_all"
on public.profiles
for insert
to anon, authenticated
with check (true);

create policy "profiles_update_all"
on public.profiles
for update
to anon, authenticated
using (true)
with check (true);

create policy "profiles_delete_all"
on public.profiles
for delete
to anon, authenticated
using (true);

-- Table created only via SQL sometimes lacks API role grants
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.profiles to anon, authenticated;
