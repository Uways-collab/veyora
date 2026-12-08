-- Regression contract for shared account subscription quotas.
-- This test is read-only: it creates no businesses, users, memberships or payments.
do $$
declare
  v_member_fn text;
  v_location_fn text;
  v_invite_fn text;
  v_usage_fn text;
  v_member_trigger text;
  v_location_trigger text;
begin
  if not exists (
    select 1 from public.subscription_plans
    where code='starter_monthly' and included_workspaces=1 and included_users=2 and included_locations=1
  ) then raise exception 'FAIL: Starter account quotas must be 1 business, 2 users, 1 location'; end if;
  if not exists (
    select 1 from public.subscription_plans
    where code='standard_monthly' and included_workspaces=3 and included_users=5 and included_locations=3
  ) then raise exception 'FAIL: Standard account quotas must be 3 businesses, 5 users, 3 locations'; end if;
  if not exists (
    select 1 from public.subscription_plans
    where code='premium_monthly' and included_workspaces=10 and included_users=15 and included_locations=10
  ) then raise exception 'FAIL: Premium account quotas must be 10 businesses, 15 users, 10 locations'; end if;

  select pg_get_functiondef('private.enforce_membership_plan_limit()'::regprocedure) into v_member_fn;
  if position('count(distinct m.user_id)' in lower(v_member_fn))=0
     or position('business_owner.user_id = v_owner_id' in v_member_fn)=0
     or position('v_pending_invites' in lower(v_member_fn))=0
     or position('v_email_has_reserved_invitation' in lower(v_member_fn))=0
     or position('for update' in lower(v_member_fn))=0 then
    raise exception 'FAIL: membership seat enforcement must count unique users across owner businesses and serialize changes'; end if;

  select pg_get_functiondef('private.enforce_location_plan_limit()'::regprocedure) into v_location_fn;
  if position('count(*)' in lower(v_location_fn))=0
     or position('business_owner.user_id = v_owner_id' in v_location_fn)=0
     or position('for update' in lower(v_location_fn))=0 then
    raise exception 'FAIL: location enforcement must count locations across owner businesses and serialize changes'; end if;

  select pg_get_functiondef('public.create_organization_invitation(uuid,text,text,uuid)'::regprocedure) into v_invite_fn;
  if position('v_active_users + v_pending_invites >= v_user_limit' in v_invite_fn)=0
     or position('organization_invitations' in lower(v_invite_fn))=0
     or position('for update' in lower(v_invite_fn))=0 then
    raise exception 'FAIL: pending invitations must reserve shared account seats'; end if;

  select pg_get_functiondef('public.get_account_plan_usage()'::regprocedure) into v_usage_fn;
  if position('allocated_users' in lower(v_usage_fn))=0
     or position('active_locations' in lower(v_usage_fn))=0
     or position('active_businesses' in lower(v_usage_fn))=0 then
    raise exception 'FAIL: owner usage RPC must expose account-wide business, user and location usage'; end if;

  select pg_get_triggerdef(t.oid) into v_member_trigger
  from pg_trigger t where t.tgrelid='public.organization_memberships'::regclass
    and t.tgname='a_subscription_member_limit';
  if v_member_trigger is null
     or position('before insert or update' in lower(v_member_trigger))=0 then
    raise exception 'FAIL: membership quota trigger must guard inserts and reactivations'; end if;

  select pg_get_triggerdef(t.oid) into v_location_trigger
  from pg_trigger t where t.tgrelid='public.inventory_locations'::regclass
    and t.tgname='a_subscription_location_limit';
  if v_location_trigger is null
     or position('before insert or update' in lower(v_location_trigger))=0 then
    raise exception 'FAIL: location quota trigger must guard inserts and reactivations'; end if;

  if has_function_privilege('anon','public.get_account_plan_usage()','execute')
     or not has_function_privilege('authenticated','public.get_account_plan_usage()','execute') then
    raise exception 'FAIL: account usage RPC grants are not restricted to authenticated users'; end if;

  raise notice 'PASS: exact plan limits, shared distinct-user seats, shared locations, pending-invitation reservations, owner-only usage RPC and reactivation guards';
end $$;
