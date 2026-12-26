-- imsad.lol ghost chat
create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[a-z0-9_.]{1,15}$' and username !~ '(^\.|\.$|\.\.)'),
  ghost int,
  is_admin boolean not null default false,
  banned boolean not null default false,
  created_at timestamptz not null default now());
create unique index if not exists profiles_username_key on public.profiles(lower(username));
-- one owner (QM), and as many admins as the owner picks
drop index if exists public.profiles_one_admin;
alter table public.profiles add column if not exists is_owner boolean not null default false;
create unique index if not exists profiles_one_owner on public.profiles((true)) where is_owner;
-- ghost numbers go by the order people joined: the owner is #1, then 2, 3, 4...
create or replace function public.plain_signup() returns trigger language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(716001);
  new.is_admin := false; new.is_owner := false; new.banned := false; new.was := null;
  select greatest(coalesce(max(p.ghost), 1), 1) + 1 into new.ghost from public.profiles p;
  return new;
end $$;
drop trigger if exists plain_signup on public.profiles;
create trigger plain_signup before insert on public.profiles for each row execute function public.plain_signup();
create table if not exists public.messages(
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  username text not null, ghost int, is_admin boolean not null default false,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now());
-- messages from banned people stay, but only the admin can see them
alter table public.messages add column if not exists banned boolean not null default false;
-- replies: which message this one answers. It only keeps the number, so a deleted or banned message never shows up inside a reply
alter table public.messages add column if not exists reply_to bigint references public.messages(id) on delete set null;
create index if not exists messages_reply on public.messages(reply_to) where reply_to is not null;
drop function if exists public.send_message(text);
create index if not exists messages_user on public.messages(user_id, created_at desc);
-- "was" is the name somebody had before a ban freed it. The first time this runs it also puts everybody's ghost number in joining order
do $$ begin
  if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='was') then
    alter table public.profiles add column was text;
    update public.profiles p set ghost = o.n from (select id, row_number() over (order by is_owner desc, created_at) n from public.profiles) o where o.id = p.id;
    update public.messages m set ghost = p.ghost from public.profiles p where p.id = m.user_id;
  end if;
end $$;
create table if not exists public.signups(ip_hash text not null, at timestamptz not null default now());
-- where each account was made (scrambled, never the real address) so a ban also stops new accounts
create table if not exists public.marks(user_id uuid not null references public.profiles(id) on delete cascade, kind text not null check (kind in ('ip','dev')), mark text not null, primary key(user_id, kind, mark));
create index if not exists marks_mark on public.marks(kind, mark);
create index if not exists signups_ip on public.signups(ip_hash, at desc);
alter table public.profiles enable row level security;
alter table public.messages enable row level security;
alter table public.signups enable row level security;
alter table public.marks enable row level security;
revoke all on public.profiles, public.messages, public.signups, public.marks from anon, authenticated;
grant select on public.messages to anon, authenticated;
grant select on public.profiles to authenticated;
grant all on public.profiles, public.messages, public.signups, public.marks to service_role;
create or replace function public.am_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = auth.uid() and is_owner) $$;
revoke execute on function public.am_owner() from public;
grant execute on function public.am_owner() to anon, authenticated;
create or replace function public.am_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = auth.uid() and is_admin) $$;
revoke execute on function public.am_admin() from public;
grant execute on function public.am_admin() to anon, authenticated;
drop policy if exists "read chat" on public.messages;
create policy "read chat" on public.messages for select to anon, authenticated using (not banned or (select public.am_owner()));
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));

create or replace function public.send_message(p_body text, p_reply bigint default null) returns bigint language plpgsql security definer set search_path = '' as $$
declare me public.profiles; t text; new_id bigint;
begin
  select * into me from public.profiles where id = auth.uid() for update;
  if me.id is null then raise exception 'login'; end if;
  if me.banned then raise exception 'banned'; end if;
  t := btrim(regexp_replace(coalesce(p_body,''), '[[:cntrl:][:space:]]+', ' ', 'g'));
  if t = '' then raise exception 'empty'; end if;
  if char_length(t) > 200 then raise exception 'long'; end if;
  if not me.is_admin then
    if t ~* '(https?:|www\.|discord\.gg|t\.me/|[a-z0-9-]+\.(com|net|org|gg|io|ru|xyz|lol|me|co|link|shop|tk)([/ ]|$))' then raise exception 'links'; end if;
    if exists(select 1 from public.messages where user_id = me.id and created_at > now() - interval '3 seconds') then raise exception 'slow'; end if;
    if (select count(*) from public.messages where user_id = me.id and created_at > now() - interval '1 minute') >= 12 then raise exception 'slow'; end if;
  end if;
  if p_reply is not null and not exists(select 1 from public.messages where id = p_reply and not banned) then raise exception 'gone'; end if;
  insert into public.messages(user_id, username, ghost, is_admin, body, reply_to) values (me.id, me.username, me.ghost, me.is_admin, t, p_reply) returning id into new_id;
  if new_id % 50 = 0 then delete from public.messages where id <= new_id - 1000; end if;
  return new_id;
end $$;
-- true when somebody banned was made on this device or connection
create or replace function public.is_blocked(p_ip text, p_dev text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.marks m join public.profiles p on p.id = m.user_id where p.banned and ((m.kind = 'ip' and m.mark = p_ip) or (m.kind = 'dev' and m.mark = p_dev and p_dev <> ''))) $$;
revoke execute on function public.is_blocked(text,text) from public, anon, authenticated;
grant execute on function public.is_blocked(text,text) to service_role;
create or replace function public.require_admin() returns void language plpgsql security definer set search_path = '' as $$
begin if not exists(select 1 from public.profiles where id = auth.uid() and is_admin) then raise exception 'admin only'; end if; end $$;
create or replace function public.require_owner() returns void language plpgsql security definer set search_path = '' as $$
begin if not public.am_owner() then raise exception 'owner only'; end if; end $$;
create or replace function public.delete_message(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.require_admin(); if not public.am_owner() and exists(select 1 from public.messages m join public.profiles p on p.id = m.user_id where m.id = p_id and p.is_admin and p.id <> auth.uid()) then raise exception 'owner only'; end if; delete from public.messages where id = p_id; end $$;
-- nobody can edit a message once it is sent, the owner included
create or replace function public.no_edits() returns trigger language plpgsql set search_path = '' as $$
begin if new.body is distinct from old.body or new.created_at is distinct from old.created_at or new.user_id is distinct from old.user_id then raise exception 'messages cannot be edited'; end if; return new; end $$;
drop trigger if exists no_edits on public.messages;
create trigger no_edits before update on public.messages for each row execute function public.no_edits();
-- bans made by the owner can only be lifted by the owner. Bans from before this existed were all the owner's
alter table public.profiles add column if not exists owner_ban boolean not null default true;
-- moves an account's login to another name
create or replace function public.move_login(p_id uuid, p_mail text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update auth.users set email = p_mail where id = p_id;
  update auth.identities set identity_data = identity_data || jsonb_build_object('email', p_mail) where user_id = p_id and provider = 'email';
end $$;
revoke execute on function public.move_login(uuid,text) from public, anon, authenticated;
-- a ban frees the name straight away for somebody else. An unban gives it back, or the nearest free one if it has gone, and says which
do $$ begin
  if exists(select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'set_ban' and p.prorettype = 'void'::regtype)
  then drop function public.set_ban(text, boolean); end if; end $$;
create or replace function public.set_ban(p_username text, p_ban boolean) returns text language plpgsql security definer set search_path = '' as $$
declare t public.profiles; nm text; k int := 1;
begin
  perform public.require_admin();
  if p_ban then
    select * into t from public.profiles where lower(username) = lower(p_username) for update;
    if t.id is null then
      if exists(select 1 from public.profiles where banned and was = lower(p_username)) then raise exception 'already'; end if;
      raise exception 'nobody';
    end if;
    if t.is_admin then raise exception 'is admin'; end if;
    if t.was is null then
      update public.profiles set banned = true, owner_ban = public.am_owner(), was = t.username, username = 'x_' || substr(md5(t.id::text), 1, 13) where id = t.id;
      perform public.move_login(t.id, 'banned-' || t.id || '@users.imsad.lol');
    end if;
    update public.messages set banned = true where user_id = t.id;
    return t.username;
  end if;
  select * into t from public.profiles where banned and coalesce(was, username) = lower(p_username) order by created_at desc limit 1 for update;
  if t.id is null then raise exception 'nobody'; end if;
  if t.owner_ban and not public.am_owner() then raise exception 'owner ban'; end if;
  nm := coalesce(t.was, t.username);
  while exists(select 1 from public.profiles where username = nm and id <> t.id) loop
    k := k + 1; nm := left(t.was, 15 - char_length(k::text)) || k;
  end loop;
  update public.profiles set banned = false, owner_ban = true, was = null, username = nm where id = t.id;
  perform public.move_login(t.id, 'u' || encode(convert_to(nm, 'UTF8'), 'hex') || '@users.imsad.lol');
  update public.messages set banned = false, username = nm where user_id = t.id;
  return nm;
end $$;
create or replace function public.list_banned() returns table(username text) language plpgsql security definer set search_path = '' as $$
begin perform public.require_admin(); return query select coalesce(p.was, p.username) from public.profiles p where p.banned order by 1; end $$;
create or replace function public.list_users() returns table(username text) language plpgsql security definer set search_path = '' as $$
begin perform public.require_owner(); return query select p.username from public.profiles p where not p.banned order by p.created_at; end $$;
create or replace function public.list_admins() returns table(username text) language plpgsql security definer set search_path = '' as $$
begin perform public.require_admin(); return query select p.username from public.profiles p where p.is_admin order by p.is_owner desc, p.created_at; end $$;
create or replace function public.set_admin(p_username text, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
declare t public.profiles;
begin
  perform public.require_owner();
  select * into t from public.profiles where lower(username) = lower(p_username) for update;
  if t.id is null then raise exception 'nobody'; end if;
  if t.is_owner then raise exception 'is owner'; end if;
  if t.banned and p_on then raise exception 'is banned'; end if;
  update public.profiles set is_admin = p_on where id = t.id;
  update public.messages set is_admin = p_on where user_id = t.id;
  perform public.fix_by_admin(t.id);
end $$;
revoke execute on function public.list_admins(), public.set_admin(text,boolean), public.require_owner() from public, anon;
grant execute on function public.list_admins(), public.set_admin(text,boolean) to authenticated;
revoke execute on function public.list_users() from public, anon;
grant execute on function public.list_users() to authenticated;
revoke execute on function public.send_message(text,bigint), public.require_admin(), public.delete_message(bigint), public.set_ban(text,boolean), public.list_banned() from public, anon;
grant execute on function public.send_message(text,bigint), public.delete_message(bigint), public.set_ban(text,boolean), public.list_banned() to authenticated;
do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages')
  then alter publication supabase_realtime add table public.messages; end if; end $$;

-- socials that only registered people get (the names themselves are only in the database)
create table if not exists public.member_links(slot text primary key, shown text not null, copy text not null, url text not null check (url like 'https://%'));
alter table public.member_links enable row level security;
revoke all on public.member_links from anon, authenticated;
grant select on public.member_links to authenticated;
grant all on public.member_links to service_role;
create or replace function public.am_member() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = auth.uid() and not banned) $$;
revoke execute on function public.am_member() from public, anon;
grant execute on function public.am_member() to authenticated;
drop policy if exists "members only" on public.member_links;
create policy "members only" on public.member_links for select to authenticated using ((select public.am_member()));

-- likes: one per person per message, everybody sees the number, only you see which ones are yours
alter table public.messages add column if not exists likes int not null default 0;
create table if not exists public.likes(message_id bigint not null references public.messages(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade, at timestamptz not null default now(), primary key(message_id, user_id));
-- liked by admin: the names of the admins who like the message, first to like it first
alter table public.messages add column if not exists by_admin boolean not null default false;
alter table public.messages add column if not exists admin_likes text[] not null default '{}';
create or replace function public.admin_names(p_id bigint) returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.username order by l.at, p.username), '{}') from public.likes l join public.profiles p on p.id = l.user_id where l.message_id = p_id and p.is_admin and not p.banned $$;
revoke execute on function public.admin_names(bigint) from public, anon, authenticated;
create or replace function public.fix_by_admin(p_user uuid) returns void language sql security definer set search_path = '' as $$
  update public.messages m set admin_likes = x.a, by_admin = cardinality(x.a) > 0 from (select k.id, public.admin_names(k.id) a
    from public.messages k where p_user is null or exists(select 1 from public.likes z where z.message_id = k.id and z.user_id = p_user)) x where x.id = m.id and m.admin_likes <> x.a $$;
revoke execute on function public.fix_by_admin(uuid) from public, anon, authenticated;
select public.fix_by_admin(null);
create index if not exists likes_user on public.likes(user_id, at desc);
alter table public.likes enable row level security;
revoke all on public.likes from anon, authenticated;
grant select on public.likes to authenticated;
grant all on public.likes to service_role;
drop policy if exists "own likes" on public.likes;
create policy "own likes" on public.likes for select to authenticated using (user_id = (select auth.uid()));
create or replace function public.set_like(p_id bigint, p_on boolean) returns int language plpgsql security definer set search_path = '' as $$
declare me public.profiles; n int; a text[];
begin
  select * into me from public.profiles where id = auth.uid() for update;
  if me.id is null then raise exception 'login'; end if;
  if me.banned then raise exception 'banned'; end if;
  perform 1 from public.messages where id = p_id and not banned for update;
  if not found then raise exception 'gone'; end if;
  if p_on then
    if (select count(*) from public.likes where user_id = me.id and at > now() - interval '1 minute') >= 40 then raise exception 'slow'; end if;
    insert into public.likes(message_id, user_id) values (p_id, me.id) on conflict do nothing;
  else delete from public.likes where message_id = p_id and user_id = me.id; end if;
  select count(*) into n from public.likes where message_id = p_id;
  a := public.admin_names(p_id);
  update public.messages set likes = n, admin_likes = a, by_admin = cardinality(a) > 0 where id = p_id and (likes <> n or admin_likes <> a);
  return n;
end $$;
revoke execute on function public.set_like(bigint,boolean) from public, anon;
grant execute on function public.set_like(bigint,boolean) to authenticated;
notify pgrst, 'reload schema';
