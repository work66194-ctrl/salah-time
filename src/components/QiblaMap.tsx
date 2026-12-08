'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { KAABA_LAT, KAABA_LNG } from '@/lib/qiblaUtils';
import { Compass, ZoomIn, Globe } from 'lucide-react';
import styles from './QiblaMap.module.css';

interface QiblaMapProps {
    userLat: number;
    userLng: number;
    locationName: string;
    qiblaBearing: number;
    distanceKm: number;
}

// Custom Leaflet Icons using DivIcon
const createKaabaIcon = () => {
    return L.divIcon({
        className: 'custom-kaaba-pin',
        html: `
            <div style="
                background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
                width: 38px;
                height: 38px;
                border-radius: 8px;
                display: flex;
                align-items: center;
                justify-content: center;
                border: 2px solid #fbbf24;
                box-shadow: 0 4px 12px rgba(0,0,0,0.4);
                font-size: 20px;
            ">
                🕋
            </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
        popupAnchor: [0, -19]
    });
};

const createUserLocationIcon = () => {
    return L.divIcon({
        className: 'custom-user-location-pin',
        html: `
            <div style="
                background: #047A55;
                width: 32px;
                height: 32px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                border: 3px solid white;
                box-shadow: 0 0 0 4px rgba(4,122,85,0.3), 0 3px 8px rgba(0,0,0,0.4);
            ">
                <div style="width: 10px; height: 10px; background: white; border-radius: 50%;"></div>
            </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16]
    });
};

// Component to handle map view adjustment
function MapViewController({
    userPos,
    viewMode
}: {
    userPos: [number, number];
    viewMode: 'local' | 'world';
}) {
    const map = useMap();

    useEffect(() => {
        if (viewMode === 'world') {
            const bounds = L.latLngBounds([userPos, [KAABA_LAT, KAABA_LNG]]);
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 8 });
        } else {
            map.setView(userPos, 16);
        }
    }, [map, userPos, viewMode]);

    return null;
}

export default function QiblaMap({
    userLat,
    userLng,
    locationName,
    qiblaBearing,
    distanceKm
}: QiblaMapProps) {
    const [viewMode, setViewMode] = useState<'local' | 'world'>('world');
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const userPos = useMemo<[number, number]>(() => [userLat, userLng], [userLat, userLng]);
    const kaabaPos = useMemo<[number, number]>(() => [KAABA_LAT, KAABA_LNG], []);

    // Intermediate points along the great circle line for smoother geodesic visualization
    const polylinePositions = useMemo(() => {
        return [userPos, kaabaPos];
    }, [userPos, kaabaPos]);

    if (!isMounted) {
        return (
            <div
                className={styles.mapContainer}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-color)' }}
            >
                <span style={{ color: 'var(--text-muted)' }}>Loading Qibla Map...</span>
            </div>
        );
    }

    return (
        <div className={styles.mapContainer}>
            {/* Top Overlay Stats */}
            <div className={styles.mapOverlayCard}>
                <div className={styles.mapOverlayLeft}>
                    <div className={styles.mapOverlayTitle}>
                        <Compass size={16} color="#047A55" />
                        <span>Bearing: {qiblaBearing}°</span>
                    </div>
                    <div className={styles.mapOverlaySub}>
                        {locationName} ➔ Holy Kaaba ({distanceKm.toLocaleString()} km)
                    </div>
                </div>
            </div>

            {/* Bottom Controls */}
            <div className={styles.mapControls}>
                <button
                    type="button"
                    className={styles.controlBtn}
                    onClick={() => setViewMode((prev) => (prev === 'world' ? 'local' : 'world'))}
                >
                    {viewMode === 'world' ? (
                        <>
                            <ZoomIn size={14} /> Zoom to Street View
                        </>
                    ) : (
                        <>
                            <Globe size={14} /> View Entire Path to Makkah
                        </>
                    )}
                </button>
            </div>

            <MapContainer
                center={userPos}
                zoom={viewMode === 'world' ? 4 : 16}
                scrollWheelZoom={true}
                style={{ width: '100%', height: '100%' }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapViewController userPos={userPos} viewMode={viewMode} />

                {/* Direct Line to Kaaba */}
                <Polyline
                    positions={polylinePositions}
                    pathOptions={{
                        color: '#047A55',
                        weight: 4,
                        dashArray: '8, 6',
                        opacity: 0.85
                    }}
                />

                {/* User Location Marker */}
                <Marker position={userPos} icon={createUserLocationIcon()}>
                    <Popup>
                        <div style={{ padding: '4px' }}>
                            <strong>Your Location</strong>
                            <br />
                            {locationName}
                            <br />
                            <small>Qibla Direction: {qiblaBearing}°</small>
                        </div>
                    </Popup>
                </Marker>

                {/* Holy Kaaba Marker */}
                <Marker position={kaabaPos} icon={createKaabaIcon()}>
                    <Popup>
                        <div style={{ padding: '4px' }}>
                            <strong>🕋 Holy Kaaba (Al-Masjid Al-Haram)</strong>
                            <br />
                            Makkah Al-Mukarramah, Saudi Arabia
                        </div>
                    </Popup>
                </Marker>
            </MapContainer>
        </div>
    );
}
