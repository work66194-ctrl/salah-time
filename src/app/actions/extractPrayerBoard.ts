'use server';

import { createClient } from '@supabase/supabase-js';

const getServiceClient = () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
};

export interface ExtractedClockData {
    mosque_name?: string | null;
    area?: string | null;
    city?: string | null;
    country?: string | null;
    fajr_adhan?: string | null;
    fajr_iqamah?: string | null;
    dhuhr_adhan?: string | null;
    dhuhr_iqamah?: string | null;
    asr_adhan?: string | null;
    asr_iqamah?: string | null;
    maghrib_adhan?: string | null;
    maghrib_iqamah?: string | null;
    isha_adhan?: string | null;
    isha_iqamah?: string | null;
    jumuah_khutbah?: string | null;
    jumuah_iqamah?: string | null;
}

export interface ExtractPrayerBoardResponse {
    success: boolean;
    error?: string;
    extracted?: ExtractedClockData;
    matchedMosque?: {
        id: string;
        name: string;
        area?: string;
        address?: string;
    } | null;
    availableMosques?: Array<{ id: string; name: string; area?: string }>;
}

export async function extractPrayerBoardFromImage(base64Image: string, mimeType: string = 'image/jpeg'): Promise<ExtractPrayerBoardResponse> {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return {
                success: false,
                error: 'GEMINI_API_KEY is not configured in server environment.'
            };
        }

        // Clean base64 string if it contains data URI prefix
        const cleanBase64 = base64Image.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');

        const prompt = `You are an expert AI vision system specialized in Islamic Masjid (Mosque) digital LED prayer clock boards and timetables.
Analyze this image of a mosque clock display board.

Extract the mosque title/name, locality, city, country, and prayer times.
Ensure all times are converted to 24-hour HH:mm format (e.g. 5:05 AM -> 05:05, 1:30 PM -> 13:30, 5:15 PM -> 17:15, 6:35 PM -> 18:35, 8:45 PM -> 20:45).
If the board displays separate Adhan (Azan) and Jamat (Iqamah / Congregation) columns, extract both.
If only Jamat is visible, fill the iqamah fields and estimate/derive adhan.

Return ONLY a JSON object matching this schema:
{
  "mosque_name": "Full name of the mosque if visible on the frame/board or null",
  "area": "Locality or area if visible or null",
  "city": "City name if visible or null",
  "country": "Country name if visible or null",
  "fajr_adhan": "HH:mm or null",
  "fajr_iqamah": "HH:mm or null",
  "dhuhr_adhan": "HH:mm or null",
  "dhuhr_iqamah": "HH:mm or null",
  "asr_adhan": "HH:mm or null",
  "asr_iqamah": "HH:mm or null",
  "maghrib_adhan": "HH:mm or null",
  "maghrib_iqamah": "HH:mm or null",
  "isha_adhan": "HH:mm or null",
  "isha_iqamah": "HH:mm or null",
  "jumuah_khutbah": "HH:mm or null",
  "jumuah_iqamah": "HH:mm or null"
}`;

        // Call Gemini Vision API (Priority to ultra-fast flash-lite)
        const modelNames = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-3.6-flash'];
        let extractedData: ExtractedClockData | null = null;
        let lastErrorMsg = '';

        for (const model of modelNames) {
            try {
                const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s safety timeout

                const res = await fetch(url, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{
                            parts: [
                                { text: prompt },
                                { inline_data: { mime_type: mimeType, data: cleanBase64 } }
                            ]
                        }],
                        generationConfig: {
                            response_mime_type: 'application/json'
                        }
                    })
                });

                clearTimeout(timeoutId);

                if (!res.ok) {
                    const errBody = await res.text();
                    lastErrorMsg = `Gemini API error (${res.status}): ${errBody}`;
                    continue;
                }

                const json = await res.json();
                const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
                if (rawText) {
                    extractedData = JSON.parse(rawText);
                    break;
                }
            } catch (err: any) {
                lastErrorMsg = err?.message || 'Error calling Gemini API';
            }
        }

        if (!extractedData) {
            return {
                success: false,
                error: lastErrorMsg || 'Could not analyze clock board image. Please ensure the photo is clear.'
            };
        }

        // Fetch all approved mosques from Supabase for matching and dropdown list
        const supabase = getServiceClient();
        const { data: mosquesData } = await supabase
            .from('mosques')
            .select('id, name, area, address, latitude, longitude')
            .eq('is_approved', true)
            .order('name');

        const availableMosques = (mosquesData || []).map(m => ({
            id: m.id,
            name: m.name,
            area: m.area
        }));

        // Fuzzy match detected mosque name against database
        let matchedMosque: any = null;
        if (extractedData.mosque_name && mosquesData && mosquesData.length > 0) {
            const detectedLower = extractedData.mosque_name.toLowerCase().trim();
            const areaLower = (extractedData.area || '').toLowerCase().trim();

            // 1. Exact match
            matchedMosque = mosquesData.find(m => m.name.toLowerCase().trim() === detectedLower);

            // 2. Keyword match (e.g. "Bilal", "Wasiabad", "Kareli", "Jama Masjid")
            if (!matchedMosque) {
                const detectedWords = detectedLower.split(/\s+/).filter(w => w.length > 3);
                let bestScore = 0;

                for (const m of mosquesData) {
                    const mNameLower = m.name.toLowerCase();
                    const mAreaLower = (m.area || '').toLowerCase();
                    let score = 0;

                    for (const word of detectedWords) {
                        if (mNameLower.includes(word)) score += 3;
                        if (mAreaLower.includes(word)) score += 2;
                    }
                    if (areaLower && mAreaLower && (mAreaLower.includes(areaLower) || areaLower.includes(mAreaLower))) {
                        score += 3;
                    }

                    if (score > bestScore && score >= 3) {
                        bestScore = score;
                        matchedMosque = m;
                    }
                }
            }
        }

        return {
            success: true,
            extracted: extractedData,
            matchedMosque: matchedMosque ? {
                id: matchedMosque.id,
                name: matchedMosque.name,
                area: matchedMosque.area,
                address: matchedMosque.address
            } : null,
            availableMosques
        };

    } catch (err: any) {
        console.error('extractPrayerBoardFromImage exception:', err);
        return {
            success: false,
            error: err?.message || 'An unexpected error occurred while analyzing the image.'
        };
    }
}
