-- Regression checks for early authorisation in privileged manual finance RPCs.
do $$
declare
  v_definition text;
  v_guard integer;
  v_account_lookup integer;
  v_function regprocedure;
begin
  foreach v_function in array array[
    'public.finance_cash_movement(uuid,uuid,uuid,numeric,text,date,text,uuid)'::regprocedure,
    'public.finance_opening_balance(uuid,uuid,numeric,date,uuid)'::regprocedure,
    'public.finance_transfer(uuid,uuid,uuid,numeric,date,text,uuid)'::regprocedure
  ] loop
    v_definition := pg_get_functiondef(v_function);

    v_guard := position('auth.uid() is null' in lower(v_definition));
    if v_guard = 0 then
      raise exception 'FAIL: % has no explicit authentication guard', v_function;
    end if;

    if position('has_sales_role' in lower(v_definition)) = 0 then
      raise exception 'FAIL: % has no organisation finance-role guard', v_function;
    end if;

    v_account_lookup := position(E'from public.finance_accounts\\n  where' in lower(v_definition));
    if v_account_lookup = 0 or v_guard > v_account_lookup
       or position('has_sales_role' in lower(v_definition)) > v_account_lookup then
      raise exception 'FAIL: % inspects/locks tenant accounts before authorisation', v_function;
    end if;

    if position('set search_path to' in lower(v_definition)) = 0 then
      raise exception 'FAIL: % must pin its search_path', v_function;
    end if;
  end loop;

  raise notice 'PASS: all manual finance RPCs authenticate and verify tenant role before account access';
end
$$;
