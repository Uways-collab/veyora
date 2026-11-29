-- Reclassify the explicitly confirmed Uways log workspace as Logistics.
-- This is a one-workspace data correction; all operational and finance records remain intact.
-- The immutable-type trigger is disabled only inside this migration transaction and is
-- re-enabled before commit. Any failed guard aborts the transaction and rolls back the DDL.

DO $migration$
DECLARE
  v_org_id constant uuid := '1a53559c-d4ba-4434-8cea-dd82f40265a4';
  v_org_count integer;
  v_primary_count integer;
  v_updated_orgs integer;
  v_updated_types integer;
BEGIN
  PERFORM 1
  FROM public.organizations
  WHERE id = v_org_id
    AND name = 'Uways log'
    AND business_type = 'distribution'
  FOR UPDATE;
  GET DIAGNOSTICS v_org_count = ROW_COUNT;

  IF v_org_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one Uways log Distribution workspace; found %', v_org_count;
  END IF;

  SELECT count(*)
    INTO v_primary_count
  FROM public.organization_business_types
  WHERE organization_id = v_org_id
    AND is_primary = true
    AND business_type = 'distribution';

  IF v_primary_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one primary Distribution business type; found %', v_primary_count;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.organization_business_types
    WHERE organization_id = v_org_id
      AND business_type = 'logistics'
  ) THEN
    RAISE EXCEPTION 'Uways log already has a Logistics business type; refusing duplicate conversion';
  END IF;

  ALTER TABLE public.organizations DISABLE TRIGGER a_business_type_immutable;

  UPDATE public.organizations
  SET business_type = 'logistics',
      updated_at = now()
  WHERE id = v_org_id
    AND name = 'Uways log'
    AND business_type = 'distribution';
  GET DIAGNOSTICS v_updated_orgs = ROW_COUNT;

  UPDATE public.organization_business_types
  SET business_type = 'logistics'
  WHERE organization_id = v_org_id
    AND is_primary = true
    AND business_type = 'distribution';
  GET DIAGNOSTICS v_updated_types = ROW_COUNT;

  ALTER TABLE public.organizations ENABLE TRIGGER a_business_type_immutable;

  IF v_updated_orgs <> 1 OR v_updated_types <> 1 THEN
    RAISE EXCEPTION 'Unexpected update counts: organizations %, primary business types %',
      v_updated_orgs, v_updated_types;
  END IF;
END;
$migration$;
