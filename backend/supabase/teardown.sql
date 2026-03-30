-- Football2 / Pépite — Remove objects created by setup.sql
-- Run in Supabase SQL Editor as postgres.
--
-- NOTE: Supabase blocks DELETE on storage.objects / storage.buckets from SQL
-- (error 42501 — use Storage API or Dashboard). Steps below split SQL + UI.

-- ═══════════════════════════════════════════════════════════════════
-- STEP A — Run this block in SQL Editor (should succeed)
-- ═══════════════════════════════════════════════════════════════════

-- Storage RLS policies we added (safe to drop even if buckets remain)
drop policy if exists "avatars_select_all" on storage.objects;
drop policy if exists "avatars_insert_all" on storage.objects;
drop policy if exists "videos_select_all" on storage.objects;
drop policy if exists "videos_insert_all" on storage.objects;

-- Public tables (CASCADE removes RLS policies and indexes on these tables)
drop table if exists public.mandate_proposals cascade;
drop table if exists public.club_needs cascade;
drop table if exists public.profiles cascade;

-- ═══════════════════════════════════════════════════════════════════
-- STEP B — Storage buckets (Dashboard only; SQL DELETE is not allowed)
-- ═══════════════════════════════════════════════════════════════════
-- 1) Open: Project → Storage
-- 2) Open bucket "avatars" → select all objects → Delete (or empty folder)
-- 3) Repeat for bucket "videos"
-- 4) Bucket menu (⋯) → Delete bucket → confirm for "avatars" and "videos"
--
-- If a bucket no longer exists, ignore — STEP A already removed our policies.
