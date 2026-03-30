-- Recreate only public.mandate_proposals (+ RLS for anon)
-- Run in Supabase SQL Editor after teardown or if you see PGRST205 / "table not in schema cache"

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
on public.mandate_proposals for select to anon using (true);

drop policy if exists "mandate_proposals_insert_all" on public.mandate_proposals;
create policy "mandate_proposals_insert_all"
on public.mandate_proposals for insert to anon with check (true);

drop policy if exists "mandate_proposals_update_all" on public.mandate_proposals;
create policy "mandate_proposals_update_all"
on public.mandate_proposals for update to anon using (true) with check (true);

drop policy if exists "mandate_proposals_delete_all" on public.mandate_proposals;
create policy "mandate_proposals_delete_all"
on public.mandate_proposals for delete to anon using (true);

-- Optional: confirm (should return 0 rows until you submit the form)
-- select * from public.mandate_proposals limit 5;
