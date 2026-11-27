-- Apply after the existing 20261125-20261127 migrations.
-- Incomplete legacy metadata requires explicit profile completion.
BEGIN;
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF nullif(btrim(NEW.raw_user_meta_data->>'first_name'), '') IS NULL
    OR nullif(btrim(NEW.raw_user_meta_data->>'last_name'), '') IS NULL
    OR coalesce(NEW.raw_user_meta_data->>'account_type', '') NOT IN ('Customer', 'Service Provider')
    OR NEW.email IS NULL THEN RETURN NEW; END IF;
  INSERT INTO public.profiles (id, first_name, last_name, email, phone, account_type)
  VALUES (NEW.id, btrim(NEW.raw_user_meta_data->>'first_name'), btrim(NEW.raw_user_meta_data->>'last_name'),
    NEW.email, nullif(btrim(NEW.raw_user_meta_data->>'phone'), ''), NEW.raw_user_meta_data->>'account_type')
  ON CONFLICT (id) DO NOTHING;
  IF NEW.raw_user_meta_data->>'account_type' = 'Service Provider' THEN
    INSERT INTO public.provider_details (user_id, business_name, service_area, description, approval_status)
    VALUES (NEW.id, nullif(btrim(NEW.raw_user_meta_data->>'business_name'), ''),
      nullif(btrim(NEW.raw_user_meta_data->>'service_area'), ''),
      nullif(btrim(NEW.raw_user_meta_data->>'description'), ''), 'pending')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Never infer names or roles for legacy accounts; leave existing records untouched.
INSERT INTO public.profiles (id, first_name, last_name, email, phone, account_type)
SELECT u.id, btrim(u.raw_user_meta_data->>'first_name'), btrim(u.raw_user_meta_data->>'last_name'),
  u.email, nullif(btrim(u.raw_user_meta_data->>'phone'), ''), u.raw_user_meta_data->>'account_type'
FROM auth.users u
WHERE nullif(btrim(u.raw_user_meta_data->>'first_name'), '') IS NOT NULL
  AND nullif(btrim(u.raw_user_meta_data->>'last_name'), '') IS NOT NULL
  AND u.raw_user_meta_data->>'account_type' IN ('Customer', 'Service Provider')
  AND u.email IS NOT NULL
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.provider_details (user_id, business_name, service_area, description, approval_status)
SELECT p.id, nullif(btrim(u.raw_user_meta_data->>'business_name'), ''),
  nullif(btrim(u.raw_user_meta_data->>'service_area'), ''),
  nullif(btrim(u.raw_user_meta_data->>'description'), ''), 'pending'
FROM public.profiles p JOIN auth.users u ON u.id = p.id
WHERE p.account_type = 'Service Provider'
ON CONFLICT (user_id) DO NOTHING;

-- Caller identity and confirmed email come from Auth, never from client input.
CREATE OR REPLACE FUNCTION public.complete_my_profile(
  p_first_name text, p_last_name text, p_phone text, p_account_type text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  caller_id uuid := auth.uid();
  caller_email text;
BEGIN
  IF caller_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF nullif(btrim(p_first_name), '') IS NULL OR nullif(btrim(p_last_name), '') IS NULL
    OR coalesce(p_account_type, '') NOT IN ('Customer', 'Service Provider') THEN
    RAISE EXCEPTION 'Your name and a valid account type are required';
  END IF;
  SELECT email INTO caller_email FROM auth.users WHERE id = caller_id AND email_confirmed_at IS NOT NULL;
  IF caller_email IS NULL THEN RAISE EXCEPTION 'Confirm your email before completing your profile'; END IF;
  INSERT INTO public.profiles (id, first_name, last_name, email, phone, account_type)
  VALUES (caller_id, btrim(p_first_name), btrim(p_last_name), caller_email,
    nullif(btrim(p_phone), ''), p_account_type)
  ON CONFLICT (id) DO NOTHING;
  -- Uses the persisted role; cannot change an existing customer's role.
  INSERT INTO public.provider_details (user_id, business_name, service_area, approval_status)
  SELECT id, NULL, NULL, 'pending' FROM public.profiles
  WHERE id = caller_id AND account_type = 'Service Provider'
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.complete_my_profile(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_my_profile(text, text, text, text) TO authenticated;
COMMIT;
