-- Complete Supabase Database Setup Script for "Salah Time Prayagraj"
-- Run this ENTIRE script in your Supabase SQL Editor once.

-- 1. Create Mosques Table
CREATE TABLE IF NOT EXISTS public.mosques (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  area text NOT NULL,
  address text NOT NULL,
  latitude double precision,
  longitude double precision,
  google_maps_link text,
  is_approved boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Prayers Table
CREATE TABLE IF NOT EXISTS public.prayers (
  mosque_id uuid REFERENCES public.mosques(id) ON DELETE CASCADE PRIMARY KEY,
  fajr_adhan text,
  fajr_iqamah text,
  dhuhr_adhan text,
  dhuhr_iqamah text,
  asr_adhan text,
  asr_iqamah text,
  maghrib_adhan text,
  maghrib_iqamah text,
  isha_adhan text,
  isha_iqamah text,
  jumuah_khutbah text,
  jumuah_iqamah text,
  ramadan_taraweeh text,
  ramadan_announcements text,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create Facilities Table
CREATE TABLE IF NOT EXISTS public.facilities (
  mosque_id uuid REFERENCES public.mosques(id) ON DELETE CASCADE PRIMARY KEY,
  has_womens_area boolean DEFAULT false,
  has_wudu_area boolean DEFAULT false,
  has_ac boolean DEFAULT false,
  has_wheelchair_access boolean DEFAULT false,
  has_parking boolean DEFAULT false,
  has_library boolean DEFAULT false
);

-- 4. Create Admin Profiles Table
CREATE TABLE IF NOT EXISTS public.mosque_admins (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  mosque_id uuid REFERENCES public.mosques(id) ON DELETE CASCADE,
  is_platform_admin boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, mosque_id)
);

-- 5. Create Time Suggestions Table
CREATE TABLE IF NOT EXISTS public.time_suggestions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  mosque_id uuid REFERENCES public.mosques(id) ON DELETE CASCADE,
  prayer_name text NOT NULL,
  suggested_time text NOT NULL,
  status text DEFAULT 'pending',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Grant table permissions to anon, authenticated, and service_role
GRANT ALL ON TABLE public.mosques TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.prayers TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.facilities TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.time_suggestions TO anon, authenticated, service_role;

-- Enable Row Level Security (RLS)
ALTER TABLE public.mosques ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mosque_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_suggestions ENABLE ROW LEVEL SECURITY;

-- Drop Existing Policies (Avoid duplicates)
DROP POLICY IF EXISTS "Anyone can view approved mosques" ON public.mosques;
DROP POLICY IF EXISTS "Enable insert for mosques" ON public.mosques;
DROP POLICY IF EXISTS "Enable update for mosques" ON public.mosques;
DROP POLICY IF EXISTS "Allow public insert for mosques" ON public.mosques;

DROP POLICY IF EXISTS "Anyone can view prayers" ON public.prayers;
DROP POLICY IF EXISTS "Enable insert for prayers" ON public.prayers;
DROP POLICY IF EXISTS "Enable update for prayers" ON public.prayers;
DROP POLICY IF EXISTS "Allow public insert for prayers" ON public.prayers;

DROP POLICY IF EXISTS "Anyone can view facilities" ON public.facilities;
DROP POLICY IF EXISTS "Enable insert for facilities" ON public.facilities;
DROP POLICY IF EXISTS "Enable update for facilities" ON public.facilities;
DROP POLICY IF EXISTS "Allow public insert for facilities" ON public.facilities;

DROP POLICY IF EXISTS "Admins can view their own roles" ON public.mosque_admins;

DROP POLICY IF EXISTS "Anyone can insert time suggestions" ON public.time_suggestions;
DROP POLICY IF EXISTS "Anyone can view suggestions" ON public.time_suggestions;

-- Create RLS Policies
CREATE POLICY "Enable select for all mosques" ON public.mosques FOR SELECT TO public USING (true);
CREATE POLICY "Allow public insert for mosques" ON public.mosques FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for mosques" ON public.mosques FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can view prayers" ON public.prayers FOR SELECT USING (true);
CREATE POLICY "Allow public insert for prayers" ON public.prayers FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for prayers" ON public.prayers FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can view facilities" ON public.facilities FOR SELECT USING (true);
CREATE POLICY "Allow public insert for facilities" ON public.facilities FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for facilities" ON public.facilities FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Admins can view their own roles" ON public.mosque_admins FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Anyone can insert time suggestions" ON public.time_suggestions FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view suggestions" ON public.time_suggestions FOR SELECT USING (true);

-- Insert Sample Mosques in Prayagraj
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, is_approved)
  VALUES ('Jama Masjid', 'Chowk', 'Chowk, Prayagraj, UP 211003', 25.4411, 81.8310, true)
  RETURNING id
), new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, false, true FROM new_mosque
)
INSERT INTO public.prayers (
  mosque_id, fajr_adhan, fajr_iqamah, dhuhr_adhan, dhuhr_iqamah, asr_adhan, asr_iqamah, 
  maghrib_adhan, maghrib_iqamah, isha_adhan, isha_iqamah, jumuah_khutbah, jumuah_iqamah, 
  ramadan_taraweeh, ramadan_announcements
)
SELECT id, '05:05', '05:45', '12:25', '13:15', '15:45', '16:30', '18:15', '18:25', '19:35', '20:15', '13:00', '13:30', '20:30', 'Iftar arranged daily during Ramadan.'
FROM new_mosque;

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, is_approved)
  VALUES ('Masjid e Umar', 'Civil Lines', 'MG Marg, Civil Lines, Prayagraj', 25.4526, 81.8331, true)
  RETURNING id
), new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, true, true, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (
  mosque_id, fajr_adhan, fajr_iqamah, dhuhr_adhan, dhuhr_iqamah, asr_adhan, asr_iqamah, 
  maghrib_adhan, maghrib_iqamah, isha_adhan, isha_iqamah, jumuah_khutbah, jumuah_iqamah
)
SELECT id, '05:10', '05:30', '12:25', '13:15', '15:50', '16:15', '18:15', '18:25', '19:35', '20:00', '13:15', '13:45'
FROM new_mosque;

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, is_approved)
  VALUES ('Kareli Badi Masjid', 'Kareli', 'Kareli, Prayagraj', 25.4215, 81.8105, true)
  RETURNING id
), new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, true, false, true, true, true FROM new_mosque
)
INSERT INTO public.prayers (
  mosque_id, fajr_adhan, fajr_iqamah, dhuhr_adhan, dhuhr_iqamah, asr_adhan, asr_iqamah, 
  maghrib_adhan, maghrib_iqamah, isha_adhan, isha_iqamah, jumuah_khutbah, jumuah_iqamah
)
SELECT id, '05:00', '05:20', '12:25', '13:00', '15:45', '16:00', '18:15', '18:25', '19:35', '19:50', '13:00', '13:30'
FROM new_mosque;
