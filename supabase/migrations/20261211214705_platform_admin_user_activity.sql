-- Accurate platform-wide user directory and in-app activity tracking.
-- Activity is updated at most once every five minutes per user.

create table if not exists public.platform_user_activity (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_active_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

alter table public.platform_user_activity enable row level security;
revoke all on table public.platform_user_activity from public, anon, authenticated;

create table if not exists public.platform_user_activity_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_date date not null default ((pg_catalog.now() at time zone 'UTC')::date),
  created_at timestamptz not null default pg_catalog.now(),
  primary key (user_id,activity_date)
);

alter table public.platform_user_activity_days enable row level security;
revoke all on table public.platform_user_activity_days from public, anon, authenticated;

create or replace function public.record_platform_user_activity()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication is required to record activity.' using errcode = '42501';
  end if;

  insert into public.platform_user_activity_days(user_id,activity_date)
  values(v_user_id,((pg_catalog.now() at time zone 'UTC')::date))
  on conflict (user_id,activity_date) do nothing;

  insert into public.platform_user_activity(user_id,last_active_at,updated_at)
  values(v_user_id,pg_catalog.now(),pg_catalog.now())
  on conflict (user_id) do update
    set last_active_at = excluded.last_active_at,
        updated_at = excluded.updated_at
    where public.platform_user_activity.last_active_at < pg_catalog.now() - interval '5 minutes';
end;
$function$;

revoke all on function public.record_platform_user_activity() from public, anon;
grant execute on function public.record_platform_user_activity() to authenticated;

create or replace function public.platform_admin_users(
  p_search text default null,
  p_limit integer default 25,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_search text := nullif(pg_catalog.btrim(coalesce(p_search,'')),'');
  v_limit integer := greatest(1,least(coalesce(p_limit,25),100));
  v_offset integer := greatest(coalesce(p_offset,0),0);
  v_total integer := 0;
  v_users jsonb := '[]'::jsonb;
begin
  if not public.is_platform_admin() then
    raise exception 'Platform Admin access is required.' using errcode = '42501';
  end if;

  select count(*)::integer into v_total
  from auth.users u
  where u.deleted_at is null and (v_search is null or u.email ilike '%' || v_search || '%');

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', page.id,
      'email', page.email,
      'created_at', page.created_at,
      'account_age_days', page.account_age_days,
      'last_sign_in_at', page.last_sign_in_at,
      'last_app_active_at', page.last_app_active_at,
      'days_since_last_app_active', page.days_since_last_app_active,
      'active_days', page.active_days,
      'is_confirmed', page.confirmed_at is not null,
      'is_banned', page.banned_until is not null and page.banned_until > pg_catalog.now(),
      'active_memberships', page.active_memberships
    ) order by page.created_at desc
  ),'[]'::jsonb)
  into v_users
  from (
    select
      u.id,u.email,u.created_at,u.confirmed_at,u.last_sign_in_at,u.banned_until,
      floor(extract(epoch from (pg_catalog.now()-u.created_at))/86400)::integer as account_age_days,
      a.last_active_at as last_app_active_at,
      case when a.last_active_at is null then null
        else floor(extract(epoch from (pg_catalog.now()-a.last_active_at))/86400)::integer
      end as days_since_last_app_active,
      (select count(*)::integer from public.platform_user_activity_days d
       where d.user_id=u.id) as active_days,
      (select count(*)::integer from public.organization_memberships m
       where m.user_id=u.id and m.is_active=true) as active_memberships
    from auth.users u
    left join public.platform_user_activity a on a.user_id=u.id
    where u.deleted_at is null
      and (v_search is null or u.email ilike '%' || v_search || '%')
    order by u.created_at desc
    limit v_limit offset v_offset
  ) page;

  return jsonb_build_object(
    'total',v_total,
    'limit',v_limit,
    'offset',v_offset,
    'users',v_users
  );
end;
$function$;

revoke all on function public.platform_admin_users(text,integer,integer) from public, anon;
grant execute on function public.platform_admin_users(text,integer,integer) to authenticated;

create or replace function public.platform_admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  result jsonb;
begin
  if not public.is_platform_admin() then
    raise exception 'Platform Admin access is required.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'generated_at', pg_catalog.now(),
    'users_total', (select count(*) from auth.users where deleted_at is null),
    'users_last_30_days', (select count(*) from auth.users where deleted_at is null and created_at >= pg_catalog.now() - interval '30 days'),
    'users_last_7_days', (select count(*) from auth.users where deleted_at is null and created_at >= pg_catalog.now() - interval '7 days'),
    'users_with_active_membership', (select count(distinct user_id) from public.organization_memberships where is_active=true),
    'users_signed_in_last_30_days', (select count(*) from auth.users where deleted_at is null and last_sign_in_at >= pg_catalog.now() - interval '30 days'),
    'users_active_in_app_last_30_days', (select count(*) from public.platform_user_activity where last_active_at >= pg_catalog.now() - interval '30 days'),
    'banned_users', (select count(*) from auth.users where deleted_at is null and banned_until is not null and banned_until > pg_catalog.now()),
    'workspaces_total', (select count(*) from public.organizations where deleted_at is null),
    'owner_accounts_total', (select count(distinct user_id) from public.organization_memberships where role = 'owner' and is_active=true),
    'memberships_total', (select count(*) from public.organization_memberships where is_active=true),
    'paid_accounts', (
      select count(distinct m.user_id)
      from public.organization_memberships m
      join public.organization_subscriptions s on s.organization_id = m.organization_id
      where m.role = 'owner' and m.is_active=true and (
        (s.status = 'active' and (s.current_period_ends_at is null or s.current_period_ends_at > pg_catalog.now()))
        or (s.status = 'cancelled' and s.cancel_at_period_end = true and s.current_period_ends_at > pg_catalog.now())
      )
    ),
    'trial_accounts', (
      select count(distinct m.user_id)
      from public.organization_memberships m
      join public.organization_subscriptions s on s.organization_id = m.organization_id
      where m.role = 'owner' and m.is_active=true and s.status = 'trialing'
        and s.trial_ends_at is not null and s.trial_ends_at > pg_catalog.now()
    ),
    'successful_payments', (
      select count(*) from public.billing_transactions
      where status = 'succeeded' and purpose = 'subscription_payment'
    ),
    'failed_payments', (
      select count(*) from public.billing_transactions
      where status in ('failed','abandoned') and purpose = 'subscription_payment'
    ),
    'revenue_by_currency', coalesce((
      select jsonb_agg(jsonb_build_object(
        'currency', currency,
        'total_minor_units', total_minor_units,
        'transactions', transactions
      ) order by currency)
      from (
        select currency, sum(amount_minor_units)::bigint as total_minor_units, count(*)::bigint as transactions
        from public.billing_transactions
        where status = 'succeeded' and purpose = 'subscription_payment'
        group by currency
      ) revenue
    ), '[]'::jsonb),
    'workspaces_by_type', coalesce((
      select jsonb_agg(jsonb_build_object('business_type', business_type, 'count', total) order by total desc, business_type)
      from (
        select coalesce(nullif(business_type,''),'unspecified') as business_type, count(*)::bigint as total
        from public.organizations where deleted_at is null
        group by coalesce(nullif(business_type,''),'unspecified')
      ) types
    ), '[]'::jsonb),
    'recent_users', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'email', email, 'created_at', created_at,
        'last_sign_in_at', last_sign_in_at,
        'banned', banned_until is not null and banned_until > pg_catalog.now()
      ) order by created_at desc)
      from (select id,email,created_at,last_sign_in_at,banned_until from auth.users
            where deleted_at is null order by created_at desc limit 8) recent
    ), '[]'::jsonb),
    'recent_workspaces', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', recent.id, 'name', recent.name, 'business_type', recent.business_type,
        'country', recent.country, 'created_at', recent.created_at,
        'owner_email', recent.owner_email
      ) order by recent.created_at desc)
      from (
        select o.id,o.name,o.business_type,o.country,o.created_at,u.email as owner_email
        from public.organizations o
        left join lateral (
          select m.user_id from public.organization_memberships m
          where m.organization_id = o.id and m.role = 'owner'
          order by m.created_at asc limit 1
        ) owner_row on true
        left join auth.users u on u.id = owner_row.user_id
        where o.deleted_at is null
        order by o.created_at desc limit 8
      ) recent
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$function$;

revoke all on function public.platform_admin_overview() from public, anon;
grant execute on function public.platform_admin_overview() to authenticated;

notify pgrst, 'reload schema';
