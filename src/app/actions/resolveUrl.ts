'use server';

import { extractCoordinatesFromText, extractDetailsFromMapUrl, isGenericText, reverseGeocodeCoords } from '@/lib/mapUtils';


export async function resolveShortUrl(inputUrl: string) {
    try {
        if (!inputUrl || typeof inputUrl !== 'string') {
            return { success: false, error: 'No URL provided' };
        }

        // Clean input string to extract the URL portion
        const urlMatch = inputUrl.match(/https?:\/\/[^\s]+/i);
        const targetUrl = urlMatch ? urlMatch[0] : inputUrl.trim();

        // 1. Initial details extraction from input URL
        let details = extractDetailsFromMapUrl(targetUrl);

        // Fetch URL following redirects with a browser User-Agent
        let finalUrl = targetUrl;
        let html = '';
        try {
            const response = await fetch(targetUrl, {
                method: 'GET',
                redirect: 'follow',
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
            });
            finalUrl = response.url;
            html = await response.text();
        } catch {
            // Fetch fallback
        }

        // 2. Extract full details from final resolved URL and HTML response body
        const resolvedDetails = extractDetailsFromMapUrl(finalUrl, html);

        // Merge details with priority to non-generic resolved details
        let finalLat = resolvedDetails.lat || details.lat || null;
        let finalLng = resolvedDetails.lng || details.lng || null;
        let finalName = (resolvedDetails.name && !isGenericText(resolvedDetails.name)) ? resolvedDetails.name : (details.name && !isGenericText(details.name) ? details.name : null);
        let finalAddress = (resolvedDetails.address && !isGenericText(resolvedDetails.address)) ? resolvedDetails.address : (details.address && !isGenericText(details.address) ? details.address : null);
        let finalArea = (resolvedDetails.area && !isGenericText(resolvedDetails.area)) ? resolvedDetails.area : (details.area && !isGenericText(details.area) ? details.area : null);

        // 3. Always reverse-geocode when lat & lng are available to ensure a real address
        // This overrides any generic HTML-extracted address (e.g. "Find local businesses... Google Maps")
        if (finalLat && finalLng) {
            const geoResult = await reverseGeocodeCoords(finalLat, finalLng);
            // Prefer reverse-geocoded area (it's always accurate from coordinates)
            if (geoResult.area) {
                finalArea = geoResult.area;
            }
            // Always override address with reverse-geocoded result if it is available
            if (geoResult.address) {
                finalAddress = geoResult.address;
            }
        }

        return {
            success: true,
            url: finalUrl,
            lat: finalLat,
            lng: finalLng,
            name: finalName,
            address: finalAddress,
            area: finalArea
        };
    } catch (error: any) {
        console.error("Failed to resolve URL:", error);
        return { success: false, error: 'Failed to resolve URL' };
    }
}


