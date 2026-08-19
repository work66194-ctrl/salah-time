'use server';

import { createClient } from '@supabase/supabase-js';

const getServiceClient = () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
};

export async function getPendingMosques() {
    try {
        const supabase = getServiceClient();
        const { data: mosquesData, error: mosquesError } = await supabase
            .from('mosques')
            .select('*')
            .eq('is_approved', false)
            .order('created_at', { ascending: false });

        if (mosquesError) {
            console.error("getPendingMosques error:", mosquesError);
            return { error: mosquesError.message, data: [] };
        }

        if (!mosquesData || mosquesData.length === 0) {
            return { data: [] };
        }

        const mosqueIds = mosquesData.map(m => m.id);
        const { data: facilitiesData } = await supabase
            .from('facilities')
            .select('*')
            .in('mosque_id', mosqueIds);

        const fullMosques = mosquesData.map(m => {
            const f = facilitiesData?.filter(fac => fac.mosque_id === m.id) || [];
            return {
                ...m,
                facilities: f
            };
        });

        return { data: fullMosques };
    } catch (err: any) {
        console.error("getPendingMosques exception:", err);
        return { error: err.message || 'Failed to fetch pending mosques', data: [] };
    }
}

export async function approveMosque(mosqueId: string) {
    const supabase = getServiceClient();
    const { error } = await supabase
        .from('mosques')
        .update({ is_approved: true })
        .eq('id', mosqueId);
    if (error) return { error: error.message };
    return { success: true };
}

export async function rejectMosque(mosqueId: string) {
    const supabase = getServiceClient();
    const { error } = await supabase
        .from('mosques')
        .delete()
        .eq('id', mosqueId);
    if (error) return { error: error.message };
    return { success: true };
}

export async function approveAllPendingMosques() {
    try {
        const supabase = getServiceClient();
        const { error } = await supabase
            .from('mosques')
            .update({ is_approved: true })
            .eq('is_approved', false);

        if (error) return { error: error.message };
        return { success: true };
    } catch (err: any) {
        return { error: err?.message || 'Failed to approve all mosques' };
    }
}

