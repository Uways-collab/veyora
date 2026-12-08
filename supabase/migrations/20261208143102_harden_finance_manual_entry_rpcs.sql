-- Harden manual finance RPC wrappers before they inspect or lock tenant accounts.
-- The downstream finance_post_journal guard remains in place as defence in depth.

create or replace function public.finance_cash_movement(
  p_organization_id uuid,
  p_financial_account_id uuid,
  p_offset_ledger_account_id uuid,
  p_amount numeric,
  p_movement text,
  p_movement_date date,
  p_description text,
  p_idempotency_key uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_account public.finance_accounts%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not public.has_sales_role(
    p_organization_id,
    array['owner', 'admin', 'manager']::text[]
  ) then
    raise exception 'Not authorised for Finance in this organisation' using errcode = '42501';
  end if;

  if p_amount is null or p_amount <= 0 or p_movement is null or p_movement not in ('deposit', 'withdrawal') then
    raise exception 'Invalid cash movement';
  end if;

  select *
  into v_account
  from public.finance_accounts
  where organization_id = p_organization_id
    and id = p_financial_account_id
    and is_active
  for update;

  if not found then
    raise exception 'Active financial account not found';
  end if;

  if not exists (
    select 1
    from public.finance_ledger_accounts
    where organization_id = p_organization_id
      and id = p_offset_ledger_account_id
      and is_active
      and account_type <> 'asset'
  ) then
    raise exception 'Offset must be an active non-cash ledger account';
  end if;

  if p_movement = 'deposit' then
    return public.finance_post_journal(
      p_organization_id, p_movement_date, p_description, 'deposit',
      p_idempotency_key, p_idempotency_key,
      jsonb_build_array(
        jsonb_build_object('ledger_account_id', v_account.ledger_account_id, 'financial_account_id', v_account.id, 'debit', p_amount, 'credit', 0),
        jsonb_build_object('ledger_account_id', p_offset_ledger_account_id, 'debit', 0, 'credit', p_amount)
      )
    );
  end if;

  return public.finance_post_journal(
    p_organization_id, p_movement_date, p_description, 'withdrawal',
    p_idempotency_key, p_idempotency_key,
    jsonb_build_array(
      jsonb_build_object('ledger_account_id', p_offset_ledger_account_id, 'debit', p_amount, 'credit', 0),
      jsonb_build_object('ledger_account_id', v_account.ledger_account_id, 'financial_account_id', v_account.id, 'debit', 0, 'credit', p_amount)
    )
  );
end;
$function$;

create or replace function public.finance_opening_balance(
  p_organization_id uuid,
  p_financial_account_id uuid,
  p_amount numeric,
  p_as_of_date date,
  p_idempotency_key uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_account public.finance_accounts%rowtype;
  v_equity uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not public.has_sales_role(
    p_organization_id,
    array['owner', 'admin', 'manager']::text[]
  ) then
    raise exception 'Not authorised for Finance in this organisation' using errcode = '42501';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Opening balance must be positive';
  end if;

  select *
  into v_account
  from public.finance_accounts
  where organization_id = p_organization_id
    and id = p_financial_account_id
    and is_active
  for update;

  if not found then
    raise exception 'Active financial account not found';
  end if;

  select id
  into v_equity
  from public.finance_ledger_accounts
  where organization_id = p_organization_id
    and account_code = '3000'
    and is_active;

  if v_equity is null then
    raise exception 'Opening balance equity account is not configured';
  end if;

  return public.finance_post_journal(
    p_organization_id, p_as_of_date,
    'Opening balance - ' || v_account.account_name,
    'opening_balance', p_financial_account_id, p_idempotency_key,
    jsonb_build_array(
      jsonb_build_object('ledger_account_id', v_account.ledger_account_id, 'financial_account_id', v_account.id, 'debit', p_amount, 'credit', 0),
      jsonb_build_object('ledger_account_id', v_equity, 'debit', 0, 'credit', p_amount)
    )
  );
end;
$function$;

create or replace function public.finance_transfer(
  p_organization_id uuid,
  p_from_account_id uuid,
  p_to_account_id uuid,
  p_amount numeric,
  p_transfer_date date,
  p_description text,
  p_idempotency_key uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_from public.finance_accounts%rowtype;
  v_to public.finance_accounts%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not public.has_sales_role(
    p_organization_id,
    array['owner', 'admin', 'manager']::text[]
  ) then
    raise exception 'Not authorised for Finance in this organisation' using errcode = '42501';
  end if;

  if p_amount is null or p_amount <= 0 or p_from_account_id = p_to_account_id then
    raise exception 'Transfer requires two different accounts and a positive amount';
  end if;

  -- Lock both accounts in a stable order to avoid opposite-direction transfer deadlocks.
  perform 1
  from public.finance_accounts
  where organization_id = p_organization_id
    and id in (p_from_account_id, p_to_account_id)
    and is_active
  order by id
  for update;

  select *
  into v_from
  from public.finance_accounts
  where organization_id = p_organization_id
    and id = p_from_account_id
    and is_active;

  select *
  into v_to
  from public.finance_accounts
  where organization_id = p_organization_id
    and id = p_to_account_id
    and is_active;

  if v_from.id is null or v_to.id is null then
    raise exception 'Both financial accounts must be active';
  end if;

  if v_from.currency_code <> v_to.currency_code then
    raise exception 'Transfers between different currencies are not supported';
  end if;

  return public.finance_post_journal(
    p_organization_id,
    p_transfer_date,
    coalesce(nullif(btrim(p_description), ''), 'Transfer: ' || v_from.account_name || ' to ' || v_to.account_name),
    'transfer',
    p_idempotency_key,
    p_idempotency_key,
    jsonb_build_array(
      jsonb_build_object('ledger_account_id', v_to.ledger_account_id, 'financial_account_id', v_to.id, 'debit', p_amount, 'credit', 0),
      jsonb_build_object('ledger_account_id', v_from.ledger_account_id, 'financial_account_id', v_from.id, 'debit', 0, 'credit', p_amount)
    )
  );
end;
$function$;
