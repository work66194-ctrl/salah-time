/**
 * Comprehensive Google Maps coordinate extraction library
 * Extracts accurate latitude and longitude from all Google Maps desktop & mobile URLs without paid APIs.
 */

export interface CoordinateExtractionResult {
    success: boolean;
    latitude?: number;
    longitude?: number;
    name?: string;
    area?: string;
    city?: string;
    country?: string;
    address?: string;
    resolvedUrl?: string;
    error?: string;
}

// User-Agents to handle different Google server responses
const USER_AGENTS = [
    // Desktop Chrome (produces %212d%213d coords in HTML hrefs)
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    // Mobile Chrome (Android)
    'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.6367.82 Mobile Safari/537.36',
];

const ALLOWED_MAP_DOMAINS = [
    'maps.app.goo.gl',
    'goo.gl',
    'google.com',
    'www.google.com',
    'maps.google.com',
    'maps.google.co.in',
    'google.co.in',
    'maps.apple.com',
    'openstreetmap.org',
    'www.openstreetmap.org'
];

/**
 * Validates that a string is a valid latitude and longitude
 */
export function isValidCoordinate(lat: number, lng: number): boolean {
    return (
        !isNaN(lat) &&
        !isNaN(lng) &&
        typeof lat === 'number' &&
        typeof lng === 'number' &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180 &&
        !(lat === 0 && lng === 0)
    );
}

/**
 * Rounds coordinate to 6 decimal places for cleanliness and optimal GPS accuracy (~10cm)
 */
export function formatCoordinate(val: number): number {
    return parseFloat(val.toFixed(6));
}

/**
 * Strips zero-width characters, extra mobile share text, and isolates the target URL or raw coordinates.
 */
export function cleanRawMapInput(input: string): string {
    if (!input || typeof input !== 'string') return '';
    
    // Remove zero-width spaces, non-breaking spaces, and trim
    let cleaned = input.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ').trim();
    
    // Extract URL if inside text (e.g., "Masjid Name https://maps.app.goo.gl/xxx")
    const urlMatch = cleaned.match(/https?:\/\/[^\s"'<>\n\r]+/i);
    if (urlMatch) {
        let url = urlMatch[0];
        // Strip trailing punctuation like comma, dot, closing paren, quote
        url = url.replace(/[.,;:)\],"'`]+$/, '');
        return url;
    }
    return cleaned;
}

/**
 * Security check: ensures the URL is an allowed map service and protects against SSRF
 */
export function isAllowedMapUrl(urlString: string): { allowed: boolean; error?: string; parsedUrl?: URL } {
    try {
        const parsed = new URL(urlString.startsWith('http') ? urlString : `https://${urlString}`);
        
        // Block non http/https protocols
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return { allowed: false, error: 'Only HTTP and HTTPS URLs are supported.' };
        }

        const hostname = parsed.hostname.toLowerCase();

        // SSRF protection: block private/internal network addresses
        if (
            hostname === 'localhost' ||
            hostname === '127.0.0.1' ||
            hostname === '0.0.0.0' ||
            hostname === '::1' ||
            hostname.startsWith('10.') ||
            hostname.startsWith('192.168.') ||
            hostname.startsWith('172.16.') ||
            hostname.startsWith('172.31.') ||
            hostname.startsWith('169.254.')
        ) {
            return { allowed: false, error: 'Internal or local network addresses are not allowed.' };
        }

        // Domain check
        const isAllowedDomain = ALLOWED_MAP_DOMAINS.some(
            domain => hostname === domain || hostname.endsWith(`.${domain}`)
        );

        if (!isAllowedDomain) {
            return { allowed: false, error: `Invalid map domain (${hostname}). Please provide a Google Maps or Apple Maps link.` };
        }

        return { allowed: true, parsedUrl: parsed };
    } catch {
        return { allowed: false, error: 'Invalid URL format.' };
    }
}

/**
 * Extracts coordinate pair directly from URL string or text using priority-ordered patterns
 */
export function extractCoordsFromUrlString(urlString: string): { lat: number; lng: number; source: string } | null {
    if (!urlString) return null;

    let target = urlString;
    try {
        target = decodeURIComponent(urlString);
    } catch {
        // use raw target
    }

    // Helper to sanitize & auto-correct swapped lat/lng
    const makePair = (rawLat: string, rawLng: string, source: string): { lat: number; lng: number; source: string } | null => {
        let lat = parseFloat(rawLat);
        let lng = parseFloat(rawLng);
        if (isNaN(lat) || isNaN(lng)) return null;

        // Auto-correct if lat & lng were swapped (lat can never exceed 90°)
        if (Math.abs(lat) > 50 && Math.abs(lng) <= 50) {
            const temp = lat;
            lat = lng;
            lng = temp;
        }

        if (isValidCoordinate(lat, lng)) {
            return { lat: formatCoordinate(lat), lng: formatCoordinate(lng), source };
        }
        return null;
    };

    // 1. Direct raw coordinates: "25.435845, 81.846312"
    const rawCoordsMatch = urlString.trim().match(/^(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)$/);
    if (rawCoordsMatch) {
        const pair = makePair(rawCoordsMatch[1], rawCoordsMatch[2], 'raw_input');
        if (pair) return pair;
    }

    // 2. Google Maps exact place pin: !3dlat!4dlng (Highest priority in Google Maps URLs)
    const dMatch = target.match(/!3d(-?\d+\.\d+).*?!4d(-?\d+\.\d+)/) ||
                   target.match(/!4d(-?\d+\.\d+).*?!3d(-?\d+\.\d+)/);
    if (dMatch) {
        const isFlipped = target.indexOf('!4d') < target.indexOf('!3d');
        const lat = isFlipped ? dMatch[2] : dMatch[1];
        const lng = isFlipped ? dMatch[1] : dMatch[2];
        const pair = makePair(lat, lng, 'google_3d4d');
        if (pair) return pair;
    }

    // 3. Google Maps encoded mobile redirect param: !2dlng!3dlat or %212dlng%213dlat
    const d2d3dMatch = target.match(/!2d(-?\d+\.\d+)[^!]*!3d(-?\d+\.\d+)/);
    if (d2d3dMatch) {
        const pair = makePair(d2d3dMatch[2], d2d3dMatch[1], 'google_2d3d');
        if (pair) return pair;
    }

    // 4. Query parameters: q=lat,lng | ll=lat,lng | query=lat,lng | center=lat,lng | markers=lat,lng | daddr=lat,lng
    const queryParamMatch = target.match(/[?&](?:ll|sll|q|query|center|markers|daddr|saddr)=(-?\d+\.\d+)(?:,|%2C|\s)+(-?\d+\.\d+)/i);
    if (queryParamMatch) {
        const pair = makePair(queryParamMatch[1], queryParamMatch[2], 'query_param');
        if (pair) return pair;
    }

    // 5. Search path: /search/lat,lng or /place/lat,lng
    const searchPathMatch = target.match(/\/(?:search|place)\/(-?\d+\.\d+)(?:,|%2C|\s)+(-?\d+\.\d+)/i);
    if (searchPathMatch) {
        const pair = makePair(searchPathMatch[1], searchPathMatch[2], 'search_path');
        if (pair) return pair;
    }

    // 6. Viewport camera center: @lat,lng (e.g. @25.435845,81.846312,17z)
    const atMatch = target.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) {
        const pair = makePair(atMatch[1], atMatch[2], 'google_viewport_at');
        if (pair) return pair;
    }

    return null;
}

/**
 * Extracts coordinates from Google Maps HTML response body
 */
export function extractCoordsFromHtml(html: string): { lat: number; lng: number; source: string } | null {
    if (!html) return null;

    const makePair = (rawLat: string, rawLng: string, source: string): { lat: number; lng: number; source: string } | null => {
        let lat = parseFloat(rawLat);
        let lng = parseFloat(rawLng);
        if (isNaN(lat) || isNaN(lng)) return null;

        if (Math.abs(lat) > 50 && Math.abs(lng) <= 50) {
            const temp = lat;
            lat = lng;
            lng = temp;
        }

        if (isValidCoordinate(lat, lng)) {
            return { lat: formatCoordinate(lat), lng: formatCoordinate(lng), source };
        }
        return null;
    };

    // Pattern 1: URL-encoded %212d{lng}%213d{lat} embedded in hrefs
    const urlEncMatch = html.match(/%212d(-?\d+\.\d+)[^%]*%213d(-?\d+\.\d+)/);
    if (urlEncMatch) {
        const pair = makePair(urlEncMatch[2], urlEncMatch[1], 'html_2d3d');
        if (pair) return pair;
    }

    // Pattern 2: Decoded hrefs with !2d!3d or !3d!4d
    const hrefMatches = html.matchAll(/href=["']([^"']*\/maps\/(?:preview\/)?place[^"']+)["']/gi);
    for (const hrefMatch of hrefMatches) {
        try {
            const decoded = decodeURIComponent(hrefMatch[1].replace(/&amp;/g, '&'));
            const m = decoded.match(/!2d(-?\d+\.\d+)[^!]*!3d(-?\d+\.\d+)/);
            if (m) {
                const pair = makePair(m[2], m[1], 'html_href_2d3d');
                if (pair) return pair;
            }
        } catch { /* ignore */ }
    }

    // Pattern 3: Mobile JS bundle [someNumber, lng, lat]
    const mobileArrayMatch = html.match(/\[\s*\d{4,}(?:\.\d+)?\s*,\s*(-?\d{2,3}\.\d{4,})\s*,\s*(-?\d{1,2}\.\d{4,})\s*\]/);
    if (mobileArrayMatch) {
        const pair = makePair(mobileArrayMatch[2], mobileArrayMatch[1], 'html_js_mobile_array');
        if (pair) return pair;
    }

    // Pattern 4: APP_INITIALIZATION_STATE [null, null, lat, lng]
    const appStateMatch = html.match(/\[\s*null\s*,\s*null\s*,\s*(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{2,3}\.\d{4,})\s*\]/);
    if (appStateMatch) {
        const pair = makePair(appStateMatch[1], appStateMatch[2], 'html_app_state');
        if (pair) return pair;
    }

    // Pattern 5: JSON-LD geo coordinates
    const jsonLdLat = html.match(/"latitude"\s*:\s*(-?\d+\.?\d*)/i);
    const jsonLdLng = html.match(/"longitude"\s*:\s*(-?\d+\.?\d*)/i);
    if (jsonLdLat && jsonLdLng) {
        const pair = makePair(jsonLdLat[1], jsonLdLng[1], 'html_json_ld');
        if (pair) return pair;
    }

    // Pattern 6: Canonical link or preview link
    const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ||
                           html.match(/href=["']([^"']*google\.com\/maps[^"']+)["']/i);
    if (canonicalMatch?.[1]) {
        const coords = extractCoordsFromUrlString(canonicalMatch[1]);
        if (coords) return coords;
    }

    return null;
}

import { reverseGeocodeCoords, isGenericText, extractAreaFromText } from '@/lib/mapUtils';

/**
 * Extracts place name, address, and area from map URL & HTML
 */
export function extractPlaceMetadata(url: string, htmlContent?: string): { name?: string; address?: string; area?: string; city?: string; country?: string } {
    let name: string | undefined = undefined;
    let address: string | undefined = undefined;
    let area: string | undefined = undefined;
    let city: string | undefined = undefined;
    let country: string | undefined = undefined;

    let decodedUrl = url;
    try {
        decodedUrl = decodeURIComponent(url);
    } catch {
        // fallback
    }

    // 1. Extract from /maps/place/Place+Name,+Address/...
    const placeMatch = decodedUrl.match(/\/maps\/place\/([^/@?]+)/i);
    if (placeMatch && placeMatch[1]) {
        const placeStr = placeMatch[1].replace(/\+/g, ' ').trim();
        if (!placeStr.match(/^-?\d+\.\d+,-?\d+\.\d+$/)) {
            const parts = placeStr.split(',').map(p => p.trim()).filter(Boolean);
            if (parts.length > 0 && !isGenericText(parts[0])) {
                name = parts[0];
                if (parts.length > 1) {
                    address = parts.slice(1).join(', ');
                }
            }
        }
    }

    // 2. Extract from search or query params ?q=... or ?query=...
    if (!name) {
        try {
            const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
            const q = parsed.searchParams.get('q') || parsed.searchParams.get('query');
            if (q && !q.match(/^-?\d+\.\d+,-?\d+\.\d+$/) && !isGenericText(q)) {
                const parts = q.replace(/\+/g, ' ').split(',').map(p => p.trim()).filter(Boolean);
                if (parts.length > 0) {
                    name = parts[0];
                    if (parts.length > 1 && !address) address = parts.slice(1).join(', ');
                }
            }
        } catch {
            // ignore
        }
    }

    // 3. Extract from HTML meta tags if available
    if (htmlContent) {
        // Check og:title or <title>
        const titleMatch = htmlContent.match(/meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
                           htmlContent.match(/meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i) ||
                           htmlContent.match(/<title[^>]*>([^<]+)<\/title>/i);
        if (titleMatch && titleMatch[1]) {
            let rawTitle = titleMatch[1]
                .replace(/\s*-\s*Google Maps/i, '')
                .replace(/\s*-\s*Apple Maps/i, '')
                .replace(/\s*\|\s*Google Maps/i, '')
                .replace(/\s*-\s*Maps/i, '')
                .trim();

            if (rawTitle && !rawTitle.match(/^-?\d+\.\d+,-?\d+\.\d+$/) && !isGenericText(rawTitle)) {
                const sep = rawTitle.includes('·') ? '·' : ',';
                const titleParts = rawTitle.split(sep).map(p => p.trim()).filter(Boolean);
                if (!name && titleParts.length > 0 && !isGenericText(titleParts[0])) {
                    name = titleParts[0];
                }
                if (!address && titleParts.length > 1) {
                    address = titleParts.slice(1).join(', ');
                } else if (!address && !isGenericText(rawTitle)) {
                    address = rawTitle;
                }
            }
        }

        // Check og:description for address fallback
        if (!address || isGenericText(address)) {
            const descMatch = htmlContent.match(/meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
                              htmlContent.match(/meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i);
            if (descMatch && descMatch[1]) {
                const descStr = descMatch[1].replace(/^[★☆\d.\s·]+/, '').trim();
                if (descStr && descStr.length > 5 && !isGenericText(descStr)) {
                    address = descStr;
                }
            }
        }
    }

    // Clean name
    if (name) {
        name = name.replace(/\s*-\s*Google Maps/i, '').replace(/\s*-\s*Apple Maps/i, '').trim();
        if (isGenericText(name)) name = undefined;
    }

    // Determine area
    if (address && !isGenericText(address)) {
        area = extractAreaFromText(address);
    }
    if (!area && name && !isGenericText(name)) {
        area = extractAreaFromText(name);
    }

    return {
        name: name || undefined,
        address: address && !isGenericText(address) ? address : undefined,
        area: area || undefined,
        city: city || undefined,
        country: country || undefined
    };
}

/**
 * Follows short-link redirects on the server and fetches target page HTML
 */
async function resolveAndFetchMapUrl(targetUrl: string): Promise<{ finalUrl: string; html: string }> {
    let resolvedUrl = targetUrl;

    // Step 1: For short links, capture manual 302 location header immediately
    if (targetUrl.includes('goo.gl') || targetUrl.includes('bit.ly') || targetUrl.includes('t.co') || targetUrl.includes('maps.app.')) {
        try {
            const manualRes = await fetch(targetUrl, {
                method: 'GET',
                redirect: 'manual',
                headers: { 'User-Agent': USER_AGENTS[0] },
                signal: AbortSignal.timeout(5000),
            });
            const location = manualRes.headers.get('location');
            if (location) {
                resolvedUrl = location;
            }
        } catch {
            // continue with targetUrl
        }
    }

    // Step 2: Fetch full page following redirects with desktop and mobile User-Agents
    for (const ua of USER_AGENTS) {
        try {
            const response = await fetch(resolvedUrl, {
                method: 'GET',
                redirect: 'follow',
                headers: {
                    'User-Agent': ua,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9'
                },
                signal: AbortSignal.timeout(8000),
            });
            const finalUrl = response.url || resolvedUrl;
            const html = await response.text();

            // If coordinates exist in HTML or URL, return immediately
            const htmlCoords = extractCoordsFromHtml(html);
            const urlCoords = extractCoordsFromUrlString(finalUrl);
            if (htmlCoords || urlCoords) {
                return { finalUrl, html };
            }
        } catch {
            // try next
        }
    }

    return { finalUrl: resolvedUrl, html: '' };
}

/**
 * Main function to extract coordinates from any Google Maps link or text input.
 */
export async function extractGoogleMapsCoordinates(rawInput: string): Promise<CoordinateExtractionResult> {
    try {
        if (!rawInput || typeof rawInput !== 'string') {
            return { success: false, error: 'Please enter a Google Maps link or coordinates.' };
        }

        const cleanedInput = cleanRawMapInput(rawInput);
        if (!cleanedInput) {
            return { success: false, error: 'Empty or invalid input provided.' };
        }

        // 1. Check if raw coordinates were directly provided (e.g., "25.4358, 81.8463")
        const directCoords = extractCoordsFromUrlString(cleanedInput);
        if (directCoords && directCoords.source === 'raw_input') {
            return {
                success: true,
                latitude: directCoords.lat,
                longitude: directCoords.lng,
                resolvedUrl: `https://www.google.com/maps?q=${directCoords.lat},${directCoords.lng}`
            };
        }

        // 2. Validate URL security (SSRF & Domain check)
        const securityCheck = isAllowedMapUrl(cleanedInput);
        if (!securityCheck.allowed) {
            return { success: false, error: securityCheck.error || 'Invalid map link.' };
        }

        let targetUrl = cleanedInput;

        // Check for Firebase deep link `?link=` or `&link=`
        try {
            if (targetUrl.includes('link=')) {
                const parsedUrl = new URL(targetUrl);
                const deepLink = parsedUrl.searchParams.get('link');
                if (deepLink && (deepLink.includes('google.com') || deepLink.includes('apple.com'))) {
                    targetUrl = deepLink;
                }
            }
        } catch {
            // ignore
        }

        // 3. Extract coordinates directly from initial URL if already present (e.g. desktop full URL)
        let initialCoords = extractCoordsFromUrlString(targetUrl);

        // 4. Resolve short-link & fetch HTML
        const { finalUrl, html } = await resolveAndFetchMapUrl(targetUrl);

        // 5. Extract coordinates from resolved URL and HTML response
        const resolvedUrlCoords = extractCoordsFromUrlString(finalUrl);
        const htmlCoords = extractCoordsFromHtml(html);

        // Priority: Place pin in resolved URL > HTML embedded pin > Initial URL coords > Viewport coords
        const finalCoords = resolvedUrlCoords || htmlCoords || initialCoords;

        if (!finalCoords || !isValidCoordinate(finalCoords.lat, finalCoords.lng)) {
            return {
                success: false,
                error: 'Could not extract coordinates from this Google Maps link. Please verify the link or enter coordinates manually.'
            };
        }

        // 6. Extract metadata (place name, address, area, city, country) from initial URL, resolved URL & HTML
        const metadataInitial = extractPlaceMetadata(targetUrl);
        const metadataResolved = extractPlaceMetadata(finalUrl, html);

        let finalName = metadataResolved.name || metadataInitial.name;
        let finalArea = metadataResolved.area || metadataInitial.area;
        let finalAddress = metadataResolved.address || metadataInitial.address;
        let finalCity = metadataResolved.city || metadataInitial.city;
        let finalCountry = metadataResolved.country || metadataInitial.country;

        // 7. Fallback to OpenStreetMap Reverse Geocoding if area, city, country, or address is missing
        if (!finalArea || !finalAddress || !finalCity || !finalCountry) {
            try {
                const geo = await reverseGeocodeCoords(finalCoords.lat.toString(), finalCoords.lng.toString());
                if (!finalArea && geo.area) finalArea = geo.area;
                if (!finalCity && geo.city) finalCity = geo.city;
                if (!finalCountry && geo.country) finalCountry = geo.country;
                if (!finalAddress && geo.address) finalAddress = geo.address;
            } catch {
                // ignore
            }
        }

        return {
            success: true,
            latitude: finalCoords.lat,
            longitude: finalCoords.lng,
            name: finalName,
            area: finalArea,
            city: finalCity,
            country: finalCountry,
            address: finalAddress,
            resolvedUrl: finalUrl
        };
    } catch (error: any) {
        console.error('Error extracting Google Maps coordinates:', error);
        return {
            success: false,
            error: 'Failed to process Google Maps link. Please try again.'
        };
    }
}
