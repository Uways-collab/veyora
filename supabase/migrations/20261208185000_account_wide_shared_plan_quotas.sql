-- Account-level shared quotas for businesses, users and locations.
-- One unique user consumes one seat across the Owner's entire Veltro account,
-- even when that person belongs to several businesses. Pending invitations reserve seats.

update public.subscription_plans
set included_workspaces = case
      when code like 'premium_%' then 10
      when code like 'standard_%' then 3
      when code like 'starter_%' then 1
      else included_workspaces
    end,
    included_users = case
      when code like 'premium_%' then 15
      when code like 'standard_%' then 5
      when code like 'starter_%' then 2
      else included_users
    end,
    included_locations = case
      when code like 'premium_%' then 10
      when code like 'standard_%' then 3
      when code like 'starter_%' then 1
      else included_locations
    end,
    updated_at = pg_catalog.now()
where code like 'starter_%' or code like 'standard_%' or code like 'premium_%';

-- Enforce shared user seats across all active businesses owned by the same account.
create or replace function private.enforce_membership_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner_id uuid;
  v_user_limit integer;
  v_subscription_status text;
  v_subscription_active boolean;
  v_existing_users integer := 0;
  v_pending_invites integer := 0;
  v_new_user_email text;
  v_user_already_allocated boolean := false;
  v_email_has_reserved_invitation boolean := false;
begin
  if new.is_active is not true then
    return new;
  end if;

  if public.is_platform_admin() and exists (
    select 1 from public.organization_memberships m
    where m.organization_id = new.organization_id
      and m.user_id = auth.uid()
      and m.is_active = true
  ) then
    return new;
  end if;

  -- The owner membership for a newly-created business is the row being inserted.
  if new.role = 'owner' then
    v_owner_id := new.user_id;
  else
    select m.user_id into v_owner_id
    from public.organization_memberships m
    where m.organization_id = new.organization_id
      and m.role = 'owner'
      and m.is_active = true
    order by m.created_at asc
    limit 1;
  end if;

  if v_owner_id is null then
    raise exception 'The business owner account could not be resolved for shared seat enforcement.'
      using errcode = '42501';
  end if;

  -- A first Owner membership is allowed so the first business can be created
  -- and its seven-day trial can be provisioned in the same transaction.
  if tg_op = 'INSERT' and new.role = 'owner' and not exists (
    select 1 from public.organization_memberships m
    where m.user_id = v_owner_id and m.role = 'owner' and m.is_active = true
      and m.organization_id <> new.organization_id
  ) then
    return new;
  end if;

  -- Serialize seat allocation across concurrent invitations/acceptances/businesses.
  perform 1 from auth.users u where u.id = v_owner_id for update;

  select
    p.included_users,
    s.status,
    (
      (s.status = 'trialing' and s.trial_ends_at is not null and s.trial_ends_at > pg_catalog.now())
      or (s.status = 'active' and (s.current_period_ends_at is null or s.current_period_ends_at > pg_catalog.now()))
      or (s.status = 'cancelled' and s.cancel_at_period_end = true and s.current_period_ends_at is not null and s.current_period_ends_at > pg_catalog.now())
    )
  into v_user_limit, v_subscription_status, v_subscription_active
  from public.organization_memberships owner_membership
  join public.organization_subscriptions s on s.organization_id = owner_membership.organization_id
  join public.subscription_plans p on p.id = s.plan_id
  where owner_membership.user_id = v_owner_id
    and owner_membership.role = 'owner'
    and owner_membership.is_active = true
  order by
    case
      when s.status = 'active' and (s.current_period_ends_at is null or s.current_period_ends_at > pg_catalog.now()) then 1
      when s.status = 'cancelled' and s.cancel_at_period_end and s.current_period_ends_at > pg_catalog.now() then 2
      when s.status = 'active' then 3
      when s.status = 'cancelled' then 4
      when s.status = 'past_due' then 5
      when s.status = 'trial_pending' then 6
      when s.status = 'trialing' then 7
      when s.status = 'expired' then 8
      else 9
    end,
    coalesce(s.current_period_ends_at, s.trial_ends_at, s.updated_at) desc
  limit 1;

  if not coalesce(v_subscription_active, false) then
    raise exception 'An active Veltro account subscription is required before adding team members.'
      using errcode = '42501';
  end if;

  select count(distinct m.user_id)::integer
  into v_existing_users
  from public.organization_memberships m
  join public.organizations o on o.id = m.organization_id
  join public.organization_memberships business_owner
    on business_owner.organization_id = m.organization_id
   and business_owner.user_id = v_owner_id
   and business_owner.role = 'owner'
   and business_owner.is_active = true
  where m.is_active = true
    and o.deleted_at is null
    and (tg_op <> 'UPDATE' or m.id <> new.id);

  select exists (
    select 1
    from public.organization_memberships m
    join public.organizations o on o.id = m.organization_id
    join public.organization_memberships business_owner
      on business_owner.organization_id = m.organization_id
     and business_owner.user_id = v_owner_id
     and business_owner.role = 'owner'
     and business_owner.is_active = true
    where m.user_id = new.user_id
      and m.is_active = true
      and o.deleted_at is null
      and (tg_op <> 'UPDATE' or m.id <> new.id)
  ) into v_user_already_allocated;

  select pg_catalog.lower(u.email) into v_new_user_email
  from auth.users u
  where u.id = new.user_id;

  select count(distinct pg_catalog.lower(i.email))::integer
  into v_pending_invites
  from public.organization_invitations i
  join public.organizations invited_org on invited_org.id = i.organization_id
  join public.organization_memberships invited_owner
    on invited_owner.organization_id = i.organization_id
   and invited_owner.user_id = v_owner_id
   and invited_owner.role = 'owner'
   and invited_owner.is_active = true
  where i.status = 'pending'
    and i.expires_at > pg_catalog.now()
    and invited_org.deleted_at is null
    and not exists (
      select 1
      from public.organization_memberships m
      join auth.users u on u.id = m.user_id
      join public.organizations member_org on member_org.id = m.organization_id
      join public.organization_memberships member_owner
        on member_owner.organization_id = m.organization_id
       and member_owner.user_id = v_owner_id
       and member_owner.role = 'owner'
       and member_owner.is_active = true
      where m.is_active = true
        and member_org.deleted_at is null
        and pg_catalog.lower(u.email) = pg_catalog.lower(i.email)
    );

  select exists (
    select 1
    from public.organization_invitations i
    join public.organizations invited_org on invited_org.id = i.organization_id
    join public.organization_memberships invited_owner
      on invited_owner.organization_id = i.organization_id
     and invited_owner.user_id = v_owner_id
     and invited_owner.role = 'owner'
     and invited_owner.is_active = true
    where i.status = 'pending'
      and i.expires_at > pg_catalog.now()
      and invited_org.deleted_at is null
      and pg_catalog.lower(i.email) = coalesce(v_new_user_email, '')
  ) into v_email_has_reserved_invitation;

  if v_user_limit is not null
     and not v_user_already_allocated
     and not v_email_has_reserved_invitation
     and v_existing_users + v_pending_invites >= v_user_limit then
    raise exception 'Your Veltro account has used all % shared user seats across its businesses. Upgrade your plan or free a seat to add another person.', v_user_limit
      using errcode = '23514';
  end if;

  return new;
end;
$function$;

drop trigger if exists a_subscription_member_limit on public.organization_memberships;
create trigger a_subscription_member_limit
before insert or update of is_active, user_id, organization_id
on public.organization_memberships
for each row execute function private.enforce_membership_plan_limit();

-- Enforce location allowance across all active businesses owned by the account.
create or replace function private.enforce_location_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner_id uuid;
  v_location_limit integer;
  v_subscription_active boolean;
  v_location_count integer := 0;
begin
  if new.is_active is not true then
    return new;
  end if;

  if public.is_platform_admin() and exists (
    select 1 from public.organization_memberships m
    where m.organization_id = new.organization_id
      and m.user_id = auth.uid()
      and m.is_active = true
  ) then
    return new;
  end if;

  select m.user_id into v_owner_id
  from public.organization_memberships m
  where m.organization_id = new.organization_id
    and m.role = 'owner'
    and m.is_active = true
  order by m.created_at asc
  limit 1;

  if v_owner_id is null then
    raise exception 'The business owner account could not be resolved for shared location enforcement.'
      using errcode = '42501';
  end if;

  perform 1 from auth.users u where u.id = v_owner_id for update;

  select
    p.included_locations,
    (
      (s.status = 'trialing' and s.trial_ends_at is not null and s.trial_ends_at > pg_catalog.now())
      or (s.status = 'active' and (s.current_period_ends_at is null or s.current_period_ends_at > pg_catalog.now()))
      or (s.status = 'cancelled' and s.cancel_at_period_end = true and s.current_period_ends_at is not null and s.current_period_ends_at > pg_catalog.now())
    )
  into v_location_limit, v_subscription_active
  from public.organization_memberships owner_membership
  join public.organization_subscriptions s on s.organization_id = owner_membership.organization_id
  join public.subscription_plans p on p.id = s.plan_id
  where owner_membership.user_id = v_owner_id
    and owner_membership.role = 'owner'
    and owner_membership.is_active = true
  order by
    case
      when s.status = 'active' and (s.current_period_ends_at is null or s.current_period_ends_at > pg_catalog.now()) then 1
      when s.status = 'cancelled' and s.cancel_at_period_end and s.current_period_ends_at > pg_catalog.now() then 2
      when s.status = 'active' then 3
      when s.status = 'cancelled' then 4
      when s.status = 'past_due' then 5
      when s.status = 'trial_pending' then 6
      when s.status = 'trialing' then 7
      when s.status = 'expired' then 8
      else 9
    end,
    coalesce(s.current_period_ends_at, s.trial_ends_at, s.updated_at) desc
  limit 1;

  if not coalesce(v_subscription_active, false) then
    raise exception 'An active Veltro account subscription is required before adding business locations.'
      using errcode = '42501';
  end if;

  select count(*)::integer
  into v_location_count
  from public.inventory_locations l
  join public.organizations o on o.id = l.organization_id
  join public.organization_memberships business_owner
    on business_owner.organization_id = l.organization_id
   and business_owner.user_id = v_owner_id
   and business_owner.role = 'owner'
   and business_owner.is_active = true
  where l.is_active = true
    and o.deleted_at is null
    and (tg_op <> 'UPDATE' or l.id <> new.id);

  if v_location_limit is not null and v_location_count >= v_location_limit then
    raise exception 'Your Veltro account has used all % shared locations across its businesses. Upgrade your plan or deactivate a location to add another.', v_location_limit
      using errcode = '23514';
  end if;

  return new;
end;
$function$;

drop trigger if exists a_subscription_location_limit on public.inventory_locations;
create trigger a_subscription_location_limit
before insert or update of is_active, organization_id
on public.inventory_locations
for each row execute function private.enforce_location_plan_limit();

-- Secure owner-only usage summary for the billing screen. Pending invitations
-- reserve a seat once per email across the account, but not again after membership.
create or replace function public.get_account_plan_usage()
returns table(
  active_businesses integer,
  included_businesses integer,
  allocated_users integer,
  included_users integer,
  active_locations integer,
  included_locations integer
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_owner_id uuid := auth.uid();
  v_active_businesses integer := 0;
  v_included_businesses integer;
  v_active_users integer := 0;
  v_pending_invites integer := 0;
  v_allocated_users integer := 0;
  v_included_users integer;
  v_active_locations integer := 0;
  v_included_locations integer;
  v_subscription_status text;
begin
  if v_owner_id is null or not exists (
    select 1 from public.organization_memberships m
    where m.user_id = v_owner_id and m.role = 'owner' and m.is_active = true
  ) then
    return;
  end if;

  select p.included_workspaces, p.included_users, p.included_locations, s.status
  into v_included_businesses, v_included_users, v_included_locations, v_subscription_status
  from public.organization_memberships owner_membership
  join public.organization_subscriptions s on s.organization_id = owner_membership.organization_id
  join public.subscription_plans p on p.id = s.plan_id
  where owner_membership.user_id = v_owner_id
    and owner_membership.role = 'owner'
    and owner_membership.is_active = true
  order by
    case
      when s.status = 'active' and (s.current_period_ends_at is null or s.current_period_ends_at > pg_catalog.now()) then 1
      when s.status = 'cancelled' and s.cancel_at_period_end and s.current_period_ends_at > pg_catalog.now() then 2
      when s.status = 'active' then 3
      when s.status = 'cancelled' then 4
      when s.status = 'past_due' then 5
      when s.status = 'trial_pending' then 6
      when s.status = 'trialing' then 7
      when s.status = 'expired' then 8
      else 9
    end,
    coalesce(s.current_period_ends_at, s.trial_ends_at, s.updated_at) desc
  limit 1;

  if v_subscription_status = 'trialing' then
    v_included_businesses := 1;
  end if;

  select count(distinct o.id)::integer
  into v_active_businesses
  from public.organizations o
  join public.organization_memberships owner_membership
    on owner_membership.organization_id = o.id
   and owner_membership.user_id = v_owner_id
   and owner_membership.role = 'owner'
   and owner_membership.is_active = true
  where o.deleted_at is null;

  select count(distinct m.user_id)::integer
  into v_active_users
  from public.organization_memberships m
  join public.organizations o on o.id = m.organization_id
  join public.organization_memberships business_owner
    on business_owner.organization_id = m.organization_id
   and business_owner.user_id = v_owner_id
   and business_owner.role = 'owner'
   and business_owner.is_active = true
  where m.is_active = true and o.deleted_at is null;

  select count(distinct lower(i.email))::integer
  into v_pending_invites
  from public.organization_invitations i
  join public.organizations o on o.id = i.organization_id and o.deleted_at is null
  join public.organization_memberships business_owner
    on business_owner.organization_id = i.organization_id
   and business_owner.user_id = v_owner_id
   and business_owner.role = 'owner'
   and business_owner.is_active = true
  where i.status = 'pending'
    and i.expires_at > pg_catalog.now()
    and not exists (
      select 1
      from public.organization_memberships m
      join auth.users u on u.id = m.user_id
      join public.organizations member_org on member_org.id = m.organization_id
      join public.organization_memberships member_owner
        on member_owner.organization_id = m.organization_id
       and member_owner.user_id = v_owner_id
       and member_owner.role = 'owner'
       and member_owner.is_active = true
      where m.is_active = true
        and member_org.deleted_at is null
        and pg_catalog.lower(u.email) = pg_catalog.lower(i.email)
    );

  select count(*)::integer
  into v_active_locations
  from public.inventory_locations l
  join public.organizations o on o.id = l.organization_id and o.deleted_at is null
  join public.organization_memberships business_owner
    on business_owner.organization_id = l.organization_id
   and business_owner.user_id = v_owner_id
   and business_owner.role = 'owner'
   and business_owner.is_active = true
  where l.is_active = true;

  v_allocated_users := v_active_users + v_pending_invites;

  return query select
    v_active_businesses,
    v_included_businesses,
    v_allocated_users,
    v_included_users,
    v_active_locations,
    v_included_locations;
end;
$function$;

revoke all on function public.get_account_plan_usage() from public, anon;
grant execute on function public.get_account_plan_usage() to authenticated;

-- Reserve shared user seats when invitations are created. The membership trigger
-- remains the final guard when a verified invitation is accepted/provisioned.
create or replace function public.create_organization_invitation(
  p_organization_id uuid,
  p_email text,
  p_role text,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := p_actor_id;
  v_actor_role text;
  v_actor_email text;
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email,'')));
  v_target_user uuid;
  v_target_confirmed_at timestamptz;
  v_membership_id uuid;
  v_invitation_id uuid;
  v_existing_role text;
  v_inserted boolean := false;
  v_owner_id uuid;
  v_user_limit integer;
  v_active_users integer := 0;
  v_pending_invites integer := 0;
  v_email_already_allocated boolean := false;
begin
  if coalesce(
    nullif(pg_catalog.current_setting('request.jwt.claim.role', true),''),
    (nullif(pg_catalog.current_setting('request.jwt.claims', true),'')::jsonb ->> 'role')
  ) is distinct from 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;
  if v_actor is null then
    raise exception 'Verified Auth actor is required' using errcode = '42501';
  end if;
  if p_organization_id is null then
    raise exception 'Organisation context is required' using errcode = '22023';
  end if;
  if not private.organization_subscription_is_active(p_organization_id) then
    raise exception 'An active subscription is required before inviting team members' using errcode='42501';
  end if;
  if p_role is null or p_role not in ('manager','staff') then
    raise exception 'Invited role must be manager or staff' using errcode = '22023';
  end if;
  if v_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$' or length(v_email) > 254 then
    raise exception 'A valid email address is required' using errcode = '22023';
  end if;

  select m.user_id into v_owner_id
  from public.organization_memberships m
  where m.organization_id = p_organization_id
    and m.role = 'owner'
    and m.is_active = true
  order by m.created_at asc
  limit 1;

  if v_owner_id is null then
    raise exception 'The business owner account could not be resolved.' using errcode = '42501';
  end if;

  -- Serialize invitation reservations across every business on this account.
  perform 1 from auth.users u where u.id = v_owner_id for update;

  select p.included_users into v_user_limit
  from public.organization_memberships owner_membership
  join public.organization_subscriptions s on s.organization_id = owner_membership.organization_id
  join public.subscription_plans p on p.id = s.plan_id
  where owner_membership.user_id = v_owner_id
    and owner_membership.role = 'owner'
    and owner_membership.is_active = true
  order by
    case
      when s.status = 'active' and (s.current_period_ends_at is null or s.current_period_ends_at > pg_catalog.now()) then 1
      when s.status = 'cancelled' and s.cancel_at_period_end and s.current_period_ends_at > pg_catalog.now() then 2
      when s.status = 'active' then 3
      when s.status = 'cancelled' then 4
      when s.status = 'past_due' then 5
      when s.status = 'trial_pending' then 6
      when s.status = 'trialing' then 7
      when s.status = 'expired' then 8
      else 9
    end,
    coalesce(s.current_period_ends_at, s.trial_ends_at, s.updated_at) desc
  limit 1;

  select count(distinct m.user_id)::integer
  into v_active_users
  from public.organization_memberships m
  join public.organizations o on o.id = m.organization_id
  join public.organization_memberships business_owner
    on business_owner.organization_id = m.organization_id
   and business_owner.user_id = v_owner_id
   and business_owner.role = 'owner'
   and business_owner.is_active = true
  where m.is_active = true and o.deleted_at is null;

  select count(distinct lower(i.email))::integer
  into v_pending_invites
  from public.organization_invitations i
  join public.organizations o on o.id = i.organization_id and o.deleted_at is null
  join public.organization_memberships business_owner
    on business_owner.organization_id = i.organization_id
   and business_owner.user_id = v_owner_id
   and business_owner.role = 'owner'
   and business_owner.is_active = true
  where i.status = 'pending'
    and i.expires_at > pg_catalog.now()
    and not exists (
      select 1
      from public.organization_memberships m
      join auth.users u on u.id = m.user_id
      join public.organizations member_org on member_org.id = m.organization_id
      join public.organization_memberships member_owner
        on member_owner.organization_id = m.organization_id
       and member_owner.user_id = v_owner_id
       and member_owner.role = 'owner'
       and member_owner.is_active = true
      where m.is_active = true
        and member_org.deleted_at is null
        and pg_catalog.lower(u.email) = v_email
    );

  select exists (
    select 1
    from public.organization_memberships m
    join auth.users u on u.id = m.user_id
    join public.organizations o on o.id = m.organization_id
    join public.organization_memberships business_owner
      on business_owner.organization_id = m.organization_id
     and business_owner.user_id = v_owner_id
     and business_owner.role = 'owner'
     and business_owner.is_active = true
    where m.is_active = true and o.deleted_at is null
      and pg_catalog.lower(u.email) = v_email
    union all
    select 1
    from public.organization_invitations i
    join public.organizations o on o.id = i.organization_id and o.deleted_at is null
    join public.organization_memberships business_owner
      on business_owner.organization_id = i.organization_id
     and business_owner.user_id = v_owner_id
     and business_owner.role = 'owner'
     and business_owner.is_active = true
    where i.status = 'pending'
      and i.expires_at > pg_catalog.now()
      and pg_catalog.lower(i.email) = v_email
  ) into v_email_already_allocated;

  if v_user_limit is not null
     and not v_email_already_allocated
     and v_active_users + v_pending_invites >= v_user_limit then
    raise exception 'Your Veltro account has used all % shared user seats across its businesses. Free a seat or upgrade your plan before inviting another person.', v_user_limit
      using errcode = '23514';
  end if;

  perform 1 from public.organizations where id = p_organization_id and deleted_at is null for update;
  if not found then
    raise exception 'Organisation not found or deleted' using errcode = 'P0002';
  end if;

  select m.role into v_actor_role
  from public.organization_memberships m
  where m.organization_id = p_organization_id and m.user_id = v_actor
    and m.is_active = true
  for update;
  if coalesce(v_actor_role, '') <> 'owner'
     and not (coalesce(v_actor_role, '') = 'manager' and p_role = 'staff') then
    raise exception 'Owners may invite Managers or Staff; Managers may invite Staff only' using errcode = '42501';
  end if;

  select lower(u.email) into v_actor_email from auth.users u where u.id = v_actor;
  if v_email = v_actor_email then
    raise exception 'You cannot invite yourself or assign yourself a member role' using errcode = '42501';
  end if;

  select u.id, u.email_confirmed_at
    into v_target_user, v_target_confirmed_at
  from auth.users u
  where lower(u.email) = v_email
  order by u.created_at
  limit 1;

  if v_target_user is not null and v_target_confirmed_at is not null then
    if exists (
      select 1 from public.organization_memberships m
      where m.organization_id = p_organization_id and m.user_id = v_target_user
    ) then
      raise exception 'This user is already a member of the organisation' using errcode = '23505';
    end if;

    insert into public.organization_memberships (organization_id,user_id,role)
    values (p_organization_id,v_target_user,p_role)
    returning id into v_membership_id;

    insert into public.organization_audit_log
      (organization_id,actor_id,action,entity_type,entity_id,details)
    values
      (p_organization_id,v_actor,'membership_provisioned','organization_membership',v_membership_id,
       jsonb_build_object('email',v_email,'role',p_role,'user_id',v_target_user,
         'provisioning_method','existing_confirmed_account'));

    return jsonb_build_object('status','added','membership_id',v_membership_id,'role',p_role);
  end if;

  update public.organization_invitations
  set status='revoked'
  where organization_id=p_organization_id and email=v_email and status='pending' and expires_at <= now();

  insert into public.organization_invitations (organization_id,email,role,invited_by)
  values (p_organization_id,v_email,p_role,v_actor)
  on conflict (organization_id,email) where status = 'pending' do nothing
  returning id into v_invitation_id;

  if v_invitation_id is null then
    select i.id,i.role into v_invitation_id,v_existing_role
    from public.organization_invitations i
    where i.organization_id = p_organization_id and i.email = v_email and i.status = 'pending'
    for update;
    if v_existing_role is distinct from p_role then
      raise exception 'A pending invitation already exists with a different role' using errcode = '23505';
    end if;
  else
    v_inserted := true;
    insert into public.organization_audit_log
      (organization_id,actor_id,action,entity_type,entity_id,details)
    values
      (p_organization_id,v_actor,'invitation_created','organization_invitation',v_invitation_id,
       jsonb_build_object('email',v_email,'role',p_role));
  end if;

  return jsonb_build_object('status','invited','invitation_id',v_invitation_id,
    'role',p_role,'already_pending',not v_inserted,'target_user_id',v_target_user,
    'requires_email_confirmation',v_target_user is not null);
end;
$function$;

revoke all on function public.create_organization_invitation(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_organization_invitation(uuid, text, text, uuid) to service_role;
