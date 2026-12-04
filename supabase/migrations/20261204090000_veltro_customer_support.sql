-- Veltro customer support inbox with strict separation from business data.
create table if not exists public.veltro_support_agents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null check (email = lower(email)),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.veltro_support_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_email text not null check (char_length(customer_email) between 3 and 254),
  organization_id uuid references public.organizations(id) on delete set null,
  subject text not null default 'Customer support' check (char_length(subject) between 1 and 160),
  status text not null default 'open' check (status in ('open', 'pending', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.veltro_support_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.veltro_support_conversations(id) on delete cascade,
  sender_user_id uuid not null references auth.users(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer', 'support')),
  content text not null check (char_length(btrim(content)) between 1 and 8000),
  created_at timestamptz not null default now()
);

create index if not exists veltro_support_conversations_user_recent_idx
  on public.veltro_support_conversations(user_id, updated_at desc);
create index if not exists veltro_support_conversations_status_recent_idx
  on public.veltro_support_conversations(status, updated_at desc);
create index if not exists veltro_support_messages_conversation_order_idx
  on public.veltro_support_messages(conversation_id, created_at, id);

alter table public.veltro_support_agents enable row level security;
alter table public.veltro_support_conversations enable row level security;
alter table public.veltro_support_messages enable row level security;

revoke all on public.veltro_support_agents from public, anon, authenticated;
revoke all on public.veltro_support_conversations from public, anon, authenticated;
revoke all on public.veltro_support_messages from public, anon, authenticated;
grant select, insert, update on public.veltro_support_conversations to authenticated;
grant select, insert, update on public.veltro_support_agents to service_role;
grant select, insert on public.veltro_support_messages to authenticated;

create or replace function public.is_veltro_support_agent()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.veltro_support_agents a
    where a.user_id = (select auth.uid())
      and a.is_active = true
  );
$function$;

revoke all on function public.is_veltro_support_agent() from public, anon;
grant execute on function public.is_veltro_support_agent() to authenticated;

drop policy if exists "Customers and support read support conversations" on public.veltro_support_conversations;
create policy "Customers and support read support conversations"
on public.veltro_support_conversations
for select
to authenticated
using (user_id = (select auth.uid()) or public.is_veltro_support_agent());

drop policy if exists "Customers create own support conversations" on public.veltro_support_conversations;
create policy "Customers create own support conversations"
on public.veltro_support_conversations
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and not public.is_veltro_support_agent()
  and (
    organization_id is null
    or exists (
      select 1
      from public.organization_memberships m
      where m.organization_id = veltro_support_conversations.organization_id
        and m.user_id = (select auth.uid())
        and m.is_active = true
    )
  )
);

drop policy if exists "Support agents update support conversations" on public.veltro_support_conversations;
create policy "Support agents update support conversations"
on public.veltro_support_conversations
for update
to authenticated
using (public.is_veltro_support_agent())
with check (public.is_veltro_support_agent());

drop policy if exists "Conversation participants read support messages" on public.veltro_support_messages;
create policy "Conversation participants read support messages"
on public.veltro_support_messages
for select
to authenticated
using (
  public.is_veltro_support_agent()
  or exists (
    select 1
    from public.veltro_support_conversations c
    where c.id = veltro_support_messages.conversation_id
      and c.user_id = (select auth.uid())
  )
);

drop policy if exists "Conversation participants send support messages" on public.veltro_support_messages;
create policy "Conversation participants send support messages"
on public.veltro_support_messages
for insert
to authenticated
with check (
  sender_user_id = (select auth.uid())
  and (
    (sender_role = 'support' and public.is_veltro_support_agent())
    or (
      sender_role = 'customer'
      and not public.is_veltro_support_agent()
      and exists (
        select 1
        from public.veltro_support_conversations c
        where c.id = veltro_support_messages.conversation_id
          and c.user_id = (select auth.uid())
          and c.status <> 'closed'
      )
    )
  )
);

create or replace function public.touch_veltro_support_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  update public.veltro_support_conversations
  set updated_at = pg_catalog.now()
  where id = new.conversation_id;
  return new;
end;
$function$;

revoke all on function public.touch_veltro_support_conversation() from public, anon, authenticated;
drop trigger if exists touch_veltro_support_conversation_on_message on public.veltro_support_messages;
create trigger touch_veltro_support_conversation_on_message
after insert on public.veltro_support_messages
for each row execute function public.touch_veltro_support_conversation();

create or replace function public.prevent_support_agent_organization_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));
  if exists (
    select 1 from public.veltro_support_agents a
    where a.user_id = new.user_id and a.is_active = true
  ) then
    raise exception 'Veltro support agents cannot be added to business workspaces';
  end if;
  return new;
end;
$function$;

revoke all on function public.prevent_support_agent_organization_membership() from public, anon, authenticated;
drop trigger if exists prevent_support_agent_workspace_membership on public.organization_memberships;
create trigger prevent_support_agent_workspace_membership
before insert or update of user_id on public.organization_memberships
for each row execute function public.prevent_support_agent_organization_membership();

create or replace function public.touch_veltro_support_conversation_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

revoke all on function public.touch_veltro_support_conversation_updated_at() from public, anon, authenticated;
drop trigger if exists touch_veltro_support_conversation_updated_at on public.veltro_support_conversations;
create trigger touch_veltro_support_conversation_updated_at
before update on public.veltro_support_conversations
for each row execute function public.touch_veltro_support_conversation_updated_at();

create or replace function public.provision_veltro_support_agent(p_user_id uuid, p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_user_id is null or pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, ''))) <> 'hubproductpro@gmail.com' then
    raise exception 'Only the configured Veltro support identity can be provisioned'
      using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text, 0));

  if not exists (
    select 1 from auth.users u
    where u.id = p_user_id and pg_catalog.lower(u.email) = 'hubproductpro@gmail.com'
  ) then
    raise exception 'The support Auth identity was not found or does not match the configured email'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from public.platform_admins a
    where a.user_id = p_user_id
  ) then
    raise exception 'A platform administrator cannot be converted into a support-only account.'
      using errcode = '23514';
  end if;

  if exists (
    select 1 from public.organization_memberships m
    where m.user_id = p_user_id
  ) then
    raise exception 'This email already belongs to a business workspace. Use a dedicated support-only Auth account.'
      using errcode = '23514';
  end if;

  insert into public.veltro_support_agents(user_id, email, is_active)
  values (p_user_id, 'hubproductpro@gmail.com', true)
  on conflict (user_id) do update
    set email = excluded.email, is_active = true;
end;
$function$;

revoke all on function public.provision_veltro_support_agent(uuid, text) from public, anon, authenticated;
grant execute on function public.provision_veltro_support_agent(uuid, text) to service_role;
