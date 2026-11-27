-- ==============================================================================
-- FixNear Official Supabase Database Schema
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ==============================================================================

-- 1. PROFILES TABLE
-- Linked directly to auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  account_type TEXT NOT NULL DEFAULT 'Customer' CHECK (account_type IN ('Customer', 'Service Provider', 'Administrator')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. PROVIDER DETAILS TABLE
-- Extra business information for Service Providers
CREATE TABLE IF NOT EXISTS public.provider_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  business_name TEXT,
  description TEXT,
  service_area TEXT,
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. CATEGORIES TABLE
-- Service categories (e.g., cars, appliances, home, etc.)
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT
);

-- Seed initial 6 categories if not present
INSERT INTO public.categories (id, name, description, icon) VALUES
  ('cars', 'Cars & Automotive', 'Trusted mechanics for engine repair, oil changes, brakes, and diagnostics.', 'Car'),
  ('appliances', 'Appliances', 'Repair specialists for fridges, washers, dryers, and all home appliances.', 'Settings'),
  ('home', 'Home & House', 'General contractors for plumbing, electrical, painting, and home repairs.', 'Home'),
  ('motorcycles', 'Motorcycles', 'Experienced bike mechanics for maintenance, parts, and engine overhauls.', 'Bike'),
  ('electronics', 'Electronics', 'Technicians for TV, audio equipment, gaming consoles, and smart devices.', 'Zap'),
  ('computers', 'PC & Computers', 'Specialists for laptop upgrades, custom PC builds, and software support.', 'Monitor')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon;

-- 4. SERVICES TABLE
-- Specific services offered by service providers
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id TEXT REFERENCES public.categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  availability_status TEXT NOT NULL DEFAULT 'available' CHECK (availability_status IN ('available', 'busy', 'unavailable')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 5. BOOKINGS TABLE
-- Customer bookings for services
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
  booking_date TEXT NOT NULL,
  booking_time TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'completed', 'cancelled')),
  total_price NUMERIC(10,2),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 6. REVIEWS TABLE
-- Customer reviews for completed bookings
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- ==============================================================================
-- INDEXES FOR PERFORMANCE
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_provider_details_user_id ON public.provider_details(user_id);
CREATE INDEX IF NOT EXISTS idx_services_provider_id ON public.services(provider_id);
CREATE INDEX IF NOT EXISTS idx_services_category_id ON public.services(category_id);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON public.bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_provider_id ON public.bookings(provider_id);
CREATE INDEX IF NOT EXISTS idx_reviews_provider_id ON public.reviews(provider_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if re-running
DO $$
BEGIN
  -- profiles
  DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;
  DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

  -- provider_details
  DROP POLICY IF EXISTS "Approved providers are viewable by everyone" ON public.provider_details;
  DROP POLICY IF EXISTS "Providers can insert their own details" ON public.provider_details;
  DROP POLICY IF EXISTS "Providers can update their own details" ON public.provider_details;

  -- categories
  DROP POLICY IF EXISTS "Categories are viewable by everyone" ON public.categories;

  -- services
  DROP POLICY IF EXISTS "Services are viewable by everyone" ON public.services;
  DROP POLICY IF EXISTS "Providers can manage their own services" ON public.services;

  -- bookings
  DROP POLICY IF EXISTS "Customers and providers can view their bookings" ON public.bookings;
  DROP POLICY IF EXISTS "Customers can create bookings" ON public.bookings;
  DROP POLICY IF EXISTS "Participants can update booking status" ON public.bookings;

  -- reviews
  DROP POLICY IF EXISTS "Reviews are viewable by everyone" ON public.reviews;
  DROP POLICY IF EXISTS "Customers can submit reviews for their bookings" ON public.reviews;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- 1. Profiles Policies
CREATE POLICY "Profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- 2. Provider Details Policies
CREATE POLICY "Approved providers are viewable by everyone"
  ON public.provider_details FOR SELECT
  USING (approval_status = 'approved' OR auth.uid() = user_id);

CREATE POLICY "Providers can insert their own details"
  ON public.provider_details FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Providers can update their own details"
  ON public.provider_details FOR UPDATE
  USING (auth.uid() = user_id);

-- 3. Categories Policies
CREATE POLICY "Categories are viewable by everyone"
  ON public.categories FOR SELECT
  USING (true);

-- 4. Services Policies
CREATE POLICY "Services are viewable by everyone"
  ON public.services FOR SELECT
  USING (true);

CREATE POLICY "Providers can manage their own services"
  ON public.services FOR ALL
  USING (auth.uid() = provider_id)
  WITH CHECK (auth.uid() = provider_id);

-- 5. Bookings Policies
CREATE POLICY "Customers and providers can view their bookings"
  ON public.bookings FOR SELECT
  USING (auth.uid() = customer_id OR auth.uid() = provider_id);

CREATE POLICY "Customers can create bookings"
  ON public.bookings FOR INSERT
  WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Participants can update booking status"
  ON public.bookings FOR UPDATE
  USING (auth.uid() = customer_id OR auth.uid() = provider_id);

-- 6. Reviews Policies
CREATE POLICY "Reviews are viewable by everyone"
  ON public.reviews FOR SELECT
  USING (true);

CREATE POLICY "Customers can submit reviews for their bookings"
  ON public.reviews FOR INSERT
  WITH CHECK (auth.uid() = customer_id);

-- ==============================================================================
-- AUTOMATIC TIMESTAMPS TRIGGER
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_profiles_updated ON public.profiles;
CREATE TRIGGER on_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_updated_at();

DROP TRIGGER IF EXISTS on_provider_details_updated ON public.provider_details;
CREATE TRIGGER on_provider_details_updated
  BEFORE UPDATE ON public.provider_details
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_updated_at();
