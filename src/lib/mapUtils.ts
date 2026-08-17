export interface ExtractedCoordinates {
    lat: string;
    lng: string;
    source?: string;
}

/**
 * Validates whether latitude and longitude are within normal geographic ranges
 */
export function isValidLatLng(lat: number, lng: number): boolean {
    return !isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Formats lat/lng to max 6 decimal places for cleanliness while maintaining high precision
 */
function formatCoord(val: number): string {
    const str = val.toFixed(6);
    // Trim trailing zeros if unnecessary but keep up to 6 precision
    return parseFloat(str).toString();
}

/**
 * Cleans user-pasted text from mobile or desktop (strips trailing punctuation, extracts embedded URLs, removes hidden zero-width spaces).
 */
export function cleanInputMapText(text: string): string {
    if (!text || typeof text !== 'string') return '';
    // Replace zero-width spaces and non-breaking spaces
    let cleaned = text.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ').trim();
    // If text contains a URL, extract just the URL
    const match = cleaned.match(/https?:\/\/[^\s"'<>\n\r]+/i);
    if (match) {
        let url = match[0];
        // Strip trailing punctuation like comma, dot, closing paren, quote
        url = url.replace(/[.,;:)\],"'`]+$/, '');
        return url;
    }
    return cleaned;
}

/**
 * Extracts latitude and longitude from any Google Maps, Apple Maps, OpenStreetMap, Bing Maps link, or raw coordinate text.
 * Works seamlessly for URLs generated on Desktop/PC as well as Mobile (iOS / Android).
 */
export function extractCoordinatesFromText(text: string): ExtractedCoordinates | null {
    if (!text || typeof text !== 'string') return null;

    const trimmed = cleanInputMapText(text);
    if (!trimmed) return null;

    const target = trimmed;

    // Decode URI components in case URL has encoded characters like %2C
    let decodedTarget = target;
    try {
        decodedTarget = decodeURIComponent(target);
    } catch {
        // Fallback to raw target if decoding fails
    }

    // Helper to sanitize & auto-correct swapped lat/lng coordinates
    const processPair = (rawLat: string, rawLng: string, source: string): ExtractedCoordinates | null => {
        let lat = parseFloat(rawLat);
        let lng = parseFloat(rawLng);

        if (isNaN(lat) || isNaN(lng)) return null;

        // Auto-correct if lat & lng were swapped (e.g. lat=81.82, lng=25.42 -> latitude can't exceed 90°, so lat=25.42 N, lng=81.82 E in Prayagraj)
        if (Math.abs(lat) > 50 && Math.abs(lng) <= 50) {
            const temp = lat;
            lat = lng;
            lng = temp;
        }

        if (isValidLatLng(lat, lng)) {
            return { lat: formatCoord(lat), lng: formatCoord(lng), source };
        }
        return null;
    };

    // 1. Direct coordinates match: e.g. "25.435845, 81.846312" or "25.435845 81.846312"
    const rawCoordsMatch = trimmed.match(/^(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)$/);
    if (rawCoordsMatch) {
        const res = processPair(rawCoordsMatch[1], rawCoordsMatch[2], 'direct');
        if (res) return res;
    }

    // 2a. Google Maps mobile share: !2d{lng}!3d{lat} pattern (from pb= params in mobile redirects)
    // Also handles URL-encoded form: %212d / %213d
    const d2d3dMatch = decodedTarget.match(/!2d(-?\d+\.\d+)[^!]*!3d(-?\d+\.\d+)/);
    if (d2d3dMatch) {
        // !2d = longitude, !3d = latitude
        const res = processPair(d2d3dMatch[2], d2d3dMatch[1], 'google_2d3d');
        if (res) return res;
    }

    // 2b. Google Maps exact place pin !3dlat!4dlng (Takes priority over viewport @lat,lng camera center)
    const dMatch = decodedTarget.match(/!3d(-?\d+\.\d+).*?!4d(-?\d+\.\d+)/) ||
        decodedTarget.match(/!4d(-?\d+\.\d+).*?!3d(-?\d+\.\d+)/);
    if (dMatch) {
        const isFlipped = decodedTarget.indexOf('!4d') < decodedTarget.indexOf('!3d');
        const rawLat = isFlipped ? dMatch[2] : dMatch[1];
        const rawLng = isFlipped ? dMatch[1] : dMatch[2];
        const res = processPair(rawLat, rawLng, 'google_3d4d');
        if (res) return res;
    }

    // 3. Apple Maps & Google Maps query parameters:
    // ll=lat,lng | sll=lat,lng | q=lat,lng | query=lat,lng | center=lat,lng | markers=lat,lng | daddr=lat,lng | saddr=lat,lng
    const paramMatch = decodedTarget.match(/[?&](?:ll|sll|q|query|center|markers|daddr|saddr)=(-?\d+\.\d+)(?:,|%2C|\s)+(-?\d+\.\d+)/i);
    if (paramMatch) {
        const res = processPair(paramMatch[1], paramMatch[2], 'query_param');
        if (res) return res;
    }

    // 4. Google Maps place or search path: /search/25.4358,81.8463 or /place/25.4358,81.8463
    const searchMatch = decodedTarget.match(/\/(?:search|place)\/(-?\d+\.\d+)(?:,|%2C|\s)+(-?\d+\.\d+)/i);
    if (searchMatch) {
        const res = processPair(searchMatch[1], searchMatch[2], 'search_path');
        if (res) return res;
    }

    // 5. Google Maps viewport @lat,lng camera center (e.g. @25.435845,81.846312,17z)
    const atMatch = decodedTarget.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) {
        const res = processPair(atMatch[1], atMatch[2], 'google_at');
        if (res) return res;
    }

    // 6. OpenStreetMap format: #map=17/25.4358/81.8463
    const osmMatch = decodedTarget.match(/#map=\d+\/(-?\d+\.\d+)\/(-?\d+\.\d+)/i);
    if (osmMatch) {
        const res = processPair(osmMatch[1], osmMatch[2], 'osm');
        if (res) return res;
    }

    // 7. Bing Maps format: cp=25.4358~81.8463
    const bingMatch = decodedTarget.match(/[?&]cp=(-?\d+\.\d+)~(-?\d+\.\d+)/i);
    if (bingMatch) {
        const res = processPair(bingMatch[1], bingMatch[2], 'bing');
        if (res) return res;
    }

    // 8. General lat/lng pattern inside string (e.g., fallback for any string containing lat, lng)
    const generalMatch = decodedTarget.match(/(-?\d{1,2}\.\d{4,})[,\s]+(-?\d{1,3}\.\d{4,})/);
    if (generalMatch) {
        const res = processPair(generalMatch[1], generalMatch[2], 'general');
        if (res) return res;
    }

    return null;
}

export interface ExtractedMapDetails {
    name?: string;
    area?: string;
    address?: string;
    lat?: string;
    lng?: string;
}

const KNOWN_PRAYAGRAJ_AREAS = [
    'Kareli', 'Chowk', 'Civil Lines', 'Kydganj', 'Katra', 'Naini', 'Lukerganj',
    'Daryabad', 'Atala', 'Rasulpur', 'Mutthiganj', 'Roshan Bagh', 'Sulem Sarai',
    'Subedarganj', 'Teliyarganj', 'Phaphamau', 'Jhalwa', 'Preetam Nagar', 'Manauri',
    'Bamrauli', 'Rajrooppur', 'Mauaima', 'Phulpur', 'Handia', 'Meja', 'Soraon',
    'Karachhana', 'Shankargarh', 'Bahria', 'Holagarh', 'Kaurihar', 'Karchhana',
    'Shantipuram', 'Tagore Town', 'George Town', 'Allahpur', 'Daraganj', 'Bairhana'
];

/**
 * Extracts neighborhood/area from text or address by checking known Prayagraj areas or string segments
 */
export function extractAreaFromText(text: string): string | undefined {
    if (!text) return undefined;
    
    // Check known Prayagraj areas (case insensitive)
    for (const area of KNOWN_PRAYAGRAJ_AREAS) {
        const regex = new RegExp(`\\b${area}\\b`, 'i');
        if (regex.test(text)) {
            return area;
        }
    }

    return undefined;
}

/**
 * Checks if a string is a generic placeholder or site title rather than a real place/address
 */
export function isGenericText(text?: string): boolean {
    if (!text) return true;
    const cleaned = text.trim().toLowerCase();

    // Too short to be meaningful
    if (cleaned.length < 3) return true;

    // Exact match generics
    const exactGenerics = [
        'google maps', 'apple maps', 'dynamic link not found', 'maps', 'map',
        'google map', 'apple map', 'location', 'google', 'apple',
        'null', 'undefined', 'directions', 'maps - google maps',
        'google maps - find local businesses'
    ];
    if (exactGenerics.includes(cleaned)) return true;

    // Pattern-based generics — reject any string containing these phrases
    const genericPhrases = [
        'find local businesses',
        'get driving directions',
        'view maps',
        'google maps',
        'apple maps',
        'dynamic link not found',
        'short url',
        'not found',
        'find businesses',
        'street view',
        'directions from',
        'directions to',
        'see terrain'
    ];
    for (const phrase of genericPhrases) {
        if (cleaned.includes(phrase)) return true;
    }

    return false;
}


/**
 * Reverse geocodes latitude and longitude using OpenStreetMap Nominatim API (free, reliable fallback)
 */
export async function reverseGeocodeCoords(lat: string, lng: string): Promise<{ area?: string; address?: string }> {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);

        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`, {
            headers: {
                'User-Agent': 'PrayagrajSalahTimeApp/1.0 (contact@salahtime.org)'
            },
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!res.ok) return {};

        const data = await res.json();
        if (!data || !data.address) return {};

        const addr = data.address;

        // Area: suburb > neighbourhood > quarter > residential > subdistrict
        const suburb = addr.suburb || addr.neighbourhood || addr.quarter || addr.residential || addr.subdistrict;
        let area = suburb ? (extractAreaFromText(suburb) || suburb) : undefined;

        // Build a clean readable address from individual components
        const addressParts: string[] = [];
        if (addr.road) addressParts.push(addr.road);
        if (suburb) addressParts.push(suburb);
        if (addr.city || addr.town) addressParts.push(addr.city || addr.town);
        if (addr.state) addressParts.push(addr.state);
        if (addr.postcode) addressParts.push(addr.postcode);

        const cleanAddress = addressParts.filter(Boolean).join(', ');

        if (!area && cleanAddress) {
            area = extractAreaFromText(cleanAddress);
        }

        return {
            area: isGenericText(area) ? undefined : area,
            address: cleanAddress.length > 5 ? cleanAddress : undefined
        };

    } catch (e) {
        console.error("Reverse geocoding failed or timed out:", e);
        return {};
    }
}

/**
 * Extracts complete place details (Name, Area, Address, Lat/Lng) from Google Maps or Apple Maps URLs & HTML
 */
export function extractDetailsFromMapUrl(url: string, htmlContent?: string): ExtractedMapDetails {
    const coords = extractCoordinatesFromText(url) || (htmlContent ? extractCoordinatesFromText(htmlContent) : null);
    
    let name: string | undefined = undefined;
    let address: string | undefined = undefined;
    let area: string | undefined = undefined;

    // Decode URI
    let decodedUrl = url;
    try {
        decodedUrl = decodeURIComponent(url);
    } catch {
        // Fallback
    }

    // 1. Check Apple Maps query parameters (q, address, ll)
    try {
        if (url.includes('apple.com') || decodedUrl.includes('apple.com')) {
            const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
            const qParam = urlObj.searchParams.get('q');
            const addressParam = urlObj.searchParams.get('address');
            
            if (qParam && !qParam.match(/^-?\d+\.\d+,-?\d+\.\d+$/) && !isGenericText(qParam)) {
                name = qParam.trim();
            }
            if (addressParam && !isGenericText(addressParam)) {
                address = addressParam.trim();
            }
        }
    } catch {
        // Ignore URL parse errors
    }

    // 2. Check Google Maps /place/ path
    const placeMatch = decodedUrl.match(/\/maps\/place\/([^/@?]+)/i);
    if (placeMatch && placeMatch[1]) {
        const placeStr = placeMatch[1].replace(/\+/g, ' ').trim();
        // Skip if placeStr is just coordinates
        if (!placeStr.match(/^-?\d+\.\d+,-?\d+\.\d+$/)) {
            const parts = placeStr.split(',').map(p => p.trim()).filter(Boolean);
            if (parts.length > 0 && !isGenericText(parts[0])) {
                if (!name) name = parts[0];
                if (parts.length > 1) {
                    // Skip parts[0] (the place name) — address starts from parts[1]
                    address = parts.slice(1).join(', ');
                }
            }
        }
    }

    // 3. Extract details from HTML meta tags if provided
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
                const titleParts = rawTitle.split(',').map(p => p.trim()).filter(Boolean);
                if (!name && titleParts.length > 0 && !isGenericText(titleParts[0])) {
                    name = titleParts[0];
                }
                if (!address && titleParts.length > 1) {
                    address = titleParts.join(', ');
                } else if (!address) {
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

    // Clean up extracted name & address
    if (name && isGenericText(name)) name = undefined;
    if (address && isGenericText(address)) address = undefined;

    if (name) {
        name = name.replace(/\s*-\s*Google Maps/i, '').replace(/\s*-\s*Apple Maps/i, '').trim();
    }

    // Determine area
    if (address && !isGenericText(address)) {
        area = extractAreaFromText(address);
    }
    if (!area && name && !isGenericText(name)) {
        area = extractAreaFromText(name);
    }
    if (!area && address && !isGenericText(address)) {
        // Fallback: take second part of address if available
        const addParts = address.split(',').map(p => p.trim());
        if (addParts.length >= 2 && addParts[1].length < 30 && !isGenericText(addParts[1])) {
            area = addParts[1];
        }
    }

    return {
        name,
        area: isGenericText(area) ? undefined : area,
        address: isGenericText(address) ? undefined : address,
        lat: coords?.lat,
        lng: coords?.lng
    };
}



