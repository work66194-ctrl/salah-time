-- SQL script to add/update the 5 Kareli mosques in Supabase with accurate coordinates

-- 1. Masjid-e-Aamina (GTB Nagar, Kareli)
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Aamina', 'GTB Nagar', 'Opposite Railway Line, GTB Nagar, Kareli, Prayagraj', 25.430313, 81.818563, 'https://www.google.com/maps/search/?api=1&query=Masjid-e-Aamina+GTB+Nagar+Kareli+Prayagraj', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (
  mosque_id, fajr_adhan, fajr_iqamah, dhuhr_adhan, dhuhr_iqamah, asr_adhan, asr_iqamah,
  maghrib_adhan, maghrib_iqamah, isha_adhan, isha_iqamah, jumuah_khutbah, jumuah_iqamah
)
SELECT id, '05:00', '05:30', '12:25', '13:00', '15:45', '16:15', '18:15', '18:25', '19:35', '20:00', '13:00', '13:30'
FROM new_mosque;

-- 2. Ghausiya Mosque (60 Feet Rd, Ghaus Nagar, Kareli)
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Ghausiya Mosque', 'Ghaus Nagar', '60 Feet Rd, Ghaus Nagar, Kareli, Prayagraj', 25.427222, 81.815833, 'https://www.google.com/maps/search/?api=1&query=Ghausiya+Mosque+60+Feet+Rd+Kareli+Prayagraj', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (
  mosque_id, fajr_adhan, fajr_iqamah, dhuhr_adhan, dhuhr_iqamah, asr_adhan, asr_iqamah,
  maghrib_adhan, maghrib_iqamah, isha_adhan, isha_iqamah, jumuah_khutbah, jumuah_iqamah
)
SELECT id, '05:00', '05:30', '12:25', '13:00', '15:45', '16:15', '18:15', '18:25', '19:35', '20:00', '13:00', '13:30'
FROM new_mosque;

-- 3. Masjid-e-Fatima (Karelabagh / Karamat Chowki, Kareli)
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Fatima', 'Karelabagh', '18/33p/1, Karelabagh, Karamat Chowki, Kareli, Prayagraj', 25.418250, 81.814500, 'https://www.google.com/maps/search/?api=1&query=Masjid-e-Fatima+Karelabagh+Kareli+Prayagraj', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (
  mosque_id, fajr_adhan, fajr_iqamah, dhuhr_adhan, dhuhr_iqamah, asr_adhan, asr_iqamah,
  maghrib_adhan, maghrib_iqamah, isha_adhan, isha_iqamah, jumuah_khutbah, jumuah_iqamah
)
SELECT id, '05:00', '05:30', '12:25', '13:00', '15:45', '16:15', '18:15', '18:25', '19:35', '20:00', '13:00', '13:30'
FROM new_mosque;

-- 4. Noori Masjid (14a/1 Nihalpur, Akbarpur, Kareli)
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Noori Masjid', 'Nihalpur', '14a/1, Nihalpur, Akbarpur, Kareli, Prayagraj', 25.430850, 81.813200, 'https://www.google.com/maps/search/?api=1&query=Noori+Masjid+Nihalpur+Kareli+Prayagraj', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (
  mosque_id, fajr_adhan, fajr_iqamah, dhuhr_adhan, dhuhr_iqamah, asr_adhan, asr_iqamah,
  maghrib_adhan, maghrib_iqamah, isha_adhan, isha_iqamah, jumuah_khutbah, jumuah_iqamah
)
SELECT id, '05:00', '05:30', '12:25', '13:00', '15:45', '16:15', '18:15', '18:25', '19:35', '20:00', '13:00', '13:30'
FROM new_mosque;

-- 5. Billal Masjid GangaGanj Allahabad (GangaGanj / Noorullah Rd, GTB Nagar, Kareli)
WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Billal Masjid GangaGanj Allahabad', 'GTB Nagar', 'GangaGanj, GTB Nagar, Noorullah Rd, Kareli, Prayagraj', 25.438500, 81.826800, 'https://www.google.com/maps/search/?api=1&query=Billal+Masjid+GangaGanj+GTB+Nagar+Kareli+Prayagraj', true)
  RETURNING id
)
, new_facilities AS (
  INSERT INTO public.facilities (mosque_id, has_wudu_area, has_womens_area, has_wheelchair_access, has_ac, has_parking, has_library)
  SELECT id, true, false, false, true, true, false FROM new_mosque
)
INSERT INTO public.prayers (
  mosque_id, fajr_adhan, fajr_iqamah, dhuhr_adhan, dhuhr_iqamah, asr_adhan, asr_iqamah,
  maghrib_adhan, maghrib_iqamah, isha_adhan, isha_iqamah, jumuah_khutbah, jumuah_iqamah
)
SELECT id, '05:00', '05:30', '12:25', '13:00', '15:45', '16:15', '18:15', '18:25', '19:35', '20:00', '13:00', '13:30'
FROM new_mosque;
