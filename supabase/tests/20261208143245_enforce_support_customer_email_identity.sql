-- Regression check: customer support email must match the authenticated email claim.
do $$
declare
  v_check text;
begin
  select with_check
  into v_check
  from pg_policies
  where schemaname = 'public'
    and tablename = 'veltro_support_conversations'
    and policyname = 'Customers create own support conversations';

  if v_check is null
     or position('customer_email' in lower(v_check)) = 0
     or position('auth.jwt' in lower(v_check)) = 0
     or position('auth.uid' in lower(v_check)) = 0 then
    raise exception 'FAIL: customer support conversation email must be bound to the authenticated identity';
  end if;

  raise notice 'PASS: support conversation email is bound to the authenticated account';
end
$$;
