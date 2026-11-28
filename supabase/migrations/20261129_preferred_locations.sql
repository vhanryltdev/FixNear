-- Requires the existing marketplace and 20261127 availability migrations.
-- Stores administrative areas only. No GPS coordinates or private addresses.
BEGIN;
-- Reconcile columns when the original supabase-schema.sql was installed first.
-- CREATE TABLE IF NOT EXISTS in the marketplace migration cannot add them.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_available boolean NOT NULL DEFAULT true;
ALTER TABLE public.provider_details
  ADD COLUMN IF NOT EXISTS specialization text,
  ADD COLUMN IF NOT EXISTS is_available_now boolean DEFAULT true;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS image_url text;
CREATE OR REPLACE FUNCTION public.is_service_place(p jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
BEGIN
  IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
  RETURN coalesce((p - ARRAY['code','name']) = '{}'::jsonb
    AND p->>'code' ~ '^\d{10}$' AND length(btrim(p->>'name')) BETWEEN 1 AND 160, false);
END;
$$;
CREATE OR REPLACE FUNCTION public.is_service_area(a jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
BEGIN
  IF jsonb_typeof(a) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
  RETURN coalesce((a - ARRAY['region','province','city','barangay','areaCode']) = '{}'::jsonb
    AND public.is_service_place(a->'region') AND public.is_service_place(a->'city')
    AND (a->'province' = 'null'::jsonb OR public.is_service_place(a->'province'))
    AND (a->'barangay' = 'null'::jsonb OR public.is_service_place(a->'barangay'))
    AND a->>'areaCode' ~ '^\d{10}$', false);
END;
$$;
CREATE OR REPLACE FUNCTION public.is_service_area_list(items jsonb, max_count integer) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
BEGIN
  IF jsonb_typeof(items) IS DISTINCT FROM 'array' THEN RETURN false; END IF;
  RETURN jsonb_array_length(items) <= max_count AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(items) value WHERE NOT public.is_service_area(value));
END;
$$;
CREATE OR REPLACE FUNCTION public.is_location_preferences(p jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
BEGIN
  IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
  RETURN coalesce((p - ARRAY['selected','recent','saved']) = '{}'::jsonb
    AND (p->'selected' = 'null'::jsonb OR public.is_service_area(p->'selected'))
    AND public.is_service_area_list(p->'recent', 10) AND public.is_service_area_list(p->'saved', 10), false);
END;
$$;

CREATE TABLE IF NOT EXISTS public.user_location_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  preferences jsonb NOT NULL DEFAULT '{"selected":null,"recent":[],"saved":[]}'::jsonb
    CHECK (public.is_location_preferences(preferences)),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_location_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own preferred locations" ON public.user_location_preferences;
CREATE POLICY "Users read own preferred locations" ON public.user_location_preferences
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users insert own preferred locations" ON public.user_location_preferences;
CREATE POLICY "Users insert own preferred locations" ON public.user_location_preferences
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users update own preferred locations" ON public.user_location_preferences;
CREATE POLICY "Users update own preferred locations" ON public.user_location_preferences
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
GRANT SELECT, INSERT, UPDATE ON public.user_location_preferences TO authenticated;
REVOKE ALL ON public.user_location_preferences FROM PUBLIC, anon;

ALTER TABLE public.provider_details ADD COLUMN IF NOT EXISTS service_areas jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.provider_details DROP CONSTRAINT IF EXISTS provider_service_areas_valid;
ALTER TABLE public.provider_details ADD CONSTRAINT provider_service_areas_valid CHECK (public.is_service_area_list(service_areas, 30));
CREATE INDEX IF NOT EXISTS idx_provider_service_areas ON public.provider_details USING gin(service_areas);

CREATE OR REPLACE FUNCTION public.add_my_service_area(p_area jsonb) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND account_type = 'Service Provider') THEN
    RAISE EXCEPTION 'A service provider account is required'; END IF;
  IF NOT public.is_service_area(p_area) THEN RAISE EXCEPTION 'Select a valid administrative area'; END IF;
  UPDATE public.provider_details SET service_areas = coalesce((
    SELECT jsonb_agg(a) FROM jsonb_array_elements(service_areas) a
    WHERE coalesce(a->'barangay'->>'code', a->'city'->>'code') <> coalesce(p_area->'barangay'->>'code', p_area->'city'->>'code')
  ), '[]'::jsonb) || jsonb_build_array(p_area), updated_at = now() WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Complete your provider profile before adding coverage'; END IF;
END;
$$;
CREATE OR REPLACE FUNCTION public.remove_my_service_area(p_code text) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  UPDATE public.provider_details SET service_areas = coalesce((SELECT jsonb_agg(a)
    FROM jsonb_array_elements(service_areas) a
    WHERE coalesce(a->'barangay'->>'code', a->'city'->>'code') <> p_code), '[]'::jsonb), updated_at = now()
  WHERE user_id = auth.uid();
END;
$$;
REVOKE ALL ON FUNCTION public.add_my_service_area(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.remove_my_service_area(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_my_service_area(jsonb), public.remove_my_service_area(text) TO authenticated;

-- Public discovery returns only public provider data and actual service/review records.
CREATE OR REPLACE FUNCTION public.nearby_service_providers(p_region_code text, p_city_code text, p_barangay_code text DEFAULT NULL)
RETURNS TABLE (id uuid, name text, avatar_url text, specialization text, is_verified boolean,
  available boolean, rating numeric, review_count bigint, services jsonb)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT p.id, coalesce(nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), d.business_name),
    p.avatar_url, d.specialization, p.is_verified,
    coalesce(p.is_available, false) AND coalesce(d.is_available_now, false),
    r.rating, r.review_count,
    coalesce((SELECT jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'price', s.price,
      'category_id', s.category_id, 'image_url', s.image_url, 'availability_status', s.availability_status) ORDER BY s.price, s.id)
      FROM (SELECT s.* FROM public.services s WHERE s.provider_id = p.id ORDER BY s.price, s.id LIMIT 12) s), '[]'::jsonb)
  FROM public.provider_details d JOIN public.profiles p ON p.id = d.user_id
  CROSS JOIN LATERAL (SELECT avg(v.rating)::numeric AS rating, count(*) AS review_count FROM public.reviews v WHERE v.provider_id = p.id) r
  WHERE d.approval_status = 'approved' AND p.account_type = 'Service Provider' AND NOT p.is_suspended
    AND p_region_code ~ '^\d{10}$' AND p_city_code ~ '^\d{10}$'
    AND d.service_areas @> jsonb_build_array(jsonb_build_object('region', jsonb_build_object('code', p_region_code),
      'city', jsonb_build_object('code', p_city_code)))
    AND EXISTS (SELECT 1 FROM jsonb_array_elements(d.service_areas) a
      WHERE a->'region'->>'code' = p_region_code AND a->'city'->>'code' = p_city_code
      AND (p_barangay_code IS NULL OR a->'barangay' = 'null'::jsonb OR a->'barangay'->>'code' = p_barangay_code))
  ORDER BY r.rating DESC NULLS LAST, r.review_count DESC, p.id LIMIT 50;
$$;
REVOKE ALL ON FUNCTION public.nearby_service_providers(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.nearby_service_providers(text, text, text) TO anon, authenticated;
COMMIT;
