-- Dreamwave private-by-default database foundation
-- Run this entire file in Supabase SQL Editor. Safe to run once on a fresh project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  gender text not null,
  age integer not null check (age >= 18 and age <= 120),
  bio text not null default '',
  setting text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  character_id uuid references public.characters(id) on delete set null,
  title text not null default 'Untitled story',
  is_shared boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.story_participants (
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'participant' check (role in ('owner','participant')),
  joined_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  sender_id uuid references auth.users(id) on delete set null,
  role text not null check (role in ('user','assistant','system')),
  content text not null check (char_length(content) between 1 and 12000),
  created_at timestamptz not null default now()
);

create table if not exists public.story_invites (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  max_uses integer not null default 1 check (max_uses between 1 and 20),
  uses integer not null default 0 check (uses >= 0),
  created_at timestamptz not null default now()
);

create index if not exists stories_owner_updated_idx on public.stories(owner_id, updated_at desc);
create index if not exists messages_story_created_idx on public.messages(story_id, created_at);
create index if not exists participants_user_idx on public.story_participants(user_id);

-- Create a profile automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.stories enable row level security;
alter table public.story_participants enable row level security;
alter table public.messages enable row level security;
alter table public.story_invites enable row level security;

-- Profiles are visible only to their owner.
drop policy if exists "profile owner access" on public.profiles;
create policy "profile owner access" on public.profiles
for all to authenticated using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- Characters are always private to their owner.
drop policy if exists "character owner access" on public.characters;
create policy "character owner access" on public.characters
for all to authenticated using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

-- A story is visible to its owner or an explicitly added participant.
drop policy if exists "story members can read" on public.stories;
create policy "story members can read" on public.stories
for select to authenticated using (
  owner_id = (select auth.uid()) or exists (
    select 1 from public.story_participants p
    where p.story_id = id and p.user_id = (select auth.uid())
  )
);
drop policy if exists "story owner can create" on public.stories;
create policy "story owner can create" on public.stories
for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists "story owner can update" on public.stories;
create policy "story owner can update" on public.stories
for update to authenticated using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
drop policy if exists "story owner can delete" on public.stories;
create policy "story owner can delete" on public.stories
for delete to authenticated using (owner_id = (select auth.uid()));

-- Participants can see their own membership. Only story owners can add/remove others.
drop policy if exists "members can view membership" on public.story_participants;
create policy "members can view membership" on public.story_participants
for select to authenticated using (
  user_id = (select auth.uid()) or exists (
    select 1 from public.stories s
    where s.id = story_id and s.owner_id = (select auth.uid())
  )
);
drop policy if exists "owner manages participants" on public.story_participants;
create policy "owner manages participants" on public.story_participants
for all to authenticated using (exists (
  select 1 from public.stories s
  where s.id = story_id and s.owner_id = (select auth.uid())
)) with check (exists (
  select 1 from public.stories s
  where s.id = story_id and s.owner_id = (select auth.uid())
));

-- Messages are readable only by the story owner and accepted participants.
drop policy if exists "story members can read messages" on public.messages;
create policy "story members can read messages" on public.messages
for select to authenticated using (exists (
  select 1 from public.stories s where s.id = story_id and (
    s.owner_id = (select auth.uid()) or exists (
      select 1 from public.story_participants p
      where p.story_id = s.id and p.user_id = (select auth.uid())
    )
  )
));
drop policy if exists "story members can send messages" on public.messages;
create policy "story members can send messages" on public.messages
for insert to authenticated with check (
  sender_id = (select auth.uid()) and role = 'user' and exists (
    select 1 from public.stories s where s.id = story_id and (
      s.owner_id = (select auth.uid()) or exists (
        select 1 from public.story_participants p
        where p.story_id = s.id and p.user_id = (select auth.uid())
      )
    )
  )
);
-- Assistant/system messages will be inserted only by a trusted server later.

-- Invite rows are private to the story owner; raw invite tokens are never stored.
drop policy if exists "story owner manages invites" on public.story_invites;
create policy "story owner manages invites" on public.story_invites
for all to authenticated using (exists (
  select 1 from public.stories s where s.id = story_id and s.owner_id = (select auth.uid())
)) with check (created_by = (select auth.uid()) and exists (
  select 1 from public.stories s where s.id = story_id and s.owner_id = (select auth.uid())
));

-- Create a one-time/limited-use invite. The raw token is returned once; only its SHA-256 hash is stored.
create or replace function public.create_story_invite(p_story_id uuid, p_expires_in_hours integer default 72, p_max_uses integer default 1)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  if not exists (select 1 from public.stories where id = p_story_id and owner_id = auth.uid()) then
    raise exception 'Story not found or access denied';
  end if;
  if p_expires_in_hours < 1 or p_expires_in_hours > 720 or p_max_uses < 1 or p_max_uses > 20 then
    raise exception 'Invalid invite settings';
  end if;
  v_token := encode(gen_random_bytes(24), 'hex');
  insert into public.story_invites(story_id, created_by, token_hash, expires_at, max_uses)
  values (p_story_id, auth.uid(), encode(digest(v_token, 'sha256'), 'hex'),
          now() + make_interval(hours => p_expires_in_hours), p_max_uses);
  return v_token;
end;
$$;

-- Redeem an invite while atomically enforcing expiry and use limits.
create or replace function public.redeem_story_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_story_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  update public.story_invites
  set uses = uses + 1
  where token_hash = encode(digest(p_token, 'sha256'), 'hex')
    and expires_at > now() and uses < max_uses
  returning story_id into v_story_id;
  if v_story_id is null then raise exception 'Invite is invalid, expired, or already used'; end if;
  insert into public.story_participants(story_id, user_id, role)
  values (v_story_id, auth.uid(), 'participant')
  on conflict (story_id, user_id) do nothing;
  update public.stories set is_shared = true where id = v_story_id;
  return v_story_id;
end;
$$;

revoke all on function public.create_story_invite(uuid, integer, integer) from public;
revoke all on function public.redeem_story_invite(text) from public;
grant execute on function public.create_story_invite(uuid, integer, integer) to authenticated;
grant execute on function public.redeem_story_invite(text) to authenticated;

grant select, insert, update, delete on public.profiles, public.characters, public.stories,
  public.story_participants, public.messages, public.story_invites to authenticated;

-- Replace cross-referencing RLS subqueries with SECURITY DEFINER helpers.
-- This avoids recursive RLS evaluation between stories and story_participants.
create or replace function public.is_story_owner(p_story_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.stories s
    where s.id = p_story_id and s.owner_id = (select auth.uid())
  );
$$;

create or replace function public.is_story_member(p_story_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.is_story_owner(p_story_id) or exists (
    select 1 from public.story_participants p
    where p.story_id = p_story_id and p.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_story_owner(uuid) from public;
revoke all on function public.is_story_member(uuid) from public;
grant execute on function public.is_story_owner(uuid) to authenticated;
grant execute on function public.is_story_member(uuid) to authenticated;

drop policy if exists "story members can read" on public.stories;
create policy "story members can read" on public.stories
for select to authenticated using (public.is_story_member(id));

drop policy if exists "members can view membership" on public.story_participants;
create policy "members can view membership" on public.story_participants
for select to authenticated using (
  user_id = (select auth.uid()) or public.is_story_owner(story_id)
);

drop policy if exists "owner manages participants" on public.story_participants;
create policy "owner manages participants" on public.story_participants
for all to authenticated using (public.is_story_owner(story_id))
with check (public.is_story_owner(story_id));

drop policy if exists "story members can read messages" on public.messages;
create policy "story members can read messages" on public.messages
for select to authenticated using (public.is_story_member(story_id));

drop policy if exists "story members can send messages" on public.messages;
create policy "story members can send messages" on public.messages
for insert to authenticated with check (
  sender_id = (select auth.uid()) and role in ('user','assistant') and public.is_story_member(story_id)
);

drop policy if exists "story owner manages invites" on public.story_invites;
create policy "story owner manages invites" on public.story_invites
for all to authenticated using (public.is_story_owner(story_id))
with check (created_by = (select auth.uid()) and public.is_story_owner(story_id));

-- Preferred language for AI roleplay replies.
alter table public.profiles
  add column if not exists language_preference text not null default 'hinglish'
  check (language_preference in ('hinglish','hindi','english'));
