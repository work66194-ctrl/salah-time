import { NextRequest, NextResponse } from 'next/server';
import { isValidLatLng, reverseGeocodeCoords } from '@/lib/mapUtils';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const latStr = searchParams.get('lat');
        const lngStr = searchParams.get('lng');

        if (!latStr || !lngStr) {
            return NextResponse.json(
                { success: false, error: 'Latitude and longitude are required.' },
                { status: 400 }
            );
        }

        const lat = parseFloat(latStr);
        const lng = parseFloat(lngStr);
        if (!isValidLatLng(lat, lng)) {
            return NextResponse.json(
                { success: false, error: 'Invalid latitude or longitude.' },
                { status: 400 }
            );
        }

        const details = await reverseGeocodeCoords(lat.toString(), lng.toString());

        return NextResponse.json({
            success: true,
            latitude: lat,
            longitude: lng,
            area: details.area || null,
            city: details.city || null,
            country: details.country || null,
            address: details.address || null,
        });
    } catch (err) {
        console.error('API /api/reverse-geocode error:', err);
        return NextResponse.json(
            { success: false, error: 'Failed to reverse geocode coordinates.' },
            { status: 500 }
        );
    }
}
