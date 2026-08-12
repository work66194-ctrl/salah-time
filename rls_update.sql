-- Complete RLS & Permissions Fix for Supabase (Run in SQL Editor)

-- 1. Grant table privileges to anon, authenticated, and service_role
GRANT ALL ON TABLE public.mosques TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.prayers TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.facilities TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.time_suggestions TO anon, authenticated, service_role;

-- 2. Drop any old conflicting policies
DROP POLICY IF EXISTS "Anyone can view approved mosques" ON public.mosques;
DROP POLICY IF EXISTS "Enable select for all mosques" ON public.mosques;
DROP POLICY IF EXISTS "Enable insert for mosques" ON public.mosques;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.mosques;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.mosques;
DROP POLICY IF EXISTS "Allow public insert for pending mosques" ON public.mosques;
DROP POLICY IF EXISTS "Allow public insert for mosques" ON public.mosques;

DROP POLICY IF EXISTS "Enable insert for prayers" ON public.prayers;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.prayers;
DROP POLICY IF EXISTS "Enable insert for prayer records" ON public.prayers;
DROP POLICY IF EXISTS "Allow public insert for prayers" ON public.prayers;

DROP POLICY IF EXISTS "Enable insert for facilities" ON public.facilities;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.facilities;
DROP POLICY IF EXISTS "Enable insert for facility records" ON public.facilities;
DROP POLICY IF EXISTS "Allow public insert for facilities" ON public.facilities;

-- 3. Create fresh, clean RLS policies for SELECT and INSERT access
CREATE POLICY "Enable select for all mosques" 
ON public.mosques FOR SELECT 
TO public 
USING (true);

CREATE POLICY "Allow public insert for mosques" 
ON public.mosques FOR INSERT 
TO public 
WITH CHECK (true);

CREATE POLICY "Allow public insert for prayers" 
ON public.prayers FOR INSERT 
TO public 
WITH CHECK (true);

CREATE POLICY "Allow public insert for facilities" 
ON public.facilities FOR INSERT 
TO public 
WITH CHECK (true);


