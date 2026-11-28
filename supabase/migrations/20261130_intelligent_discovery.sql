-- Apply after preferred_locations; additive, no fabricated coordinates or reviews.
BEGIN;
-- Older installations used supabase-schema.sql, whose CREATE TABLE IF NOT
-- EXISTS statements do not add columns from the marketplace migration.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_available boolean NOT NULL DEFAULT true;
ALTER TABLE public.provider_details
  ADD COLUMN IF NOT EXISTS specialization text,
  ADD COLUMN IF NOT EXISTS is_available_now boolean DEFAULT true;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS image_url text;

CREATE TABLE IF NOT EXISTS public.discovery_environment (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  environment text NOT NULL DEFAULT 'production' CHECK (environment IN ('production','development','staging'))
);
INSERT INTO public.discovery_environment(singleton) VALUES(true) ON CONFLICT DO NOTHING;
ALTER TABLE public.discovery_environment ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.discovery_environment FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.discovery_environment TO service_role;

ALTER TABLE public.provider_details
  ADD COLUMN IF NOT EXISTS primary_service_area jsonb,
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS max_travel_km numeric NOT NULL DEFAULT 25 CHECK (max_travel_km BETWEEN 0 AND 250),
  ADD COLUMN IF NOT EXISTS home_service boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS shop_service boolean NOT NULL DEFAULT true;
ALTER TABLE public.provider_details DROP CONSTRAINT IF EXISTS provider_primary_area_valid;
ALTER TABLE public.provider_details ADD CONSTRAINT provider_primary_area_valid
  CHECK (primary_service_area IS NULL OR public.is_service_area(primary_service_area));
CREATE OR REPLACE FUNCTION public.guard_demo_provider() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' AND session_user <> 'postgres' THEN
    IF (TG_OP = 'INSERT' AND NEW.is_demo) OR (TG_OP = 'UPDATE' AND NEW.is_demo IS DISTINCT FROM OLD.is_demo) THEN
      RAISE EXCEPTION 'Only the development seeder can label demo accounts';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS guard_demo_provider ON public.provider_details;
CREATE TRIGGER guard_demo_provider BEFORE INSERT OR UPDATE ON public.provider_details
  FOR EACH ROW EXECUTE FUNCTION public.guard_demo_provider();

-- Administrative centroids must be imported from a reviewed, attributed dataset.
-- No customer coordinates are accepted or stored by discovery.
CREATE TABLE IF NOT EXISTS public.location_reference_points (
  code text PRIMARY KEY CHECK (code ~ '^\d{10}$'),
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  source_url text NOT NULL CHECK (source_url ~ '^https://'),
  reviewed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.location_reference_points ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public administrative reference points" ON public.location_reference_points;
CREATE POLICY "Public administrative reference points" ON public.location_reference_points FOR SELECT USING (true);
GRANT SELECT ON public.location_reference_points TO anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.location_reference_points FROM anon, authenticated;
GRANT ALL ON public.location_reference_points TO service_role;

CREATE OR REPLACE FUNCTION public.geographic_distance_km(lat1 double precision, lon1 double precision, lat2 double precision, lon2 double precision)
RETURNS double precision LANGUAGE sql IMMUTABLE STRICT SET search_path = '' AS $$
  SELECT 6371.0088 * 2 * asin(sqrt(least(1.0, greatest(0.0,
    power(sin(radians(lat2-lat1)/2),2) + cos(radians(lat1))*cos(radians(lat2))*power(sin(radians(lon2-lon1)/2),2)))));
$$;

CREATE OR REPLACE FUNCTION public.discover_service_providers(
  p_region_code text, p_city_code text, p_barangay_code text DEFAULT NULL,
  p_query text DEFAULT '', p_category text DEFAULT NULL, p_radius_km numeric DEFAULT NULL,
  p_expand boolean DEFAULT false, p_include_demo boolean DEFAULT false
) RETURNS TABLE (
  id uuid, name text, avatar_url text, specialization text, is_verified boolean,
  available boolean, rating numeric, review_count bigint, services jsonb,
  primary_service_area jsonb, service_areas jsonb, is_demo boolean, description text,
  distance_km double precision, location_priority integer, completed_jobs bigint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH eligible AS (
    SELECT p.id, concat_ws(' ',p.first_name,p.last_name) AS name, p.avatar_url, d.specialization,
      p.is_verified AND NOT d.is_demo AS is_verified,
      coalesce(p.is_available,false) AND coalesce(d.is_available_now,false) AS available,
      d.primary_service_area, d.service_areas, d.is_demo, d.description,
      public.geographic_distance_km(origin.latitude,origin.longitude,destination.latitude,destination.longitude) AS distance_km,
      coalesce(d.primary_service_area->'city'->>'code' = p_city_code, false) AS same_city,
      coalesce(p_barangay_code IS NOT NULL AND d.primary_service_area->'barangay'->>'code' = p_barangay_code,false) AS same_barangay,
      d.max_travel_km,
      (SELECT avg(v.rating)::numeric FROM public.reviews v WHERE v.provider_id=p.id) AS rating,
      (SELECT count(*) FROM public.reviews v WHERE v.provider_id=p.id) AS review_count,
      (SELECT count(*) FROM public.bookings b WHERE b.provider_id=p.id AND b.status='completed') AS completed_jobs,
      (SELECT jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'price',s.price,'category_id',s.category_id,
        'image_url',s.image_url,'availability_status',s.availability_status) ORDER BY s.price,s.id)
        FROM public.services s WHERE s.provider_id=p.id
        AND (p_category IS NULL OR s.category_id=p_category)
        AND NOT EXISTS (SELECT 1 FROM regexp_split_to_table(lower(btrim(p_query)), '\s+') term
          WHERE term <> '' AND position(term IN lower(concat_ws(' ',s.title,s.description,d.specialization)))=0)
      ) AS services
    FROM public.provider_details d JOIN public.profiles p ON p.id=d.user_id
    LEFT JOIN public.location_reference_points origin ON origin.code=coalesce(p_barangay_code,p_city_code)
    LEFT JOIN public.location_reference_points destination ON destination.code=coalesce(
      d.primary_service_area->'barangay'->>'code',d.primary_service_area->'city'->>'code')
    WHERE p_region_code ~ '^\d{10}$' AND p_city_code ~ '^\d{10}$'
      AND (p_barangay_code IS NULL OR p_barangay_code ~ '^\d{10}$')
      AND (p_radius_km IS NULL OR p_radius_km IN (1,3,5,10,15,25))
      AND length(p_query)<=160 AND p.account_type='Service Provider' AND NOT p.is_suspended
      AND d.approval_status='approved'
      AND (NOT d.is_demo OR (p_include_demo AND EXISTS(SELECT 1 FROM public.discovery_environment WHERE environment IN ('development','staging'))))
      AND EXISTS (SELECT 1 FROM jsonb_array_elements(d.service_areas) a
        WHERE a->'region'->>'code'=p_region_code AND a->'city'->>'code'=p_city_code
        AND (a->'barangay'='null'::jsonb OR p_barangay_code IS NULL OR a->'barangay'->>'code'=p_barangay_code))
  ), ranked AS (
    SELECT e.*, CASE WHEN same_barangay THEN 1
      WHEN same_city AND distance_km <= 10 THEN 2
      WHEN same_city OR primary_service_area IS NULL THEN 3 ELSE 4 END AS location_priority
    FROM eligible e WHERE services IS NOT NULL
      AND (p_radius_km IS NULL OR distance_km <= p_radius_km)
      AND (distance_km IS NULL OR distance_km <= max_travel_km)
      AND (same_city OR primary_service_area IS NULL OR (p_expand AND distance_km <= least(25,max_travel_km)))
  )
  SELECT id,name,avatar_url,specialization,is_verified,available,rating,review_count,services,
    primary_service_area,service_areas,is_demo,description,distance_km,location_priority,completed_jobs
  FROM ranked ORDER BY location_priority, available DESC, distance_km ASC NULLS LAST,
    rating DESC NULLS LAST, completed_jobs DESC,is_verified DESC,id LIMIT 200;
$$;
REVOKE ALL ON FUNCTION public.discover_service_providers(text,text,text,text,text,numeric,boolean,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.discover_service_providers(text,text,text,text,text,numeric,boolean,boolean) TO anon,authenticated;
CREATE INDEX IF NOT EXISTS provider_primary_city ON public.provider_details ((primary_service_area->'city'->>'code'));
CREATE INDEX IF NOT EXISTS services_discovery_category ON public.services(category_id,provider_id);

-- The selected administrative area accompanies bookings; street addresses remain private.
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS service_area jsonb;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS service_mode text NOT NULL DEFAULT 'home' CHECK (service_mode IN ('home','shop'));
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS booking_service_area_valid;
ALTER TABLE public.bookings ADD CONSTRAINT booking_service_area_valid CHECK (service_area IS NULL OR public.is_service_area(service_area));
CREATE OR REPLACE FUNCTION public.check_booking_service_coverage() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  details public.provider_details;
  provider public.profiles;
  selected_date date;
  selected_time time;
BEGIN
  -- Preserve historical records; enforce coverage for newly created requests and confirmation.
  IF TG_OP='UPDATE' THEN
    IF NEW.status IN ('completed','cancelled','rejected') THEN RETURN NEW; END IF;
    IF NEW.status IS NOT DISTINCT FROM OLD.status
      AND NEW.service_area IS NOT DISTINCT FROM OLD.service_area
      AND NEW.provider_id IS NOT DISTINCT FROM OLD.provider_id
      AND NEW.service_id IS NOT DISTINCT FROM OLD.service_id
      AND NEW.service_mode IS NOT DISTINCT FROM OLD.service_mode
      AND NEW.booking_date IS NOT DISTINCT FROM OLD.booking_date
      AND NEW.booking_time IS NOT DISTINCT FROM OLD.booking_time THEN RETURN NEW; END IF;
    -- ON DELETE SET NULL must still allow services to be removed.
    IF NEW.service_id IS NULL AND OLD.service_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.services WHERE id=OLD.service_id) THEN RETURN NEW; END IF;
  END IF;
  IF NEW.service_area IS NULL THEN RAISE EXCEPTION 'Select a confirmed service area before booking'; END IF;
  SELECT * INTO details FROM public.provider_details WHERE user_id=NEW.provider_id;
  SELECT * INTO provider FROM public.profiles WHERE id=NEW.provider_id;
  IF details.user_id IS NULL OR provider.id IS NULL OR provider.account_type <> 'Service Provider'
    OR details.approval_status IS DISTINCT FROM 'approved' OR coalesce(provider.is_suspended,true)
    OR NOT coalesce(provider.is_available,false) OR NOT coalesce(details.is_available_now,false) THEN
    RAISE EXCEPTION 'This professional is not accepting bookings'; END IF;
  IF details.is_demo AND NOT EXISTS(SELECT 1 FROM public.discovery_environment WHERE environment IN ('development','staging')) THEN
    RAISE EXCEPTION 'Demo providers are not bookable in production'; END IF;
  IF (NEW.service_mode='home' AND NOT details.home_service) OR (NEW.service_mode='shop' AND NOT details.shop_service) THEN
    RAISE EXCEPTION 'This professional does not support the selected service mode'; END IF;
  IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(details.service_areas) a
    WHERE a->'region'->>'code'=NEW.service_area->'region'->>'code'
      AND a->'city'->>'code'=NEW.service_area->'city'->>'code'
      AND (a->'barangay'='null'::jsonb OR a->'barangay'->>'code'=NEW.service_area->'barangay'->>'code')) THEN
    RAISE EXCEPTION 'This professional does not cover the selected service area'; END IF;
  IF NEW.service_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.services s
    WHERE s.id=NEW.service_id AND s.provider_id=NEW.provider_id AND s.availability_status='available') THEN
    RAISE EXCEPTION 'Choose an available service from this professional'; END IF;
  BEGIN
    IF NEW.booking_date IS NULL OR NEW.booking_date !~ '^\d{4}-\d{2}-\d{2}$' THEN
      RAISE EXCEPTION 'Choose a valid future booking date';
    END IF;
    selected_date := NEW.booking_date::date;
    selected_time := NEW.booking_time::time;
  EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
    RAISE EXCEPTION 'Choose a valid booking date and time';
  END;
  -- Starting an existing job after its scheduled time is a valid transition.
  IF TG_OP='INSERT' THEN
    IF selected_date < (now() AT TIME ZONE 'Asia/Manila')::date
      OR (selected_date + selected_time) <= (now() AT TIME ZONE 'Asia/Manila') THEN
      RAISE EXCEPTION 'Choose a valid future booking date'; END IF;
  ELSIF NEW.status <> 'in_progress'
    OR NEW.booking_date IS DISTINCT FROM OLD.booking_date
    OR NEW.booking_time IS DISTINCT FROM OLD.booking_time THEN
    IF selected_date < (now() AT TIME ZONE 'Asia/Manila')::date
      OR (selected_date + selected_time) <= (now() AT TIME ZONE 'Asia/Manila') THEN
      RAISE EXCEPTION 'Choose a valid future booking date'; END IF;
  END IF;
  IF selected_time IS NULL OR NOT EXISTS(SELECT 1 FROM public.provider_availability a
    WHERE a.provider_id=NEW.provider_id AND a.is_available
      AND a.day_of_week=extract(dow FROM selected_date)
      AND selected_time >= a.start_time::time AND selected_time < a.end_time::time) THEN
    RAISE EXCEPTION 'This professional is not scheduled at the selected time'; END IF;
  SELECT price INTO NEW.total_price FROM public.services WHERE id=NEW.service_id;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS check_booking_service_coverage ON public.bookings;
CREATE TRIGGER check_booking_service_coverage BEFORE INSERT OR UPDATE OF status,service_area,provider_id,service_id,service_mode,booking_date,booking_time ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.check_booking_service_coverage();
NOTIFY pgrst, 'reload schema';
COMMIT;
