-- SQL script to add the 5 requested Kareli mosques to Supabase

-- 1. Iqra Masjid
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Iqra Masjid', 'Ghaus Nagar', '39N/42, Ghaus Nagar, J.K. Nagar, Kareli, Prayagraj, Uttar Pradesh 211016', 25.4278, 81.8112, 'https://www.google.com/maps/search/?api=1&query=25.4278,81.8112', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (mosque_id, updated_at)
SELECT id, now() FROM new_mosque;

-- 2. Masjid-e-Abu Hurairah
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Abu Hurairah', 'J.K. Nagar', 'Kala Danda / J.K. Nagar (adjacent to Ghaus Nagar), Kareli, Prayagraj, Uttar Pradesh 211016', 25.4292, 81.8125, 'https://www.google.com/maps/search/?api=1&query=25.4292,81.8125', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (mosque_id, updated_at)
SELECT id, now() FROM new_mosque;

-- 3. Masjid Karamat Ki Chauki
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Karamat Ki Chauki', 'Karamat Ki Chauki', 'Karamat Ki Chauki, Kareli, Prayagraj, Uttar Pradesh 211016', 25.4298, 81.8175, 'https://www.google.com/maps/search/?api=1&query=25.4298,81.8175', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (mosque_id, updated_at)
SELECT id, now() FROM new_mosque;

-- 4. Masjid-e-Rizwan
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Rizwan', 'GTB Nagar', 'Block D, GTB Nagar, Kareli, Prayagraj, Uttar Pradesh 211016', 25.4286, 81.8196, 'https://www.google.com/maps/search/?api=1&query=25.4286,81.8196', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (mosque_id, updated_at)
SELECT id, now() FROM new_mosque;

-- 5. Masjid-e-Ayesha (R.A.)
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Ayesha (R.A.)', 'Khwaja Nagar', 'Khwaja Nagar / Daiwghat, Kareli, Prayagraj, Uttar Pradesh 211016', 25.4300, 81.8400, 'https://www.google.com/maps/search/?api=1&query=25.4300,81.8400', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (mosque_id, updated_at)
SELECT id, now() FROM new_mosque;