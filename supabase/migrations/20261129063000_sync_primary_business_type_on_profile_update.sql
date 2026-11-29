-- Keep the canonical primary business type in sync when an Owner/Admin
-- changes the workspace type through update_organization_profile().
-- Industry-table RLS policies read organization_business_types, while the
-- application router reads organizations.business_type; both must agree.

create or replace function private.sync_organization_primary_business_type()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.business_type is distinct from old.business_type then
    update public.organization_business_types
    set is_primary = false
    where organization_id = new.id
      and is_primary = true
      and business_type <> new.business_type;

    insert into public.organization_business_types (
      organization_id,
      business_type,
      is_primary,
      configuration
    )
    values (
      new.id,
      new.business_type,
      true,
      '{}'::jsonb
    )
    on conflict (organization_id, business_type)
    do update set is_primary = true;
  end if;

  return new;
end;
$function$;

revoke all on function private.sync_organization_primary_business_type() from public, anon, authenticated;

drop trigger if exists sync_organization_primary_business_type on public.organizations;
create trigger sync_organization_primary_business_type
after update of business_type on public.organizations
for each row
execute function private.sync_organization_primary_business_type();
