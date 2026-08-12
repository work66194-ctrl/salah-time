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

    // 2. Google Maps exact place pin !3dlat!4dlng (Takes priority over viewport @lat,lng camera center)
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

