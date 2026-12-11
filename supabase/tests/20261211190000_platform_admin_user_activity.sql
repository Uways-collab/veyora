-- Read-only regression checks for the Platform Admin user directory.
do $$
declare
  v_users_fn text;
  v_overview_fn text;
  v_activity_fn text;
  v_record_acl boolean;
  v_directory_acl boolean;
begin
  if to_regclass('public.platform_user_activity') is null then
    raise exception 'FAIL: platform_user_activity table is missing';
  end if;

  if not (select relrowsecurity from pg_class where oid='public.platform_user_activity'::regclass) then
    raise exception 'FAIL: activity table must have RLS enabled';
  end if;

  select pg_get_functiondef('public.platform_admin_users(text,integer,integer)'::regprocedure) into v_users_fn;
  if position('public.is_platform_admin()' in v_users_fn)=0
     or position('auth.users' in v_users_fn)=0
     or position('last_app_active_at' in v_users_fn)=0
     or position('account_age_days' in v_users_fn)=0
     or position('active_memberships' in v_users_fn)=0
     or position('active_days' in v_users_fn)=0
     or position('deleted_at is null' in lower(v_users_fn))=0 then
    raise exception 'FAIL: complete user directory must be platform-admin-only and include account/activity data';
  end if;

  select pg_get_functiondef('public.platform_admin_overview()'::regprocedure) into v_overview_fn;
  if position('users_with_active_membership' in v_overview_fn)=0
     or position('users_signed_in_last_30_days' in v_overview_fn)=0
     or position('users_active_in_app_last_30_days' in v_overview_fn)=0
     or position('deleted_at is null' in lower(v_overview_fn))=0 then
    raise exception 'FAIL: overview must distinguish total accounts, business users, sign-ins and app activity';
  end if;

  select pg_get_functiondef('public.record_platform_user_activity()'::regprocedure) into v_activity_fn;
  if position('auth.uid()' in v_activity_fn)=0
     or position('5 minutes' in v_activity_fn)=0 then
    raise exception 'FAIL: activity writes must be self-scoped and throttled';
  end if;

  select has_function_privilege('anon','public.platform_admin_users(text,integer,integer)','execute')
    or not has_function_privilege('authenticated','public.platform_admin_users(text,integer,integer)','execute')
    into v_directory_acl;
  if v_directory_acl then raise exception 'FAIL: user directory function grants are incorrect'; end if;

  select has_function_privilege('anon','public.record_platform_user_activity()','execute')
    or not has_function_privilege('authenticated','public.record_platform_user_activity()','execute')
    into v_record_acl;
  if v_record_acl then raise exception 'FAIL: activity RPC grants are incorrect'; end if;

  raise notice 'PASS: RLS-protected activity table, throttled self-only activity RPC, admin-only paginated user directory, and distinct account/sign-in/app-activity metrics';
end $$;
