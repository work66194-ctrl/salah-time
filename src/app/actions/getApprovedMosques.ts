'use server';

import { createClient } from '@supabase/supabase-js';
import { ensureMosquePrayerTimes } from '@/lib/utils';

const getServiceClient = () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
};

export async function getApprovedMosques() {
    try {
        const supabase = getServiceClient();

        // 1. Fetch approved mosques
        const { data: mosquesData, error: mosquesError } = await supabase
            .from('mosques')
            .select('*')
            .eq('is_approved', true)
            .order('name');

        if (mosquesError) {
            console.error("Error fetching mosques:", mosquesError);
            return { error: mosquesError.message, data: [] };
        }

        if (!mosquesData || mosquesData.length === 0) {
            return { data: [] };
        }

        // 2. Fetch all prayers and facilities for these mosques
        const mosqueIds = mosquesData.map(m => m.id);

        const { data: prayersData } = await supabase
            .from('prayers')
            .select('*')
            .in('mosque_id', mosqueIds);

        const { data: facilitiesData } = await supabase
            .from('facilities')
            .select('*')
            .in('mosque_id', mosqueIds);

        // Map prayers and facilities to each mosque, ensuring Maghrib is calculated dynamically
        const fullMosques = mosquesData.map(mosque => {
            const rawPrayers = prayersData?.find(item => item.mosque_id === mosque.id) || {};
            const dynamicPrayers = ensureMosquePrayerTimes(rawPrayers, {
                latitude: mosque.latitude,
                longitude: mosque.longitude,
            });
            const f = facilitiesData?.find(item => item.mosque_id === mosque.id) || {};

            return {
                ...mosque,
                prayers: dynamicPrayers,
                facilities: f
            };
        });

        return { data: fullMosques };
    } catch (err: any) {
        console.error("getApprovedMosques Exception:", err);
        return { error: err.message || 'Failed to fetch approved mosques.', data: [] };
    }
}
