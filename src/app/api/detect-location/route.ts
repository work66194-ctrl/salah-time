import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
    try {
        // 1. Check Vercel native geolocation headers
        const vercelCity = req.headers.get('x-vercel-ip-city');
        const vercelCountry = req.headers.get('x-vercel-ip-country');
        const vercelLat = req.headers.get('x-vercel-ip-latitude');
        const vercelLng = req.headers.get('x-vercel-ip-longitude');

        if (vercelCity && vercelLat && vercelLng) {
            const latNum = parseFloat(vercelLat);
            const lngNum = parseFloat(vercelLng);
            if (!isNaN(latNum) && !isNaN(lngNum)) {
                return NextResponse.json({
                    success: true,
                    city: decodeURIComponent(vercelCity),
                    country: vercelCountry || 'Worldwide',
                    latitude: latNum,
                    longitude: lngNum,
                    source: 'vercel_edge'
                });
            }
        }

        // 2. Extract Client IP
        let clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || '';
        const isLocalIp = !clientIp || clientIp === '127.0.0.1' || clientIp === '::1' || clientIp.startsWith('192.168.') || clientIp.startsWith('10.');


        // 3. Query Free IP Geolocation Provider
        try {
            const url = isLocalIp ? 'https://freeipapi.com/api/json' : `https://freeipapi.com/api/json/${clientIp}`;
            const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
            if (res.ok) {
                const data = await res.json();
                if (data && data.latitude && data.longitude) {
                    const cityName = data.cityName && data.cityName !== '-' ? data.cityName : (data.regionName || 'Local City');
                    return NextResponse.json({
                        success: true,
                        city: cityName,
                        country: data.countryName || 'India',
                        countryCode: data.countryCode || 'IN',
                        latitude: parseFloat(data.latitude),
                        longitude: parseFloat(data.longitude),
                        ip: data.ipAddress || clientIp,
                        source: 'freeipapi'
                    });
                }
            }
        } catch (e) {}

        // 4. Default Fallback
        return NextResponse.json({
            success: true,
            city: 'Prayagraj (Allahabad)',
            country: 'India',
            countryCode: 'IN',
            latitude: 25.4358,
            longitude: 81.8464,
            source: 'default_fallback'
        });
    } catch (err) {
        return NextResponse.json({
            success: false,
            city: 'Prayagraj (Allahabad)',
            latitude: 25.4358,
            longitude: 81.8464
        });
    }
}
