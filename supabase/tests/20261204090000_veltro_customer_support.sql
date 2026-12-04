-- Veltro support inbox authorization contract. Catalog assertions only.
do $$
declare
  v_policy text;
  v_function text;
begin
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='veltro_support_agents' and c.relrowsecurity
  ) then raise exception 'FAIL: support-agent RLS is not enabled'; end if;

  if has_table_privilege('anon','public.veltro_support_agents','select')
     or has_table_privilege('authenticated','public.veltro_support_agents','select')
     or has_table_privilege('authenticated','public.veltro_support_agents','insert')
     or has_table_privilege('authenticated','public.veltro_support_agents','update')
     or has_table_privilege('authenticated','public.veltro_support_agents','delete') then
    raise exception 'FAIL: support-agent directory must not be exposed to clients'; end if;

  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='veltro_support_conversations' and c.relrowsecurity
  ) or not exists (
    select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='veltro_support_messages' and c.relrowsecurity
  ) then raise exception 'FAIL: support conversation/message RLS is not enabled'; end if;

  if has_table_privilege('anon','public.veltro_support_conversations','select')
     or has_table_privilege('anon','public.veltro_support_messages','select')
     or not has_table_privilege('authenticated','public.veltro_support_conversations','select')
     or not has_table_privilege('authenticated','public.veltro_support_conversations','insert')
     or not has_table_privilege('authenticated','public.veltro_support_conversations','update')
     or has_table_privilege('authenticated','public.veltro_support_conversations','delete')
     or not has_table_privilege('authenticated','public.veltro_support_messages','select')
     or not has_table_privilege('authenticated','public.veltro_support_messages','insert')
     or has_table_privilege('authenticated','public.veltro_support_messages','update')
     or has_table_privilege('authenticated','public.veltro_support_messages','delete') then
    raise exception 'FAIL: support conversation/message grants are too broad or incomplete'; end if;

  if has_function_privilege('anon','public.provision_veltro_support_agent(uuid,text)','execute')
     or has_function_privilege('authenticated','public.provision_veltro_support_agent(uuid,text)','execute')
     or not has_function_privilege('service_role','public.provision_veltro_support_agent(uuid,text)','execute') then
    raise exception 'FAIL: support provisioning RPC must be service-role-only'; end if;

  if has_function_privilege('anon','public.is_veltro_support_agent()','execute')
     or not has_function_privilege('authenticated','public.is_veltro_support_agent()','execute') then
    raise exception 'FAIL: support-agent predicate grants are incorrect'; end if;

  select qual into v_policy from pg_policies
  where schemaname='public' and tablename='veltro_support_conversations'
    and policyname='Customers and support read support conversations';
  if v_policy is null or position('auth.uid()' in lower(v_policy))=0
     or position('is_veltro_support_agent' in lower(v_policy))=0 then
    raise exception 'FAIL: conversation reads must be limited to owner or support agent'; end if;

  select with_check into v_policy from pg_policies
  where schemaname='public' and tablename='veltro_support_messages'
    and policyname='Conversation participants send support messages';
  if v_policy is null or position('sender_user_id' in lower(v_policy))=0
     or position('sender_role' in lower(v_policy))=0
     or position('is_veltro_support_agent' in lower(v_policy))=0 then
    raise exception 'FAIL: message sender identity and role must be enforced by RLS'; end if;

  select pg_get_functiondef('public.prevent_support_agent_organization_membership()'::regprocedure)
    into v_function;
  if position('veltro_support_agents' in lower(v_function))=0
     or position('cannot be added to business workspaces' in lower(v_function))=0 then
    raise exception 'FAIL: support agents must be prevented from joining business workspaces'; end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid='public.organization_memberships'::regclass
      and tgname='prevent_support_agent_workspace_membership'
      and not tgisinternal
  ) then raise exception 'FAIL: support-agent workspace isolation trigger is missing'; end if;

  raise notice 'PASS: support-only directory, customer-owned conversations, support inbox access, message sender validation, and workspace-membership isolation';
end $$;
