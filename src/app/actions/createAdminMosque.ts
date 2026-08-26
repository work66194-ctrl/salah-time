'use server';

import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const getServiceClient = () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
};

export interface CreateAdminMosqueInput {
    name: string;
    area: string;
    city?: string;
    country?: string;
    address: string;
    latitude?: string;
    longitude?: string;
    google_maps_link?: string;
    prayers?: Record<string, string>;
    facilities?: Record<string, boolean>;
}

export async function createAdminMosque(data: CreateAdminMosqueInput) {
    try {
        if (!data.name?.trim() || !data.address?.trim()) {
            return { error: 'Mosque name and address are required.' };
        }

        const supabase = getServiceClient();
        const mosqueId = crypto.randomUUID();

        const insertPayload: any = {
            id: mosqueId,
            name: data.name.trim(),
            area: data.area?.trim() || data.city?.trim() || 'General Area',
            city: data.city?.trim() || 'Prayagraj',
            country: data.country?.trim() || 'India',
            address: data.address.trim(),
            latitude: data.latitude ? parseFloat(data.latitude) : null,
            longitude: data.longitude ? parseFloat(data.longitude) : null,
            google_maps_link: data.google_maps_link?.trim() || null,
            is_approved: true,
            created_at: new Date().toISOString()
        };

        // 1. Insert Mosque
        let { error: mError } = await supabase
            .from('mosques')
            .insert(insertPayload);

        // Fallback if google_maps_link / city / country columns are not in DB schema yet
        if (mError && (mError.message.includes('google_maps_link') || mError.message.includes('city') || mError.message.includes('country'))) {
            delete insertPayload.google_maps_link;
            delete insertPayload.city;
            delete insertPayload.country;
            const retry = await supabase.from('mosques').insert(insertPayload);
            mError = retry.error;
        }

        if (mError) {
            return { error: `Failed to create mosque: ${mError.message}` };
        }

        // 2. Insert Prayers
        const prayerPayload = {
            mosque_id: mosqueId,
            fajr_adhan: data.prayers?.fajr_adhan || null,
            fajr_iqamah: data.prayers?.fajr_iqamah || null,
            dhuhr_adhan: data.prayers?.dhuhr_adhan || null,
            dhuhr_iqamah: data.prayers?.dhuhr_iqamah || null,
            asr_adhan: data.prayers?.asr_adhan || null,
            asr_iqamah: data.prayers?.asr_iqamah || null,
            maghrib_adhan: data.prayers?.maghrib_adhan || null,
            maghrib_iqamah: data.prayers?.maghrib_iqamah || null,
            isha_adhan: data.prayers?.isha_adhan || null,
            isha_iqamah: data.prayers?.isha_iqamah || null,
            jumuah_khutbah: data.prayers?.jumuah_khutbah || null,
            jumuah_iqamah: data.prayers?.jumuah_iqamah || null,
            updated_at: new Date().toISOString()
        };

        const { error: pError } = await supabase.from('prayers').insert(prayerPayload);
        if (pError) {
            console.error('Error inserting prayers:', pError);
        }

        // 3. Insert Facilities
        const facilityPayload = {
            mosque_id: mosqueId,
            has_wudu_area: !!data.facilities?.has_wudu_area,
            has_womens_area: !!data.facilities?.has_womens_area,
            has_wheelchair_access: !!data.facilities?.has_wheelchair_access,
            has_ac: !!data.facilities?.has_ac,
            has_parking: !!data.facilities?.has_parking,
            has_library: !!data.facilities?.has_library
        };

        const { error: fError } = await supabase.from('facilities').insert(facilityPayload);
        if (fError) {
            console.error('Error inserting facilities:', fError);
        }

        return { success: true, mosqueId };
    } catch (err: any) {
        console.error('createAdminMosque exception:', err);
        return { error: err?.message || 'Failed to create mosque' };
    }
}
