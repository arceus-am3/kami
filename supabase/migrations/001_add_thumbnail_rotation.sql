-- Run this once in Supabase Dashboard → SQL Editor.
-- Use 0 for normal, 90 for right, 180 for upside-down, -90 for left.
alter table public.edits
add column if not exists thumbnail_rotation integer not null default 0;
