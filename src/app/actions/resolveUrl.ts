'use server';

import { extractCoordinatesFromText, extractDetailsFromMapUrl, isGenericText, reverseGeocodeCoords } from '@/lib/mapUtils';

// User-Agents to try for better compatibility with Google's servers
const USER_AGENTS = [
    // Desktop Chrome — gets smaller HTML (200KB) with %212d%213d coords embedded in hrefs
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    // Android Chrome — gets large HTML (800KB) with [number,lng,lat] coords in JS data
    'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.6367.82 Mobile Safari/537.36',
];

/**
 * Validates that a lat/lng pair is geographically plausible.
 * Returns true only if lat is in [-90,90] and lng is in [-180,180] and neither is zero.
 */
function isValidCoordPair(lat: number, lng: number): boolean {
    if (isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) {
        return false;
    }
    // Filter out Google Maps default generic city-center viewport coordinates (Allahabad center)
    if (Math.abs(lat - 25.4476288) < 0.0001 && Math.abs(lng - 81.8348032) < 0.0001) {
        return false;
    }
    return true;
}

/**
 * Extracts coordinates from Google Maps HTML body.
 * Handles both desktop (compact) and mobile (large JS bundle) HTML responses.
 */
function extractCoordsFromHtml(html: string): { lat: string; lng: string } | null {
    if (!html) return null;

    // Pattern 0 (HIGHEST PRIORITY — Desktop): URL-encoded %212d{lng}%213d{lat} in raw HTML
    // This is what Google embeds in desktop HTML for mobile share links (maps.app.goo.gl).
    // %21 = !, so %212d = !2d (longitude), %213d = !3d (latitude).
    const urlEncMatch = html.match(/%212d(-?\d+\.\d+)[^%]*%213d(-?\d+\.\d+)/);
    if (urlEncMatch) {
        const lng = parseFloat(urlEncMatch[1]);
        const lat = parseFloat(urlEncMatch[2]);
        if (isValidCoordPair(lat, lng)) {
            return { lat: lat.toString(), lng: lng.toString() };
        }
    }

    // Pattern 1 (HIGHEST PRIORITY — Desktop): href attributes with !2d!3d after URL decode
    // e.g. href="/maps/preview/place?...pb=...%212d81.8348%213d25.4509..."
    const hrefMatches = html.matchAll(/href=["']([^"']*\/maps\/(?:preview\/)?place[^"']+)["']/gi);
    for (const hrefMatch of hrefMatches) {
        try {
            const decoded = decodeURIComponent(hrefMatch[1].replace(/&amp;/g, '&'));
            const m = decoded.match(/!2d(-?\d+\.\d+)[^!]*!3d(-?\d+\.\d+)/);
            if (m) {
                const lng = parseFloat(m[1]);
                const lat = parseFloat(m[2]);
                if (isValidCoordPair(lat, lng)) {
                    return { lat: lat.toString(), lng: lng.toString() };
                }
            }
        } catch { /* ignore decode errors */ }
    }

    // Pattern 2 (Mobile): Google's JS data bundle embeds coords as [someNumber, lng, lat]
    // e.g. [461148.1242418939, 81.83480320000001, 25.4476288]
    // The first element is always a large integer/float (a tile ID or similar),
    // followed by longitude, then latitude — opposite of the usual [lat, lng] order.
    const mobileArrayMatch = html.match(/\[\s*\d{4,}(?:\.\d+)?\s*,\s*(-?\d{2,3}\.\d{4,})\s*,\s*(-?\d{1,2}\.\d{4,})\s*\]/);
    if (mobileArrayMatch) {
        // In this pattern: first captured group = longitude, second = latitude
        const lng = parseFloat(mobileArrayMatch[1]);
        const lat = parseFloat(mobileArrayMatch[2]);
        if (isValidCoordPair(lat, lng)) {
            return { lat: lat.toString(), lng: lng.toString() };
        }
    }

    // Pattern 3: Google's APP_INITIALIZATION_STATE embedded JSON: [null,null,lat,lng]
    const appStateMatch = html.match(/\[\s*null\s*,\s*null\s*,\s*(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{2,3}\.\d{4,})\s*\]/);
    if (appStateMatch) {
        const lat = parseFloat(appStateMatch[1]);
        const lng = parseFloat(appStateMatch[2]);
        if (isValidCoordPair(lat, lng)) {
            return { lat: lat.toString(), lng: lng.toString() };
        }
    }

    // Pattern 4: JSON-LD geo coordinates: "latitude":25.44,"longitude":81.83
    const jsonLdLat = html.match(/"latitude"\s*:\s*(-?\d+\.?\d*)/i);
    const jsonLdLng = html.match(/"longitude"\s*:\s*(-?\d+\.?\d*)/i);
    if (jsonLdLat && jsonLdLng) {
        const lat = parseFloat(jsonLdLat[1]);
        const lng = parseFloat(jsonLdLng[1]);
        if (isValidCoordPair(lat, lng)) {
            return { lat: lat.toString(), lng: lng.toString() };
        }
    }

    // Pattern 5: canonical URL or any google.com/maps href containing !2d!3d or @lat,lng
    const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ||
        html.match(/href=["']([^"']*google\.com\/maps[^"']+)["']/i);
    if (canonicalMatch?.[1]) {
        try {
            const hrefDecoded = decodeURIComponent(canonicalMatch[1].replace(/&amp;/g, '&'));
            const hrefPbMatch = hrefDecoded.match(/!2d(-?\d+\.\d+)[^!]*!3d(-?\d+\.\d+)/);
            if (hrefPbMatch) {
                const lng = parseFloat(hrefPbMatch[1]);
                const lat = parseFloat(hrefPbMatch[2]);
                if (isValidCoordPair(lat, lng)) {
                    return { lat: lat.toString(), lng: lng.toString() };
                }
            }
        } catch { /* ignore */ }
        const coords = extractCoordinatesFromText(canonicalMatch[1]);
        if (coords) return { lat: coords.lat, lng: coords.lng };
    }

    // Pattern 6 (Fallback): Inline JS coordinate arrays [lat,lng] with 5+ decimal places
    // Only match values where first number is clearly a latitude (|val| <= 90)
    const jsArrayMatch = html.match(/\[(-?\d{1,2}\.\d{5,}),(-?\d{2,3}\.\d{5,})\]/);
    if (jsArrayMatch) {
        const lat = parseFloat(jsArrayMatch[1]);
        const lng = parseFloat(jsArrayMatch[2]);
        if (isValidCoordPair(lat, lng)) {
            return { lat: lat.toString(), lng: lng.toString() };
        }
    }

    return null;
}

/**
 * Attempts to fetch a URL and returns the resolved URL + HTML.
 * Strategy:
 *  1. HEAD request to cheaply get the final redirect URL
 *  2. GET with Desktop UA (produces compact ~200KB HTML with clear coord patterns)
 *  3. GET with Mobile UA (produces large ~800KB HTML with different coord format)
 * Returns all results so the caller can pick the best one.
 */
async function fetchWithFallback(targetUrl: string): Promise<{ finalUrl: string; html: string }> {
    // Step 1: HEAD request to resolve redirect cheaply
    let resolvedUrl = targetUrl;
    try {
        const headRes = await fetch(targetUrl, {
            method: 'HEAD',
            redirect: 'follow',
            headers: { 'User-Agent': USER_AGENTS[0] },
            signal: AbortSignal.timeout(6000),
        });
        if (headRes.url && headRes.url !== targetUrl) {
            resolvedUrl = headRes.url;
        }
    } catch {
        // HEAD failed — proceed with original URL
    }

    // Step 2: GET with Desktop UA first — produces smaller HTML with reliable coord patterns
    for (const ua of USER_AGENTS) {
        try {
            const response = await fetch(resolvedUrl, {
                method: 'GET',
                redirect: 'follow',
                headers: { 'User-Agent': ua },
                signal: AbortSignal.timeout(10000),
            });
            const finalUrl = response.url;
            const html = await response.text();

            // Check if this response actually contains extractable coords
            const coords = extractCoordsFromHtml(html);
            if (coords) {
                // Great — this response has usable coordinates, return it
                return { finalUrl, html };
            }

            // Even without coords from HTML, if it's a valid Maps URL with coords in the URL itself, return it
            if (finalUrl.includes('google.com/maps') || finalUrl.includes('apple.com/maps')) {
                const urlCoords = extractCoordinatesFromText(finalUrl);
                if (urlCoords) return { finalUrl, html };
            }
        } catch {
            // Try next UA
        }
    }

    // Step 3: Fallback — return whatever the last successful fetch gave us
    for (const ua of USER_AGENTS) {
        try {
            const response = await fetch(resolvedUrl, {
                method: 'GET',
                redirect: 'follow',
                headers: { 'User-Agent': ua },
                signal: AbortSignal.timeout(12000),
            });
            return { finalUrl: response.url, html: await response.text() };
        } catch {
            // Try next
        }
    }

    return { finalUrl: targetUrl, html: '' };
}


export async function resolveShortUrl(inputUrl: string) {
    try {
        if (!inputUrl || typeof inputUrl !== 'string') {
            return { success: false, error: 'No URL provided' };
        }

        // Clean input string to extract the URL portion
        const urlMatch = inputUrl.match(/https?:\/\/[^\s]+/i);
        const targetUrl = urlMatch ? urlMatch[0] : inputUrl.trim();

        // 1. Initial details extraction from input URL (catches direct google.com/maps links with @lat,lng or !3d!4d)
        let details = extractDetailsFromMapUrl(targetUrl);

        // 2. Fetch URL following redirects — tries Desktop UA first (better coord extraction), Mobile UA as fallback
        const { finalUrl, html } = await fetchWithFallback(targetUrl);

        // 3. Extract full details from final resolved URL and HTML response body
        const resolvedDetails = extractDetailsFromMapUrl(finalUrl, html);

        // 4. Extract coords directly from HTML body (works for both desktop and mobile HTML)
        const htmlBodyCoords = extractCoordsFromHtml(html);

        // Merge details — priority: resolved URL coords > HTML body coords > original input coords
        let finalLat = resolvedDetails.lat || htmlBodyCoords?.lat || details.lat || null;
        let finalLng = resolvedDetails.lng || htmlBodyCoords?.lng || details.lng || null;
        let finalName = (resolvedDetails.name && !isGenericText(resolvedDetails.name)) ? resolvedDetails.name : (details.name && !isGenericText(details.name) ? details.name : null);
        let finalAddress = (resolvedDetails.address && !isGenericText(resolvedDetails.address)) ? resolvedDetails.address : (details.address && !isGenericText(details.address) ? details.address : null);
        let finalArea = (resolvedDetails.area && !isGenericText(resolvedDetails.area)) ? resolvedDetails.area : (details.area && !isGenericText(details.area) ? details.area : null);

        // 5. Reverse-geocode to fill in address and area ONLY as fallbacks
        // We do NOT override URL-parsed values — the place name in the URL is more accurate
        // than Nominatim street data for local mosque addresses.
        if (finalLat && finalLng && (!finalArea || !finalAddress)) {
            const geoResult = await reverseGeocodeCoords(finalLat, finalLng);
            if (geoResult.area && !finalArea) finalArea = geoResult.area;
            if (geoResult.address && !finalAddress) finalAddress = geoResult.address;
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
        console.error('Failed to resolve URL:', error);
        return { success: false, error: 'Failed to resolve URL' };
    }
}
