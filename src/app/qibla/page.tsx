'use client';

import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Compass, Map as MapIcon, MapPin, Navigation, Search, X, Loader2, Sparkles, Shield, ChevronRight } from 'lucide-react';
import { getQiblaInfo, KAABA_LAT, KAABA_LNG } from '@/lib/qiblaUtils';
import QiblaCompass from '@/components/QiblaCompass';
import styles from './page.module.css';

// Dynamic import for Leaflet Map to avoid SSR errors
const QiblaMap = dynamic(() => import('@/components/QiblaMap'), {
    ssr: false,
    loading: () => (
        <div style={{ height: '420px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-color)', borderRadius: 'var(--border-radius)' }}>
            <Loader2 className="animate-spin" size={24} color="var(--primary-color)" />
        </div>
    )
});

// Global Default coordinates (Prayagraj)
const DEFAULT_LAT = 25.4358;
const DEFAULT_LON = 81.8464;

const POPULAR_GLOBAL_CITIES = [
    { name: 'Prayagraj (Allahabad)', country: 'India', lat: 25.4358, lng: 81.8464 },
    { name: 'Makkah (Mecca)', country: 'Saudi Arabia', lat: 21.4225, lng: 39.8262 },
    { name: 'Madinah (Medina)', country: 'Saudi Arabia', lat: 24.4672, lng: 39.6111 },
    { name: 'Dubai', country: 'United Arab Emirates', lat: 25.2048, lng: 55.2708 },
    { name: 'London', country: 'United Kingdom', lat: 51.5074, lng: -0.1278 },
    { name: 'New York', country: 'United States', lat: 40.7128, lng: -74.0060 },
    { name: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784 },
    { name: 'Karachi', country: 'Pakistan', lat: 24.8607, lng: 67.0011 },
    { name: 'Cairo', country: 'Egypt', lat: 30.0444, lng: 31.2357 },
    { name: 'Kuala Lumpur', country: 'Malaysia', lat: 3.1390, lng: 101.6869 },
    { name: 'Jakarta', country: 'Indonesia', lat: -6.2088, lng: 106.8456 },
    { name: 'Toronto', country: 'Canada', lat: 43.6532, lng: -79.3832 },
    { name: 'Delhi', country: 'India', lat: 28.6139, lng: 77.2090 },
    { name: 'Mumbai', country: 'India', lat: 19.0760, lng: 72.8777 }
];

export default function QiblaPage() {
    const [viewMode, setViewMode] = useState<'compass' | 'map'>('compass');
    const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>({ lat: DEFAULT_LAT, lng: DEFAULT_LON });
    const [locationName, setLocationName] = useState<string>('Prayagraj (Allahabad)');
    const [isLocating, setIsLocating] = useState<boolean>(false);

    // City search modal states
    const [isCityModalOpen, setIsCityModalOpen] = useState(false);
    const [citySearchQuery, setCitySearchQuery] = useState('');
    const [liveSearchResults, setLiveSearchResults] = useState<Array<{ id: string; name: string; state?: string; country: string; displayName: string; lat: number; lng: number }>>([]);
    const [searchingCities, setSearchingCities] = useState(false);

    // Live search query effect
    useEffect(() => {
        if (!citySearchQuery || citySearchQuery.trim().length < 2) {
            setLiveSearchResults([]);
            setSearchingCities(false);
            return;
        }

        setSearchingCities(true);
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/search-cities?q=${encodeURIComponent(citySearchQuery.trim())}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.success && Array.isArray(data.results)) {
                        setLiveSearchResults(data.results);
                    }
                }
            } catch (err) {
                console.error('Error searching cities:', err);
            } finally {
                setSearchingCities(false);
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [citySearchQuery]);

    // Request GPS Location
    const requestGpsLocation = () => {
        if ('geolocation' in navigator) {
            setIsLocating(true);
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const lat = pos.coords.latitude;
                    const lng = pos.coords.longitude;
                    setUserCoords({ lat, lng });

                    if (Math.abs(lat - DEFAULT_LAT) < 0.4 && Math.abs(lng - DEFAULT_LON) < 0.4) {
                        setLocationName('Prayagraj (Allahabad)');
                        setIsLocating(false);
                        return;
                    }

                    try {
                        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
                        if (res.ok) {
                            const data = await res.json();
                            const city = data.address?.city || data.address?.town || data.address?.municipality || data.address?.village || data.address?.state;
                            const country = data.address?.country;
                            if (city && country) {
                                setLocationName(`${city}, ${country}`);
                            } else if (city || country) {
                                setLocationName(city || country);
                            }
                        }
                    } catch {
                        setLocationName('Current GPS Location');
                    } finally {
                        setIsLocating(false);
                    }
                },
                () => {
                    setIsLocating(false);
                    // If GPS is denied, fallback to IP detection
                    detectIpLocation();
                },
                { enableHighAccuracy: true, timeout: 6000 }
            );
        } else {
            detectIpLocation();
        }
    };

    // Auto-detect IP location on initial load
    const detectIpLocation = async () => {
        try {
            const res = await fetch('/api/detect-location');
            if (res.ok) {
                const data = await res.json();
                if (data.success && data.latitude && data.longitude) {
                    setUserCoords({ lat: data.latitude, lng: data.longitude });
                    let disp = data.city;
                    if (disp.toLowerCase().includes('allahabad') || disp.toLowerCase().includes('prayagraj')) {
                        disp = 'Prayagraj (Allahabad)';
                    } else if (data.country && !disp.includes(data.country)) {
                        disp = `${disp}, ${data.country}`;
                    }
                    setLocationName(disp);
                }
            }
        } catch {
            // Keep default
        }
    };

    useEffect(() => {
        requestGpsLocation();
    }, []);

    // Calculate Qibla Metrics
    const qiblaInfo = useMemo(() => {
        return getQiblaInfo(userCoords.lat, userCoords.lng);
    }, [userCoords.lat, userCoords.lng]);

    const handleSelectCity = (c: { name: string; country: string; lat: number; lng: number }) => {
        setUserCoords({ lat: c.lat, lng: c.lng });
        setLocationName(c.country ? `${c.name}, ${c.country}` : c.name);
        setIsCityModalOpen(false);
    };

    const filteredPopularCities = POPULAR_GLOBAL_CITIES.filter(
        (c) =>
            c.name.toLowerCase().includes(citySearchQuery.toLowerCase()) ||
            c.country.toLowerCase().includes(citySearchQuery.toLowerCase())
    );

    return (
        <main className={styles.qiblaContainer}>
            {/* Header */}
            <div className={styles.headerSection}>
                <h1 className={styles.title}>
                    <Compass size={32} color="#047A55" />
                    Qibla Direction
                </h1>
                <p className={styles.subtitle}>
                    Accurate real-time Kaaba compass & geodesic path finder
                </p>
            </div>

            {/* Location Selector Bar */}
            <div className={styles.locationBar}>
                <button
                    type="button"
                    onClick={() => {
                        setCitySearchQuery('');
                        setLiveSearchResults([]);
                        setIsCityModalOpen(true);
                    }}
                    className={styles.locationBadge}
                    title="Click to search any city worldwide"
                >
                    <MapPin size={16} color="#047A55" />
                    <span>{locationName}</span>
                </button>

                <button
                    type="button"
                    onClick={requestGpsLocation}
                    disabled={isLocating}
                    className={styles.locateGpsBtn}
                    title="Get current GPS coordinates"
                >
                    {isLocating ? (
                        <>
                            <Loader2 className="animate-spin" size={14} /> Locating...
                        </>
                    ) : (
                        <>
                            <Navigation size={14} /> GPS
                        </>
                    )}
                </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className={styles.modeTabs}>
                <button
                    type="button"
                    className={`${styles.tabBtn} ${viewMode === 'compass' ? styles.tabBtnActive : ''}`}
                    onClick={() => setViewMode('compass')}
                >
                    <Compass size={18} /> Live Compass
                </button>
                <button
                    type="button"
                    className={`${styles.tabBtn} ${viewMode === 'map' ? styles.tabBtnActive : ''}`}
                    onClick={() => setViewMode('map')}
                >
                    <MapIcon size={18} /> Interactive Map
                </button>
            </div>

            {/* Main Interactive Display Area */}
            {viewMode === 'compass' ? (
                <QiblaCompass
                    qiblaBearing={qiblaInfo.bearing}
                    cardinal={qiblaInfo.cardinal}
                    distanceKm={qiblaInfo.distanceKm}
                    locationName={locationName}
                    lat={userCoords.lat}
                    lng={userCoords.lng}
                />
            ) : (
                <QiblaMap
                    userLat={userCoords.lat}
                    userLng={userCoords.lng}
                    locationName={locationName}
                    qiblaBearing={qiblaInfo.bearing}
                    distanceKm={qiblaInfo.distanceKm}
                />
            )}

            {/* Key Qibla Statistics */}
            <div className={styles.metricsGrid}>
                <div className={styles.metricCard}>
                    <div className={styles.metricLabel}>
                        <Compass size={14} /> Qibla Angle
                    </div>
                    <div className={styles.metricValue}>
                        {qiblaInfo.bearing}° <span style={{ fontSize: '1rem', color: 'var(--primary-color-light)' }}>{qiblaInfo.cardinal}</span>
                    </div>
                    <div className={styles.metricSub}>Degrees clockwise from True North</div>
                </div>

                <div className={styles.metricCard}>
                    <div className={styles.metricLabel}>
                        <Navigation size={14} /> Distance to Kaaba
                    </div>
                    <div className={styles.metricValue}>
                        {qiblaInfo.distanceKm.toLocaleString()} <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>km</span>
                    </div>
                    <div className={styles.metricSub}>({qiblaInfo.distanceMiles.toLocaleString()} miles away)</div>
                </div>
            </div>

            {/* Quranic Verse Inspiration Card */}
            <div className={styles.verseCard}>
                <div className={styles.arabicVerse}>
                    فَوَلِّ وَجْهَكَ شَطْرَ الْمَسْجِدِ الْحَرَامِ ۚ وَحَيْثُ مَا كُنتُمْ فَوَلُّوا وُجُوهَكُمْ شَطْرَهُ
                </div>
                <div className={styles.verseTranslation}>
                    &ldquo;So turn your face toward al-Masjid al-Haram. And wherever you [believers] are, turn your faces toward it [in prayer].&rdquo;
                </div>
                <div className={styles.verseRef}>Surah Al-Baqarah (2:144)</div>
            </div>

            {/* City Search Modal */}
            {isCityModalOpen && (
                <div className={styles.modalOverlay} onClick={() => setIsCityModalOpen(false)}>
                    <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Select City / Location</h3>
                            <button
                                type="button"
                                onClick={() => setIsCityModalOpen(false)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className={styles.modalBody}>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type="text"
                                    placeholder="Search any city or country..."
                                    value={citySearchQuery}
                                    onChange={(e) => setCitySearchQuery(e.target.value)}
                                    className={styles.searchInput}
                                    autoFocus
                                />
                                {searchingCities && (
                                    <div style={{ position: 'absolute', right: '12px', top: '12px' }}>
                                        <Loader2 className="animate-spin" size={16} color="var(--primary-color)" />
                                    </div>
                                )}
                            </div>

                            <div className={styles.cityList}>
                                {liveSearchResults.length > 0 ? (
                                    liveSearchResults.map((city) => (
                                        <button
                                            key={city.id}
                                            type="button"
                                            className={styles.cityItem}
                                            onClick={() =>
                                                handleSelectCity({
                                                    name: city.name,
                                                    country: city.country,
                                                    lat: city.lat,
                                                    lng: city.lng
                                                })
                                            }
                                        >
                                            <span>
                                                <strong>{city.name}</strong>
                                                {city.state ? `, ${city.state}` : ''}, {city.country}
                                            </span>
                                            <ChevronRight size={14} color="var(--text-muted)" />
                                        </button>
                                    ))
                                ) : searchingCities ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                        <Loader2 className="animate-spin" size={16} color="var(--primary-color-light)" />
                                        <span>Searching cities...</span>
                                    </div>
                                ) : citySearchQuery.trim().length >= 2 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                                        No cities found matching &quot;{citySearchQuery}&quot;
                                    </div>
                                ) : (
                                    filteredPopularCities.map((city) => (
                                        <button
                                            key={`${city.name}-${city.country}`}
                                            type="button"
                                            className={styles.cityItem}
                                            onClick={() => handleSelectCity(city)}
                                        >
                                            <span>
                                                <strong>{city.name}</strong>, {city.country}
                                            </span>
                                            <ChevronRight size={14} color="var(--text-muted)" />
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
