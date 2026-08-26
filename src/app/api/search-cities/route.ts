import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const query = searchParams.get('q')?.trim() || '';

        if (!query || query.length < 2) {
            return NextResponse.json({ success: true, results: [] });
        }

        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=8&accept-language=en`;

        const res = await fetch(url, {
            headers: {
                'User-Agent': 'WorldwideSalahTimeApp/1.0 (contact@salahtime.org)',
                'Accept-Language': 'en'
            },
            signal: AbortSignal.timeout(4500)
        });

        if (!res.ok) {
            return NextResponse.json({ success: false, results: [] });
        }

        const data = await res.json();
        if (!Array.isArray(data)) {
            return NextResponse.json({ success: true, results: [] });
        }

        const results = data.map((item: any) => {
            const addr = item.address || {};
            const cityName = addr.city || addr.town || addr.municipality || addr.village || addr.state || item.name;
            const stateName = addr.state && addr.state !== cityName ? addr.state : undefined;
            const countryName = addr.country || 'Worldwide';

            let displayName = cityName;
            if (stateName) displayName += `, ${stateName}`;
            if (countryName) displayName += `, ${countryName}`;

            return {
                id: item.place_id ? String(item.place_id) : Math.random().toString(),
                name: cityName,
                state: stateName,
                country: countryName,
                displayName: displayName || item.display_name,
                lat: parseFloat(item.lat),
                lng: parseFloat(item.lon)
            };
        }).filter(r => !isNaN(r.lat) && !isNaN(r.lng));

        return NextResponse.json({
            success: true,
            results
        });

    } catch (error: any) {
        console.error('Error searching cities:', error);
        return NextResponse.json({ success: false, results: [] });
    }
}
