'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useRouter, usePathname } from 'next/navigation';
import LoadingLogo from '@/components/LoadingLogo';

// Custom Mosque Marker Icon using inline SVG (No external CDN PNG dependency)
const createMosqueIcon = () => {
    return L.divIcon({
        className: 'custom-mosque-pin',
        html: `
            <div style="
                background: #047a55;
                width: 36px;
                height: 36px;
                border-radius: 50% 50% 50% 0;
                transform: rotate(-45deg);
                display: flex;
                align-items: center;
                justify-content: center;
                border: 2px solid white;
                box-shadow: 0 3px 8px rgba(0,0,0,0.4);
            ">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform: rotate(45deg);">
                    <path d="M12 2L3 9v11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9l-9-7z"/>
                    <path d="M9 22V12h6v10"/>
                </svg>
            </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -36]
    });
};

// Custom User Location Marker Icon
const createUserIcon = () => {
    return L.divIcon({
        className: 'custom-user-pin',
        html: `
            <div style="
                background: #ef4444;
                width: 28px;
                height: 28px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                border: 3px solid white;
                box-shadow: 0 0 0 4px rgba(239,68,68,0.3), 0 3px 8px rgba(0,0,0,0.4);
            ">
                <div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
            </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14]
    });
};

interface MapProps {
    mosques: any[];
    height?: string;
    selectedMosqueId?: string | null;
    onSelectMosque?: (id: string) => void;
    autoCenter?: boolean;
}

function MapController({
    validCoords,
    userLoc,
    center,
    zoom,
    userClickedLocate,
    autoCenter,
}: {
    validCoords: [number, number][];
    userLoc: [number, number] | null;
    center: [number, number];
    zoom: number;
    userClickedLocate: boolean;
    autoCenter?: boolean;
}) {
    const map = useMap();

    useEffect(() => {
        // Invalidate size first, then fit bounds AFTER the map knows its true dimensions.
        // Running fitBounds before invalidateSize causes wrong bounds calculations
        // (especially when switching tabs), which can cut off mosques at the edges.
        const timer = setTimeout(() => {
            map.invalidateSize();

            // In autoCenter mode (Nearby view): always fly to user location
            if (autoCenter && userLoc) {
                map.setView(userLoc, 15, { animate: true });
                return;
            }

            if (userClickedLocate && userLoc) {
                map.setView(userLoc, 15, { animate: true });
                return;
            }

            if (validCoords.length === 1) {
                // Single mosque view (e.g. Mosque Details page)
                map.setView(validCoords[0], 16, { animate: true });
            } else if (validCoords.length > 1) {
                // Multiple mosques — fit all pins into view with padding
                const bounds = L.latLngBounds(validCoords);
                map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
            } else {
                // Default center if no valid mosque coordinates
                map.setView(center, zoom);
            }
        }, 200);

        return () => clearTimeout(timer);
    }, [map, validCoords, userLoc, center, zoom, userClickedLocate, autoCenter]);

    return null;
}

function FlyToMarker({
    selectedMosqueId,
    markerRefs,
}: {
    selectedMosqueId?: string | null;
    markerRefs: React.MutableRefObject<Record<string, L.Marker>>;
}) {
    const map = useMap();

    useEffect(() => {
        if (!selectedMosqueId) return;
        const marker = markerRefs.current[selectedMosqueId];
        if (!marker) return;
        const latlng = marker.getLatLng();
        map.flyTo(latlng, Math.max(map.getZoom(), 15), { animate: true, duration: 0.8 });
        // Delay popup slightly so flyTo animation has started
        setTimeout(() => marker.openPopup(), 400);
    }, [selectedMosqueId, map, markerRefs]);

    return null;
}

export default function MosqueMap({ mosques = [], height = '600px', selectedMosqueId, onSelectMosque, autoCenter }: MapProps) {
    const router = useRouter();
    const pathname = usePathname();

    // Prayagraj (Allahabad) Default Center Coordinates
    const PRAYAGRAJ_CENTER: [number, number] = [25.4358, 81.8463];
    const [center] = useState<[number, number]>(PRAYAGRAJ_CENTER);
    const [userLoc, setUserLoc] = useState<[number, number] | null>(null);
    const [userClickedLocate, setUserClickedLocate] = useState(false);
    const [openingMosque, setOpeningMosque] = useState<string | null>(null);

    useEffect(() => {
        setOpeningMosque(null);
    }, [pathname]);

    // Ref map to track marker instances by mosque id
    const markerRefs = useRef<Record<string, L.Marker>>({});

    // Memoize marker icons to avoid reinstantiating L.divIcon on every render
    const mosqueIcon = useMemo(() => createMosqueIcon(), []);
    const userIcon = useMemo(() => createUserIcon(), []);

    // Extract valid mosque coordinates & auto-correct swapped lat/lng — memoized
    // to prevent MapController's useEffect from re-firing on every render.
    const validMosques = useMemo(() => {
        return (mosques || []).map(m => {
            if (!m || m.latitude == null || m.longitude == null) return null;
            let lat = parseFloat(m.latitude);
            let lng = parseFloat(m.longitude);
            if (isNaN(lat) || isNaN(lng) || (lat === 0 && lng === 0)) return null;

            // Auto-correct if lat & lng were saved swapped in DB (e.g. lat=81.82, lng=25.42 -> lat=25.42, lng=81.82)
            if (Math.abs(lat) > 50 && Math.abs(lng) <= 50) {
                const temp = lat;
                lat = lng;
                lng = temp;
            }

            if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

            return { ...m, latitude: lat, longitude: lng };
        }).filter(Boolean) as any[];
    }, [mosques]);

    const validCoords: [number, number][] = useMemo(
        () => validMosques.map(m => [m.latitude, m.longitude] as [number, number]),
        [validMosques]
    );

    const locateUser = (explicitClick = false) => {
        if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    setUserLoc([latitude, longitude]);
                    if (explicitClick) {
                        setUserClickedLocate(true);
                    }
                },
                (error) => {
                    if (explicitClick) {
                        console.warn('Geolocation failed:', error.message);
                        alert('Could not retrieve your location. Please ensure location permissions are enabled.');
                    }
                }
            );
        } else if (explicitClick) {
            alert('Geolocation is not supported by your browser.');
        }
    };

    useEffect(() => {
        if (autoCenter) {
            // In Nearby mode: fetch location AND immediately center the map on it
            locateUser(true);
        } else {
            // Normal mode: fetch location silently in background (no auto-pan)
            locateUser(false);
        }
    }, []);

    // Initial center is first mosque coordinate or default Prayagraj center
    const initialCenter: [number, number] = validCoords.length > 0 ? validCoords[0] : PRAYAGRAJ_CENTER;

    return (
        <>
        <div style={{ position: 'relative', height, width: '100%', borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--border-color)', zIndex: 0 }}>
            <MapContainer center={initialCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapController
                    validCoords={validCoords}
                    userLoc={userLoc}
                    center={center}
                    zoom={13}
                    userClickedLocate={userClickedLocate}
                    autoCenter={autoCenter}
                />

                {userLoc && (
                    <Marker position={userLoc} icon={userIcon}>
                        <Popup>
                            <div style={{ padding: '4px', textAlign: 'center', fontWeight: 'bold' }}>
                                You are here
                            </div>
                        </Popup>
                    </Marker>
                )}

                <FlyToMarker selectedMosqueId={selectedMosqueId} markerRefs={markerRefs} />

                {validMosques.map((mosque) => (
                    <Marker
                        key={mosque.id}
                        position={[mosque.latitude, mosque.longitude]}
                        icon={mosqueIcon}
                        ref={(ref) => { if (ref) markerRefs.current[mosque.id] = ref; }}
                    >
                        <Popup>
                            <div style={{ padding: '8px', minWidth: '180px' }}>
                                <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '4px', color: '#1e293b' }}>{mosque.name}</h3>
                                {mosque.area && <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '6px' }}>📍 {mosque.area}</p>}
                                <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '10px', fontFamily: 'monospace', letterSpacing: '0.02em' }}>
                                    🗺 {mosque.latitude.toFixed(6)}, {mosque.longitude.toFixed(6)}
                                </p>
                                <button
                                    onClick={() => {
                                        setOpeningMosque(mosque.name || 'Mosque');
                                        router.push(`/mosques/${mosque.id}`);
                                    }}
                                    style={{
                                        background: '#047a55',
                                        color: 'white',
                                        padding: '8px 14px',
                                        borderRadius: '6px',
                                        cursor: 'pointer',
                                        border: 'none',
                                        width: '100%',
                                        fontWeight: 600,
                                        fontSize: '0.88rem'
                                    }}
                                >
                                    View Timings & Details
                                </button>
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>

            {validMosques.length === 0 && (
                <div style={{
                    position: 'absolute',
                    top: '20px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 1000,
                    background: 'rgba(15, 23, 42, 0.85)',
                    color: 'white',
                    padding: '8px 16px',
                    borderRadius: '20px',
                    fontSize: '0.88rem',
                    fontWeight: 500,
                    pointerEvents: 'none',
                    backdropFilter: 'blur(4px)'
                }}>
                    No mosque coordinates available for map view
                </div>
            )}

            {/* Locate Me Button */}
            <button
                onClick={(e) => {
                    e.preventDefault();
                    locateUser(true);
                }}
                title="Locate Me"
                style={{
                    position: 'absolute',
                    bottom: '20px',
                    right: '20px',
                    zIndex: 1000,
                    background: 'white',
                    border: '2px solid rgba(0,0,0,0.2)',
                    borderRadius: '8px',
                    width: '42px',
                    height: '42px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                    padding: '8px'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'white')}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#047a55" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="12" r="3" />
                </svg>
            </button>
        </div>
        {openingMosque && (
            <LoadingLogo label={`Opening ${openingMosque}...`} variant="overlay" />
        )}
        </>
    );
}


