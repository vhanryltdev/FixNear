-- Run AFTER 20261130_intelligent_discovery.sql. Additive: no accounts removed,
-- no approval changes, no RLS disabled. Store coordinates are public business pins.
BEGIN;
ALTER TABLE public.provider_details
  ADD COLUMN IF NOT EXISTS service_category_id text REFERENCES public.service_categories(id),
  ADD COLUMN IF NOT EXISTS store_location jsonb,
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz;

CREATE OR REPLACE FUNCTION public.is_public_store_point(p jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
BEGIN
  IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
  IF jsonb_typeof(p->'latitude') IS DISTINCT FROM 'number'
    OR jsonb_typeof(p->'longitude') IS DISTINCT FROM 'number' THEN RETURN false; END IF;
  RETURN (p - ARRAY['latitude','longitude']) = '{}'::jsonb
    AND (p->>'latitude')::numeric BETWEEN -90 AND 90
    AND (p->>'longitude')::numeric BETWEEN -180 AND 180;
END;
$$;
ALTER TABLE public.provider_details DROP CONSTRAINT IF EXISTS provider_public_store_valid;
ALTER TABLE public.provider_details ADD CONSTRAINT provider_public_store_valid
  CHECK (store_location IS NULL OR public.is_public_store_point(store_location));
ALTER TABLE public.provider_details DROP CONSTRAINT IF EXISTS provider_completed_setup_valid;
ALTER TABLE public.provider_details ADD CONSTRAINT provider_completed_setup_valid CHECK (
  onboarding_completed_at IS NULL OR (
    nullif(btrim(business_name), '') IS NOT NULL AND service_category_id IS NOT NULL
    AND nullif(btrim(description), '') IS NOT NULL AND primary_service_area IS NOT NULL
    AND (home_service OR shop_service)
    AND (NOT shop_service OR store_location IS NOT NULL)
    AND (shop_service OR store_location IS NULL)
  )
);

-- Private helper: caller IDs are supplied only by trusted trigger/RPC wrappers.
CREATE OR REPLACE FUNCTION public.write_provider_onboarding(p_user_id uuid, p_data jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  business text := nullif(btrim(p_data->>'business_name'), '');
  category text := p_data->>'category';
  about text := nullif(btrim(p_data->>'description'), '');
  primary_area jsonb := p_data->'primary_service_area';
  coverage jsonb := p_data->'service_areas';
  store jsonb := nullif(p_data->'store_location', 'null'::jsonb);
  home_mode boolean;
  shop_mode boolean;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=p_user_id AND account_type='Service Provider') THEN
    RAISE EXCEPTION 'A Service Provider profile is required'; END IF;
  IF business IS NULL OR length(business)>160 OR about IS NULL OR length(about)>2000
    OR NOT EXISTS (SELECT 1 FROM public.service_categories WHERE id=category) THEN
    RAISE EXCEPTION 'Complete your business name, service category, and description'; END IF;
  IF jsonb_typeof(p_data->'home_service') IS DISTINCT FROM 'boolean'
    OR jsonb_typeof(p_data->'shop_service') IS DISTINCT FROM 'boolean' THEN
    RAISE EXCEPTION 'Choose a valid service type'; END IF;
  home_mode := (p_data->>'home_service')::boolean;
  shop_mode := (p_data->>'shop_service')::boolean;
  IF NOT (home_mode OR shop_mode) THEN RAISE EXCEPTION 'Choose at least one service type'; END IF;
  IF NOT public.is_service_area(primary_area) OR NOT public.is_service_area_list(coverage, 30) THEN
    RAISE EXCEPTION 'Choose valid administrative areas'; END IF;
  IF jsonb_array_length(coverage)=0 THEN RAISE EXCEPTION 'Select at least one service coverage area'; END IF;
  IF shop_mode AND NOT coalesce(public.is_public_store_point(store),false) THEN
    RAISE EXCEPTION 'Confirm valid public store coordinates'; END IF;
  -- Home-only professionals must never publish residential coordinates.
  IF NOT shop_mode THEN store := NULL; END IF;
  INSERT INTO public.provider_details (user_id, business_name, service_category_id, description,
    specialization, primary_service_area, service_areas, home_service, shop_service,
    store_location, onboarding_completed_at, approval_status)
  VALUES (p_user_id,business,category,about,
    (SELECT name FROM public.service_categories WHERE id=category),primary_area,coverage,home_mode,shop_mode,store,now(),'pending')
  ON CONFLICT (user_id) DO UPDATE SET business_name=EXCLUDED.business_name,
    service_category_id=EXCLUDED.service_category_id, description=EXCLUDED.description,
    specialization=EXCLUDED.specialization, primary_service_area=EXCLUDED.primary_service_area,
    service_areas=EXCLUDED.service_areas, home_service=EXCLUDED.home_service,
    shop_service=EXCLUDED.shop_service, store_location=EXCLUDED.store_location,
    onboarding_completed_at=coalesce(public.provider_details.onboarding_completed_at,now()), updated_at=now();
END;
$$;
REVOKE ALL ON FUNCTION public.write_provider_onboarding(uuid,jsonb) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.complete_provider_onboarding(p_data jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id=auth.uid() AND email_confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Sign in with a confirmed email before completing business setup'; END IF;
  PERFORM public.write_provider_onboarding(auth.uid(),p_data);
END;
$$;
REVOKE ALL ON FUNCTION public.complete_provider_onboarding(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.complete_provider_onboarding(jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.save_provider_auth_registration() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.raw_user_meta_data->>'account_type'='Service Provider'
    AND NEW.raw_user_meta_data->'provider_onboarding'->>'version'='1' THEN
    PERFORM public.write_provider_onboarding(NEW.id,NEW.raw_user_meta_data->'provider_onboarding');
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.save_provider_auth_registration() FROM PUBLIC,anon,authenticated;
-- AFTER INSERT triggers run alphabetically; existing on_auth_user_created creates
-- the profile first, in the same transaction even when confirmation is required.
DROP TRIGGER IF EXISTS zz_save_provider_registration ON auth.users;
CREATE TRIGGER zz_save_provider_registration AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.save_provider_auth_registration();

-- Existing owner-write policies must not allow self-approval.
CREATE OR REPLACE FUNCTION public.guard_provider_registration_approval() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF coalesce(auth.role(),'') <> 'service_role' AND session_user <> 'postgres' AND NOT public.is_admin() THEN
    IF TG_OP='INSERT' THEN NEW.approval_status := 'pending';
    ELSIF NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN
      RAISE EXCEPTION 'Only an administrator can review a professional registration';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS guard_provider_registration_approval ON public.provider_details;
CREATE TRIGGER guard_provider_registration_approval BEFORE INSERT OR UPDATE ON public.provider_details
  FOR EACH ROW EXECUTE FUNCTION public.guard_provider_registration_approval();

-- Review both records atomically; ordinary providers cannot approve themselves.
CREATE OR REPLACE FUNCTION public.review_provider_registration(p_provider_id uuid,p_approved boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF p_approved IS NULL THEN RAISE EXCEPTION 'Choose an approval decision'; END IF;
  UPDATE public.provider_details SET approval_status=CASE WHEN p_approved THEN 'approved' ELSE 'rejected' END,updated_at=now()
    WHERE user_id=p_provider_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Professional details were not found'; END IF;
  UPDATE public.profiles SET is_verified=p_approved,updated_at=now() WHERE id=p_provider_id AND account_type='Service Provider';
  IF NOT FOUND THEN RAISE EXCEPTION 'Service Provider profile was not found'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.review_provider_registration(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.review_provider_registration(uuid,boolean) TO authenticated;

-- Explicit public projection: no email, phone, Auth metadata, or private addresses.
CREATE OR REPLACE FUNCTION public.public_provider_stores()
RETURNS TABLE(id uuid,name text,latitude double precision,longitude double precision)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.id,
    CASE WHEN d.shop_service AND d.store_location IS NOT NULL THEN d.business_name
      ELSE d.business_name || ' · service area (approximate)' END,
    CASE WHEN d.shop_service AND d.store_location IS NOT NULL THEN (d.store_location->>'latitude')::double precision
      ELSE coalesce(barangay.latitude,city.latitude) END,
    CASE WHEN d.shop_service AND d.store_location IS NOT NULL THEN (d.store_location->>'longitude')::double precision
      ELSE coalesce(barangay.longitude,city.longitude) END
  FROM public.provider_details d JOIN public.profiles p ON p.id=d.user_id
  LEFT JOIN public.location_reference_points barangay ON barangay.code=d.primary_service_area->'barangay'->>'code'
  LEFT JOIN public.location_reference_points city ON city.code=d.primary_service_area->'city'->>'code'
  WHERE p.account_type='Service Provider' AND NOT p.is_suspended
    AND d.approval_status='approved' AND NOT d.is_demo
    AND d.onboarding_completed_at IS NOT NULL AND jsonb_array_length(d.service_areas)>0
    AND ((d.shop_service AND d.store_location IS NOT NULL)
      OR (d.home_service AND coalesce(barangay.latitude,city.latitude) IS NOT NULL))
    AND EXISTS(SELECT 1 FROM public.services s WHERE s.provider_id=p.id AND s.availability_status='available')
  ORDER BY p.id LIMIT 500;
$$;
REVOKE ALL ON FUNCTION public.public_provider_stores() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_provider_stores() TO anon,authenticated;
CREATE OR REPLACE FUNCTION public.provider_public_statistics(p_id uuid)
RETURNS TABLE(rating numeric,review_count bigint,completed_jobs bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT (SELECT avg(r.rating)::numeric FROM public.reviews r WHERE r.provider_id=p_id),
    (SELECT count(*) FROM public.reviews r WHERE r.provider_id=p_id),
    (SELECT count(*) FROM public.bookings b WHERE b.provider_id=p_id AND b.status='completed')
  WHERE EXISTS(SELECT 1 FROM public.profiles p JOIN public.provider_details d ON d.user_id=p.id
    WHERE p.id=p_id AND p.account_type='Service Provider' AND NOT p.is_suspended
      AND d.approval_status='approved' AND NOT d.is_demo);
$$;
REVOKE ALL ON FUNCTION public.provider_public_statistics(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.provider_public_statistics(uuid) TO anon,authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
