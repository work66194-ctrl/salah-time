import { NextRequest, NextResponse } from 'next/server';
import { extractGoogleMapsCoordinates } from '@/lib/googleMapsCoordinates';

export async function POST(req: NextRequest) {
    try {
        let url = '';

        const contentType = req.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
            const body = await req.json();
            url = body?.url || '';
        } else if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
            const formData = await req.formData();
            url = (formData.get('url') as string) || '';
        } else {
            // Raw text or fallback
            url = await req.text();
        }

        if (!url || typeof url !== 'string' || !url.trim()) {
            return NextResponse.json(
                { success: false, error: 'Google Maps URL is required.' },
                { status: 400 }
            );
        }

        const result = await extractGoogleMapsCoordinates(url);

        if (!result.success) {
            return NextResponse.json(
                { success: false, error: result.error || 'Could not extract coordinates from this Google Maps link.' },
                { status: 422 }
            );
        }

        return NextResponse.json({
            success: true,
            latitude: result.latitude,
            longitude: result.longitude,
            name: result.name || null,
            area: result.area || null,
            city: result.city || null,
            country: result.country || null,
            address: result.address || null,
            url: result.resolvedUrl || url.trim()
        });

    } catch (error: any) {
        console.error('API /api/extract-coordinates error:', error);
        return NextResponse.json(
            { success: false, error: 'An unexpected server error occurred while processing the map link.' },
            { status: 500 }
        );
    }
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const url = searchParams.get('url');

    if (!url) {
        return NextResponse.json(
            { success: false, error: 'URL query parameter is required (e.g. ?url=https://maps.app.goo.gl/...)' },
            { status: 400 }
        );
    }

    const result = await extractGoogleMapsCoordinates(url);

    if (!result.success) {
        return NextResponse.json(
            { success: false, error: result.error || 'Could not extract coordinates from this Google Maps link.' },
            { status: 422 }
        );
    }

    return NextResponse.json({
        success: true,
        latitude: result.latitude,
        longitude: result.longitude,
        name: result.name || null,
        area: result.area || null,
        city: result.city || null,
        country: result.country || null,
        address: result.address || null,
        url: result.resolvedUrl || url
    });
}
