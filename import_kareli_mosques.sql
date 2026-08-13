-- SQL Migration to import 50 Kareli Mosques into Supabase
-- Make sure google_maps_link column exists
ALTER TABLE public.mosques ADD COLUMN IF NOT EXISTS google_maps_link text;

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Aamina', 'GTB Nagar', 'GTB Nagar, Kareli, Prayagraj', 25.4239, 81.8135, 'https://www.google.com/maps/search/?api=1&query=Masjid-e-Aamina%2C+GTB+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Ghausiya Mosque', 'Ghaus Nagar', '60 Feet Rd, Ghaus Nagar, J K Nagar, Kareli, Prayagraj', 25.4275, 81.8159, 'https://www.google.com/maps/search/?api=1&query=Ghausiya+Mosque%2C+60+Feet+Rd%2C+Ghaus+Nagar%2C+J+K+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Fatima', 'Karelabagh', 'Karelabagh, Azad Nagar, Kareli, Prayagraj', 25.4273, 81.8153, 'https://www.google.com/maps/search/?api=1&query=Masjid-e-Fatima%2C+Karelabagh%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Billal Masjid GangaGanj', 'GTB Nagar', 'Tikona Park, Noorullah Rd, GTB Nagar, Kareli, Prayagraj', 25.4139, 81.8045, 'https://www.google.com/maps/search/?api=1&query=Billal+Masjid+GangaGanj%2C+Tikona+Park%2C+Noorullah+Rd%2C+GTB+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Noori Masjid', 'Nihalpur', '14A/1 Nihalpur, Akbarpur, Kareli, Prayagraj', 25.4303, 81.8127, 'https://www.google.com/maps/search/?api=1&query=Noori+Masjid%2C+14A%2F1+Nihalpur%2C+Akbarpur%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Khaleel', 'Azad Nagar', 'Ahmad Rd, Azad Nagar, Kareli, Prayagraj', 25.4243, 81.8059, 'https://www.google.com/maps/search/?api=1&query=Masjid-e-Khaleel%2C+Ahmad+Rd%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-E-Taha', 'Kareli', 'Kareli, Prayagraj', 25.4217, 81.8047, 'https://www.google.com/maps/search/?api=1&query=Masjid-E-Taha%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-E-Habib', 'GTB Nagar', 'GTB Nagar, Kala Danda, Kareli, Prayagraj', 25.4177, 81.8107, 'https://www.google.com/maps/search/?api=1&query=Masjid-E-Habib%2C+GTB+Nagar%2C+Kala+Danda%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Iqra Masjid', 'Kareli', '60 Feet Road, Kareli, Prayagraj', 25.4233, 81.8025, 'https://www.google.com/maps/search/?api=1&query=Iqra+Masjid%2C+60+Feet+Road%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid of Green Market', 'Kareli', '60 Feet Road, Kareli, Prayagraj', 25.4129, 81.8107, 'https://www.google.com/maps/search/?api=1&query=Masjid+of+Green+Market%2C+60+Feet+Road%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Tariq Masjid', 'Kareli', '60 Feet Road, Kareli, Prayagraj', 25.4151, 81.8053, 'https://www.google.com/maps/search/?api=1&query=Tariq+Masjid%2C+60+Feet+Road%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid e Daulat (Green Masjid)', 'Kareli', 'Kareli, Prayagraj', 25.4119, 81.8139, 'https://www.google.com/maps/search/?api=1&query=Masjid+e+Daulat+%28Green+Masjid%29%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Al-Noor Masjid', 'Kareli', 'Kareli, Prayagraj', 25.4149, 81.8183, 'https://www.google.com/maps/search/?api=1&query=Al-Noor+Masjid%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Allah Muhammad Masjid', 'Khuldabad', 'Old GT Road, Khuldabad Chauraha, Near Kareli, Prayagraj', 25.4267, 81.8071, 'https://www.google.com/maps/search/?api=1&query=Allah+Muhammad+Masjid%2C+Old+GT+Road%2C+Khuldabad+Chauraha%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Nihalpur Masjid (Manha Khan)', 'Nihalpur', 'Nihalpur, Akbarpur, Kareli, Prayagraj', 25.4295, 81.8057, 'https://www.google.com/maps/search/?api=1&query=Nihalpur+Masjid+%28Manha+Khan%29%2C+Nihalpur%2C+Akbarpur%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Akbarpur Chauraha Masjid', 'Akbarpur', 'Akbarpur Chauraha, Kareli, Prayagraj', 25.4253, 81.8085, 'https://www.google.com/maps/search/?api=1&query=Akbarpur+Chauraha+Masjid%2C+Akbarpur+Chauraha%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Azad Nagar Mosque', 'Azad Nagar', 'Azad Nagar Road, Kareli, Prayagraj', 25.4281, 81.8075, 'https://www.google.com/maps/search/?api=1&query=Azad+Nagar+Mosque%2C+Azad+Nagar+Road%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Purani Masjid Akbarpur', 'Akbarpur', 'Akbarpur, Kala Danda, Kareli, Prayagraj', 25.4281, 81.8167, 'https://www.google.com/maps/search/?api=1&query=Purani+Masjid+Akbarpur%2C+Akbarpur%2C+Kala+Danda%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Karamat Ki Chauki', 'Azad Nagar', 'Karamat Ki Chowki, Azad Nagar, Kareli, Prayagraj', 25.4307, 81.8197, 'https://www.google.com/maps/search/?api=1&query=Masjid+Karamat+Ki+Chauki%2C+Karamat+Ki+Chowki%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Munna Masjid', 'JK Nagar', 'Kala Danda, JK Nagar, Kareli, Prayagraj', 25.4145, 81.8161, 'https://www.google.com/maps/search/?api=1&query=Munna+Masjid%2C+Kala+Danda%2C+JK+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Dara Shah Ajmal Masjid', 'Daira Shah Ajmal', 'Daira Shah Ajmal, Near Kareli, Prayagraj', 25.4277, 81.8087, 'https://www.google.com/maps/search/?api=1&query=Dara+Shah+Ajmal+Masjid%2C+Daira+Shah+Ajmal%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Buddha Tazia', 'Noorullah Road', 'Buddha Tazia, Noorullah Road, Near Kareli, Prayagraj', 25.4293, 81.8133, 'https://www.google.com/maps/search/?api=1&query=Masjid+Buddha+Tazia%2C+Buddha+Tazia%2C+Noorullah+Road%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Shia Jama Masjid', 'Zero Road', 'Mansarover Chauraha, Zero Road, Near Kareli, Prayagraj', 25.4117, 81.8139, 'https://www.google.com/maps/search/?api=1&query=Shia+Jama+Masjid%2C+Mansarover+Chauraha%2C+Zero+Road%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Hazrat Abu Bakar', 'Azad Nagar', 'Solah Market, Azad Nagar, Kareli, Prayagraj', 25.4281, 81.8121, 'https://www.google.com/maps/search/?api=1&query=Masjid+Hazrat+Abu+Bakar%2C+Solah+Market%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Takiya Masjid', 'Atala', 'Atala, Near Kareli, Prayagraj', 25.4209, 81.8015, 'https://www.google.com/maps/search/?api=1&query=Takiya+Masjid%2C+Atala%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Ahle Hadith', 'Roshan Bagh', '123/111 Roshan Bagh, Near Kareli, Prayagraj', 25.4265, 81.8093, 'https://www.google.com/maps/search/?api=1&query=Masjid+Ahle+Hadith%2C+123%2F111+Roshan+Bagh%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Qazi Ji', 'Roshan Bagh', 'Roshan Bagh, Near Kareli, Prayagraj', 25.4167, 81.8101, 'https://www.google.com/maps/search/?api=1&query=Masjid+Qazi+Ji%2C+Roshan+Bagh%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid E Abu Hurairah', 'JK Nagar', 'Kala Danda, JK Nagar, Kareli, Prayagraj', 25.4161, 81.8013, 'https://www.google.com/maps/search/?api=1&query=Masjid+E+Abu+Hurairah%2C+Kala+Danda%2C+JK+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Bibi Khadija S.A.', 'Azad Nagar', 'Imam-e-Raza Road, Azad Nagar, Kareli, Prayagraj', 25.4165, 81.8173, 'https://www.google.com/maps/search/?api=1&query=Masjid+Bibi+Khadija+S.A.%2C+Imam-e-Raza+Road%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Imam E Azam', 'Azad Nagar', 'Azad Nagar, Kareli, Prayagraj', 25.4153, 81.8013, 'https://www.google.com/maps/search/?api=1&query=Masjid+Imam+E+Azam%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid E Ajaz', 'Azad Nagar', 'Al Zehra Lane, Azad Nagar, Kareli, Prayagraj', 25.4167, 81.8099, 'https://www.google.com/maps/search/?api=1&query=Masjid+E+Ajaz%2C+Al+Zehra+Lane%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Meerapur Masjid', 'Meerapur', '186/344 A Meerapur, Near Kareli, Prayagraj', 25.4233, 81.8071, 'https://www.google.com/maps/search/?api=1&query=Meerapur+Masjid%2C+186%2F344+A+Meerapur%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Jama Masjid Thatheri Bazar', 'Miurabad', 'Thatheri Bazar, Miurabad, Near Kareli, Prayagraj', 25.4259, 81.8045, 'https://www.google.com/maps/search/?api=1&query=Jama+Masjid+Thatheri+Bazar%2C+Thatheri+Bazar%2C+Miurabad%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Chhoti Masjid Dariyabad', 'Dariyabad', 'Shaukat Ali Road, Katehra Dariyabad, Near Kareli, Prayagraj', 25.4155, 81.8077, 'https://www.google.com/maps/search/?api=1&query=Chhoti+Masjid+Dariyabad%2C+Shaukat+Ali+Road%2C+Katehra+Dariyabad%2C+Near+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Baitul Ma''arif', 'GTB Nagar', 'D91/C GTB Nagar, Block D, Kareli, Prayagraj', 25.4131, 81.8177, 'https://www.google.com/maps/search/?api=1&query=Baitul+Ma%27arif%2C+D91%2FC+GTB+Nagar%2C+Block+D%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-E-Nisar', 'Azad Nagar', 'Azad Nagar Road, Kareli, Prayagraj', 25.4313, 81.8055, 'https://www.google.com/maps/search/?api=1&query=Masjid-E-Nisar%2C+Azad+Nagar+Road%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid E Nabvi', 'Azad Nagar', 'Karamat Ki Chauki, Kareli, Prayagraj', 25.4281, 81.8033, 'https://www.google.com/maps/search/?api=1&query=Masjid+E+Nabvi%2C+Karamat+Ki+Chauki%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid E Hera', 'Azad Nagar', 'Azad Nagar Road, Kareli, Prayagraj', 25.4213, 81.8165, 'https://www.google.com/maps/search/?api=1&query=Masjid+E+Hera%2C+Azad+Nagar+Road%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Mohammadiya Mosque', 'Kala Danda', 'Kala Danda, Kareli, Prayagraj', 25.4183, 81.8139, 'https://www.google.com/maps/search/?api=1&query=Mohammadiya+Mosque%2C+Kala+Danda%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Darul Huda', 'Azad Nagar', 'Azad Nagar, Kareli, Prayagraj', 25.4271, 81.8089, 'https://www.google.com/maps/search/?api=1&query=Masjid-e-Darul+Huda%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid E Talimul Quran', 'JK Nagar', 'Kala Danda, JK Nagar, Kareli, Prayagraj', 25.4229, 81.8189, 'https://www.google.com/maps/search/?api=1&query=Masjid+E+Talimul+Quran%2C+Kala+Danda%2C+JK+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Hazrat Ali Masjid', 'Azad Nagar', 'VIP Nagar, Karamat Chowki, Azad Nagar, Kareli, Prayagraj', 25.4231, 81.8033, 'https://www.google.com/maps/search/?api=1&query=Hazrat+Ali+Masjid%2C+VIP+Nagar%2C+Karamat+Chowki%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Makhdum Shah Kabeer Masjid', 'Azad Nagar', 'Kala Danda, Azad Nagar, Kareli, Prayagraj', 25.4145, 81.8025, 'https://www.google.com/maps/search/?api=1&query=Makhdum+Shah+Kabeer+Masjid%2C+Kala+Danda%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Umar (RA)', 'GTB Nagar', 'E-57/1, GTB Nagar, Kareli, Prayagraj', 25.4217, 81.8061, 'https://www.google.com/maps/search/?api=1&query=Masjid+Umar+%28RA%29%2C+E-57%2F1%2C+GTB+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Al-Tahera Masjid', 'Ghaus Nagar', 'Ghaus Nagar, Kareli, Prayagraj', 25.4189, 81.8063, 'https://www.google.com/maps/search/?api=1&query=Al-Tahera+Masjid%2C+Ghaus+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Siraj Ul Madina Masjid', 'Noorullah Road', 'Near Cyber Planet, Noorullah Road, Kareli, Prayagraj', 25.4131, 81.8161, 'https://www.google.com/maps/search/?api=1&query=Siraj+Ul+Madina+Masjid%2C+Near+Cyber+Planet%2C+Noorullah+Road%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid-e-Bilal', 'Azad Nagar', 'Azad Nagar, Kareli, Prayagraj', 25.4213, 81.8121, 'https://www.google.com/maps/search/?api=1&query=Masjid-e-Bilal%2C+Azad+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Ghosia Mehboob-e-Subhani', 'Ghaus Nagar', 'Ghaus Nagar, Kareli, Prayagraj', 25.4225, 81.8095, 'https://www.google.com/maps/search/?api=1&query=Masjid+Ghosia+Mehboob-e-Subhani%2C+Ghaus+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Masjid Aqsa', 'JK Nagar', 'JK Nagar, Kareli, Prayagraj', 25.4233, 81.8133, 'https://www.google.com/maps/search/?api=1&query=Masjid+Aqsa%2C+JK+Nagar%2C+Kareli%2C+Prayagraj', true)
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

WITH new_mosque AS (
  INSERT INTO public.mosques (name, area, address, latitude, longitude, google_maps_link, is_approved)
  VALUES ('Madina Masjid', 'GTB Nagar', 'GTB Nagar, Kareli, Prayagraj', 25.4303, 81.8155, 'https://www.google.com/maps/search/?api=1&query=Madina+Masjid%2C+GTB+Nagar%2C+Kareli%2C+Prayagraj', true)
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

