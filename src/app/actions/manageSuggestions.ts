'use server';

import { createClient } from '@supabase/supabase-js';

const getServiceClient = () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
};

export async function getPendingSuggestions() {
    try {
        const supabase = getServiceClient();

        const { data: sugData, error: sugError } = await supabase
            .from('time_suggestions')
            .select('*')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (sugError) {
            console.error("getPendingSuggestions error:", sugError);
            return { error: sugError.message, data: [] };
        }

        if (!sugData || sugData.length === 0) return { data: [] };

        const mosqueIds = Array.from(new Set(sugData.map(s => s.mosque_id)));
        const { data: mosquesData } = await supabase
            .from('mosques')
            .select('id, name, area')
            .in('id', mosqueIds);

        const fullSuggestions = sugData.map(s => {
            const m = mosquesData?.find(mosque => mosque.id === s.mosque_id) || { name: 'Unknown Mosque', area: '' };
            return {
                ...s,
                mosques: m
            };
        });

        return { data: fullSuggestions };
    } catch (err: any) {
        console.error("getPendingSuggestions exception:", err);
        return { error: err.message || 'Failed to fetch suggestions', data: [] };
    }
}

export async function approveSuggestion(suggestionId: string, mosqueId: string, prayerField: string, newTime: string) {
    const supabase = getServiceClient();

    // 1. Update the actual prayers table
    const { error: updateError } = await supabase
        .from('prayers')
        .update({ [prayerField]: newTime })
        .eq('mosque_id', mosqueId);

    if (updateError) return { error: updateError.message };

    // 2. Mark the suggestion as approved
    const { error: statusError } = await supabase
        .from('time_suggestions')
        .update({ status: 'approved' })
        .eq('id', suggestionId);

    if (statusError) return { error: statusError.message };

    return { success: true };
}

export async function rejectSuggestion(suggestionId: string) {
    const supabase = getServiceClient();

    const { error } = await supabase
        .from('time_suggestions')
        .update({ status: 'rejected' })
        .eq('id', suggestionId);

    if (error) return { error: error.message };
    return { success: true };
}

export async function approveAllPendingSuggestions() {
    try {
        const supabase = getServiceClient();
        const { data: pending, error: fetchErr } = await supabase
            .from('time_suggestions')
            .select('*')
            .eq('status', 'pending');

        if (fetchErr) return { error: fetchErr.message };
        if (!pending || pending.length === 0) return { success: true, count: 0 };

        for (const s of pending) {
            if (s.mosque_id && s.prayer_field && s.suggested_time) {
                await supabase
                    .from('prayers')
                    .update({ [s.prayer_field]: s.suggested_time })
                    .eq('mosque_id', s.mosque_id);
            }
        }

        const ids = pending.map(s => s.id);
        const { error: updateErr } = await supabase
            .from('time_suggestions')
            .update({ status: 'approved' })
            .in('id', ids);

        if (updateErr) return { error: updateErr.message };
        return { success: true, count: pending.length };
    } catch (err: any) {
        return { error: err?.message || 'Failed to approve all suggestions' };
    }
}
