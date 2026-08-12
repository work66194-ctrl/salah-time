'use server';

import { createClient } from '@supabase/supabase-js';

const getServiceClient = () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
};

export async function updateMosqueDetails(
    mosqueId: string,
    locationData: { name: string; area: string; address: string; latitude: string; longitude: string; google_maps_link?: string },
    prayers: Record<string, string>,
    facilities: Record<string, boolean>
) {
    try {
        const supabase = getServiceClient();

        const updatePayload: any = {
            name: locationData.name,
            area: locationData.area,
            address: locationData.address,
            latitude: locationData.latitude ? parseFloat(locationData.latitude) : null,
            longitude: locationData.longitude ? parseFloat(locationData.longitude) : null,
            google_maps_link: locationData.google_maps_link || null
        };

        // 1. Update Mosque location info
        let { error: mError } = await supabase
            .from('mosques')
            .update(updatePayload)
            .eq('id', mosqueId);

        // Fallback: If DB schema doesn't have google_maps_link column yet, retry update without it
        if (mError && mError.message.includes('google_maps_link')) {
            delete updatePayload.google_maps_link;
            const retry = await supabase
                .from('mosques')
                .update(updatePayload)
                .eq('id', mosqueId);
            mError = retry.error;
        }

        if (mError) return { error: `Mosque update failed: ${mError.message}` };

        // 2. Update Prayer Timings
        const { error: pError } = await supabase
            .from('prayers')
            .update(prayers)
            .eq('mosque_id', mosqueId);

        if (pError) return { error: `Prayer update failed: ${pError.message}` };

        // 3. Update Facilities
        const { error: fError } = await supabase
            .from('facilities')
            .update(facilities)
            .eq('mosque_id', mosqueId);

        if (fError) return { error: `Facilities update failed: ${fError.message}` };

        return { success: true };
    } catch (err: any) {
        console.error("Update Mosque Action Error:", err);
        return { error: err.message || 'Failed to update mosque details.' };
    }
}
