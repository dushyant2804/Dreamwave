-- Dreamwave: repair owner INSERT access for stories.
-- Run this once in Supabase Dashboard > SQL Editor.
-- This does not expose stories to other users; it only permits an authenticated
-- user to insert a story row when owner_id matches their own auth.uid().

drop policy if exists "story owner can create" on public.stories;
drop policy if exists "dreamwave authenticated owner insert" on public.stories;

create policy "dreamwave authenticated owner insert"
on public.stories
for insert
to authenticated
with check (owner_id = (select auth.uid()));

-- Keep row-level security enabled.
alter table public.stories enable row level security;
