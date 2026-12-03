-- Read-only diagnostics. Run after the migration in the Supabase SQL editor.
-- These counts intentionally exclude names, email addresses, and auth metadata.
SELECT t.tgname, t.tgenabled, pg_get_triggerdef(t.oid) AS definition
FROM pg_trigger t
WHERE t.tgrelid = 'auth.users'::regclass AND NOT t.tgisinternal;

SELECT p.proname, p.prosecdef AS security_definer, p.proconfig,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname IN ('handle_new_auth_user', 'complete_my_profile');
-- Expected: both search paths are empty; anon cannot execute either function;
-- authenticated can execute only complete_my_profile.

SELECT count(*) AS auth_accounts,
  count(*) FILTER (WHERE p.id IS NULL) AS accounts_without_profiles,
  count(*) FILTER (WHERE p.id IS NULL AND (
    nullif(btrim(u.raw_user_meta_data->>'first_name'), '') IS NULL OR
    nullif(btrim(u.raw_user_meta_data->>'last_name'), '') IS NULL OR
    coalesce(u.raw_user_meta_data->>'account_type', '') NOT IN ('Customer', 'Service Provider')
  )) AS accounts_requiring_explicit_completion
FROM auth.users u LEFT JOIN public.profiles p ON p.id = u.id;

SELECT count(*) AS providers_missing_details
FROM public.profiles p LEFT JOIN public.provider_details d ON d.user_id = p.id
WHERE p.account_type = 'Service Provider' AND d.id IS NULL;

SELECT relname, relrowsecurity AS rls_enabled FROM pg_class
WHERE oid IN ('public.profiles'::regclass, 'public.provider_details'::regclass);

-- Run after 20261201_provider_registration.sql. These are read-only checks.
SELECT column_name,data_type FROM information_schema.columns
WHERE table_schema='public' AND table_name='provider_details'
  AND column_name IN ('service_category_id','store_location','onboarding_completed_at','primary_service_area','service_areas');

SELECT t.tgname,t.tgenabled,pg_get_triggerdef(t.oid) AS definition
FROM pg_trigger t WHERE t.tgrelid='auth.users'::regclass AND NOT t.tgisinternal
ORDER BY t.tgname;

SELECT p.proname,p.prosecdef,p.proconfig,
  has_function_privilege('anon',p.oid,'EXECUTE') AS anon_can_execute,
  has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_can_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.proname IN ('write_provider_onboarding','complete_provider_onboarding',
  'save_provider_auth_registration','review_provider_registration','public_provider_stores','provider_public_statistics');
-- The helper and trigger functions must not be executable by anon/authenticated.
-- Only the public map/statistics projections are intentionally callable by anon.
