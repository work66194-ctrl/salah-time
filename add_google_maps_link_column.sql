-- SQL Migration to add google_maps_link column to mosques table
ALTER TABLE public.mosques ADD COLUMN IF NOT EXISTS google_maps_link text;
