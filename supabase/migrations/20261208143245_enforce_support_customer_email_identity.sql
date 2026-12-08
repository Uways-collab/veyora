-- Prevent a customer from spoofing the email displayed in the Veltro support inbox.
-- The signed-in email claim is supplied by Supabase Auth, not by the client request body.

drop policy if exists "Customers create own support conversations"
  on public.veltro_support_conversations;

create policy "Customers create own support conversations"
on public.veltro_support_conversations
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and not public.is_veltro_support_agent()
  and lower(btrim(customer_email)) =
      lower(btrim(coalesce((select auth.jwt() ->> 'email'), '')))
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
