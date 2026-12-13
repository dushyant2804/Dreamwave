-- Dreamwave: safely migrate legacy device-only stories.
-- Run this entire file in Supabase Dashboard > SQL Editor.
-- The function is callable only by signed-in users and rejects any row whose
-- owner_id is not the caller's auth.uid(). It does not make stories public.

create or replace function public.migrate_legacy_stories(p_stories jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_story jsonb;
  v_inserted integer := 0;
  v_row_count integer;
  v_story_id uuid;
  v_character_id uuid;
  v_title text;
begin
  if v_user_id is null then
    raise exception 'Sign in is required to migrate stories';
  end if;

  if p_stories is null or jsonb_typeof(p_stories) <> 'array' then
    raise exception 'Invalid legacy story data';
  end if;

  for v_story in
    select value from jsonb_array_elements(p_stories)
  loop
    if (v_story->>'owner_id') is distinct from v_user_id::text then
      raise exception 'A legacy story owner does not match the signed-in account';
    end if;

    begin
      v_story_id := (v_story->>'id')::uuid;
      v_character_id := nullif(v_story->>'character_id', '')::uuid;
    exception when others then
      raise exception 'A legacy story contains an invalid ID';
    end;

    if v_story_id is null then
      raise exception 'A legacy story is missing its ID';
    end if;

    -- Preserve the character link only when that character belongs to this user.
    if v_character_id is not null and not exists (
      select 1 from public.characters c
      where c.id = v_character_id and c.owner_id = v_user_id
    ) then
      v_character_id := null;
    end if;

    v_title := coalesce(nullif(v_story->>'title', ''), 'Untitled story');

    insert into public.stories (id, owner_id, character_id, title)
    values (v_story_id, v_user_id, v_character_id, v_title)
    on conflict (id) do nothing;

    get diagnostics v_row_count = row_count;
    v_inserted := v_inserted + v_row_count;
  end loop;

  return v_inserted;
end;
$$;

revoke all on function public.migrate_legacy_stories(jsonb) from public;
grant execute on function public.migrate_legacy_stories(jsonb) to authenticated;


-- Normal story creation must also be allowed for the authenticated owner.
-- This policy grants no access to other users' stories.
drop policy if exists "story owner can create" on public.stories;
drop policy if exists "dreamwave authenticated owner insert" on public.stories;
create policy "dreamwave authenticated owner insert"
on public.stories
for insert
to authenticated
with check (owner_id = (select auth.uid()));

-- Keep row-level security enabled; ordinary app access remains owner/member scoped.
alter table public.stories enable row level security;

 
-- Securely create a normal story without relying on a browser-side INSERT policy.
-- Only the authenticated account can create a story owned by itself.
create or replace function public.create_story_secure(
  p_story_id uuid,
  p_character_id uuid,
  p_title text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_story_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sign in is required to create a story';
  end if;

  if p_story_id is null then
    raise exception 'Story ID is required';
  end if;

  if p_character_id is not null and not exists (
    select 1 from public.characters c
    where c.id = p_character_id and c.owner_id = v_user_id
  ) then
    raise exception 'Character not found in this account';
  end if;

  insert into public.stories (id, owner_id, character_id, title)
  values (p_story_id, v_user_id, p_character_id, coalesce(nullif(trim(p_title), ''), 'Untitled story'))
  returning id into v_story_id;

  return v_story_id;
end;
$$;

revoke all on function public.create_story_secure(uuid, uuid, text) from public;
grant execute on function public.create_story_secure(uuid, uuid, text) to authenticated;

