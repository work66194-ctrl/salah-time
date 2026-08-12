'use server';

import { extractCoordinatesFromText } from '@/lib/mapUtils';

export async function resolveShortUrl(inputUrl: string) {
    try {
        if (!inputUrl || typeof inputUrl !== 'string') {
            return { success: false, error: 'No URL provided' };
        }

        // Clean input string to extract the URL portion
        const urlMatch = inputUrl.match(/https?:\/\/[^\s]+/i);
        const targetUrl = urlMatch ? urlMatch[0] : inputUrl.trim();

        // Check if coordinates can be extracted directly from input text before making HTTP request
        const directCoords = extractCoordinatesFromText(targetUrl) || extractCoordinatesFromText(inputUrl);
        if (directCoords) {
            return {
                success: true,
                url: targetUrl,
                lat: directCoords.lat,
                lng: directCoords.lng
            };
        }

        // Fetch URL following redirects with a browser User-Agent
        const response = await fetch(targetUrl, {
            method: 'GET',
            redirect: 'follow',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        const finalUrl = response.url;

        // Attempt extraction from final resolved URL
        let coords = extractCoordinatesFromText(finalUrl);

        // If coordinates still not found in URL string, inspect HTML response body/meta tags
        if (!coords) {
            const html = await response.text();

            // Check meta og:image or staticmap center/markers
            const ogImageMatch = html.match(/meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
                html.match(/meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
            if (ogImageMatch && ogImageMatch[1]) {
                coords = extractCoordinatesFromText(ogImageMatch[1]);
            }

            // Check meta geo.position (e.g., content="25.4358;81.8463")
            if (!coords) {
                const geoMatch = html.match(/content=["'](-?\d+\.\d+)[;,]+(-?\d+\.\d+)["'][^>]+name=["']geo\.position["']/i) ||
                    html.match(/name=["']geo\.position["'][^>]+content=["'](-?\d+\.\d+)[;,]+(-?\d+\.\d+)["']/i);
                if (geoMatch) {
                    coords = { lat: geoMatch[1], lng: geoMatch[2], source: 'html_geo' };
                }
            }

            // Check canonical link or location meta tags
            if (!coords) {
                const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
                if (canonicalMatch && canonicalMatch[1]) {
                    coords = extractCoordinatesFromText(canonicalMatch[1]);
                }
            }

            // General search in HTML string for !3d!4d or @lat,lng
            if (!coords) {
                coords = extractCoordinatesFromText(html);
            }
        }

        return {
            success: true,
            url: finalUrl,
            lat: coords?.lat || null,
            lng: coords?.lng || null
        };
    } catch (error: any) {
        console.error("Failed to resolve URL:", error);
        return { success: false, error: 'Failed to resolve URL' };
    }
}
