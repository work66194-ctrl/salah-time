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
 * Extracts latitude and longitude from any Google Maps, Apple Maps, OpenStreetMap, Bing Maps link, or raw coordinate text.
 * Works seamlessly for URLs generated on Desktop/PC as well as Mobile (iOS / Android).
 */
export function extractCoordinatesFromText(text: string): ExtractedCoordinates | null {
    if (!text || typeof text !== 'string') return null;

    const trimmed = text.trim();
    if (!trimmed) return null;

    // 1. Direct coordinates match: e.g. "25.435845, 81.846312" or "25.435845 81.846312"
    const rawCoordsMatch = trimmed.match(/^(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)$/);
    if (rawCoordsMatch) {
        const lat = parseFloat(rawCoordsMatch[1]);
        const lng = parseFloat(rawCoordsMatch[2]);
        if (isValidLatLng(lat, lng)) {
            return { lat: formatCoord(lat), lng: formatCoord(lng), source: 'direct' };
        }
    }

    // Extract URL if embedded inside text (e.g. "Jama Masjid https://maps.app.goo.gl/...")
    const urlMatch = trimmed.match(/https?:\/\/[^\s]+/i);
    const target = urlMatch ? urlMatch[0] : trimmed;

    // Decode URI components in case URL has encoded characters like %2C
    let decodedTarget = target;
    try {
        decodedTarget = decodeURIComponent(target);
    } catch {
        // Fallback to raw target if decoding fails
    }

    // 2. Google Maps @lat,lng format: e.g. @25.435845,81.846312 or /@25.435845,81.846312,17z
    const atMatch = decodedTarget.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) {
        const lat = parseFloat(atMatch[1]);
        const lng = parseFloat(atMatch[2]);
        if (isValidLatLng(lat, lng)) {
            return { lat: formatCoord(lat), lng: formatCoord(lng), source: 'google_at' };
        }
    }

    // 3. Google Maps !3dlat!4dlng format (desktop place pin coordinates)
    const dMatch = decodedTarget.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (dMatch) {
        const lat = parseFloat(dMatch[1]);
        const lng = parseFloat(dMatch[2]);
        if (isValidLatLng(lat, lng)) {
            return { lat: formatCoord(lat), lng: formatCoord(lng), source: 'google_3d4d' };
        }
    }

    // 4. Apple Maps & Google Maps query parameters:
    // ll=lat,lng | sll=lat,lng | q=lat,lng | query=lat,lng | center=lat,lng | markers=lat,lng | daddr=lat,lng | saddr=lat,lng
    const paramMatch = decodedTarget.match(/[?&](?:ll|sll|q|query|center|markers|daddr|saddr)=(-?\d+\.\d+)(?:,|%2C|\s)+(-?\d+\.\d+)/i);
    if (paramMatch) {
        const lat = parseFloat(paramMatch[1]);
        const lng = parseFloat(paramMatch[2]);
        if (isValidLatLng(lat, lng)) {
            return { lat: formatCoord(lat), lng: formatCoord(lng), source: 'query_param' };
        }
    }

    // 5. Google Maps place or search path: /search/25.4358,81.8463 or /place/25.4358,81.8463
    const searchMatch = decodedTarget.match(/\/(?:search|place)\/(-?\d+\.\d+)(?:,|%2C|\s)+(-?\d+\.\d+)/i);
    if (searchMatch) {
        const lat = parseFloat(searchMatch[1]);
        const lng = parseFloat(searchMatch[2]);
        if (isValidLatLng(lat, lng)) {
            return { lat: formatCoord(lat), lng: formatCoord(lng), source: 'search_path' };
        }
    }

    // 6. OpenStreetMap format: #map=17/25.4358/81.8463
    const osmMatch = decodedTarget.match(/#map=\d+\/(-?\d+\.\d+)\/(-?\d+\.\d+)/i);
    if (osmMatch) {
        const lat = parseFloat(osmMatch[1]);
        const lng = parseFloat(osmMatch[2]);
        if (isValidLatLng(lat, lng)) {
            return { lat: formatCoord(lat), lng: formatCoord(lng), source: 'osm' };
        }
    }

    // 7. Bing Maps format: cp=25.4358~81.8463
    const bingMatch = decodedTarget.match(/[?&]cp=(-?\d+\.\d+)~(-?\d+\.\d+)/i);
    if (bingMatch) {
        const lat = parseFloat(bingMatch[1]);
        const lng = parseFloat(bingMatch[2]);
        if (isValidLatLng(lat, lng)) {
            return { lat: formatCoord(lat), lng: formatCoord(lng), source: 'bing' };
        }
    }

    // 8. General lat/lng pattern inside string (e.g., fallback for any string containing lat, lng)
    const generalMatch = decodedTarget.match(/(-?\d{1,2}\.\d{4,})[,\s]+(-?\d{1,3}\.\d{4,})/);
    if (generalMatch) {
        const lat = parseFloat(generalMatch[1]);
        const lng = parseFloat(generalMatch[2]);
        if (isValidLatLng(lat, lng)) {
            return { lat: formatCoord(lat), lng: formatCoord(lng), source: 'general' };
        }
    }

    return null;
}
