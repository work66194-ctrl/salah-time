'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Search, Map as MapIcon, List as ListIcon, MapPin, Droplets, Wind, ParkingCircle, Accessibility, ExternalLink, ChevronRight, Users, LayoutTemplate, Navigation2, Camera, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getApprovedMosques } from '@/app/actions/getApprovedMosques';
import { getUpcomingPrayer, format12Hour } from '@/lib/utils';
import ScanClockBoardModal from '@/components/ScanClockBoardModal';
import LoadingLogo from '@/components/LoadingLogo';
import styles from './page.module.css';

// Dynamically import the map to avoid SSR issues with Leaflet
const MosqueMap = dynamic(() => import('@/components/Map'), {
    ssr: false,
    loading: () => <div className={styles.mapLoading}>Loading Interactive Map...</div>
});

export default function MosqueDirectory() {
    const router = useRouter();
    const pathname = usePathname();
    const [view, setView] = useState<'list' | 'map' | 'split' | 'nearby'>('list');
    const [searchQuery, setSearchQuery] = useState('');
    const [mosques, setMosques] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedMosqueId, setSelectedMosqueId] = useState<string | null>(null);
    const [nearbyState, setNearbyState] = useState<'idle' | 'loading' | 'ready' | 'denied' | 'unsupported'>('idle');
    const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
    const [isScanModalOpen, setIsScanModalOpen] = useState(false);
    const [navigatingMosque, setNavigatingMosque] = useState<{ id: string; name: string } | null>(null);

    useEffect(() => {
        setNavigatingMosque(null);
    }, [pathname]);

    useEffect(() => {
        const handlePageShow = () => setNavigatingMosque(null);
        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, []);

    const handleOpenMosque = (mosque: { id: string; name: string }) => {
        setNavigatingMosque({ id: mosque.id, name: mosque.name });
        router.push(`/mosques/${mosque.id}`);
    };

    useEffect(() => {
        async function fetchMosques() {
            const result = await getApprovedMosques();
            if (result.data) {
                setMosques(result.data);
            }
            setLoading(false);
        }
        fetchMosques();
    }, []);

    const filteredMosques = mosques.filter(m => {
        const q = searchQuery.toLowerCase().trim();
        if (!q) return true;
        return (
            (m.name || '').toLowerCase().includes(q) ||
            (m.area || '').toLowerCase().includes(q) ||
            (m.city || '').toLowerCase().includes(q) ||
            (m.country || '').toLowerCase().includes(q) ||
            (m.address || '').toLowerCase().includes(q)
        );
    });

    const requestNearbyLocation = () => {
        if (!('geolocation' in navigator)) {
            setNearbyState('unsupported');
            return;
        }
        setNearbyState('loading');
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                setNearbyState('ready');
            },
            () => setNearbyState('denied'),
            { timeout: 10000 }
        );
    };

    const handleNearbyClick = () => {
        setView('nearby');
        if (nearbyState === 'idle') requestNearbyLocation();
    };

    return (
        <main className={styles.container}>
            <header className={styles.header}>
                <h1 className={styles.title}>Mosque Directory Worldwide</h1>
                <p className={styles.subtitle}>Discover local Masjids worldwide, view accurate Jamat timetables, and find directions.</p>
            </header>

            <div className={styles.controlsGroup}>
                <div className={styles.searchBar}>
                    <Search className={styles.searchIcon} size={20} />
                    <input
                        type="text"
                        placeholder="Search by mosque name, area, city, or country..."
                        className={styles.searchInput}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label="Search mosques"
                    />
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                        className="btn-primary"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 16px',
                            fontSize: '0.9rem',
                            borderRadius: '12px',
                            boxShadow: 'var(--shadow-sm)'
                        }}
                        onClick={() => setIsScanModalOpen(true)}
                    >
                        <Camera size={18} /> Scan Clock Board
                    </button>

                    <div className={styles.viewToggle} role="group" aria-label="Toggle directory view">
                        <button
                            className={`${styles.toggleBtn} ${view === 'list' ? styles.active : ''}`}
                            onClick={() => setView('list')}
                        >
                            <ListIcon size={18} /> List
                        </button>
                        <button
                            className={`${styles.toggleBtn} ${view === 'map' ? styles.active : ''}`}
                            onClick={() => setView('map')}
                        >
                            <MapIcon size={18} /> Map
                        </button>
                        <button
                            className={`${styles.toggleBtn} ${view === 'split' ? styles.active : ''}`}
                            onClick={() => setView('split')}
                        >
                            <LayoutTemplate size={18} /> Split
                        </button>
                        <button
                            className={`${styles.toggleBtn} ${view === 'nearby' ? styles.active : ''}`}
                            onClick={handleNearbyClick}
                        >
                            <Navigation2 size={18} /> Nearby
                        </button>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className={styles.skeletonGrid}>
                    {[1, 2, 3].map((n) => (
                        <div key={n} className={styles.mosqueCardSkeleton}>
                            <div className="skeleton" style={{ width: '60%', height: 24, marginBottom: 12 }} />
                            <div className="skeleton" style={{ width: '40%', height: 16, marginBottom: 16 }} />
                            <div className="skeleton" style={{ width: '80%', height: 20 }} />
                        </div>
                    ))}
                </div>
            ) : view === 'split' ? (
                <div className={styles.splitLayout}>
                    {/* Split Sidebar */}
                    <div className={styles.splitSidebar}>
                        {filteredMosques.length === 0 ? (
                            <div className={styles.emptyState}>
                                <h3>No mosques found{searchQuery ? ` matching "${searchQuery}"` : ''}</h3>
                                <p>Try searching for another area or check your spelling.</p>
                            </div>
                        ) : (
                            filteredMosques.map((mosque) => {
                                const PRAYERS_ARR = [
                                    { name: 'Fajr', adhan: mosque.prayers?.fajr_adhan, iqamah: mosque.prayers?.fajr_iqamah },
                                    { name: 'Dhuhr', adhan: mosque.prayers?.dhuhr_adhan, iqamah: mosque.prayers?.dhuhr_iqamah },
                                    { name: 'Asr', adhan: mosque.prayers?.asr_adhan, iqamah: mosque.prayers?.asr_iqamah },
                                    { name: 'Maghrib', adhan: mosque.prayers?.maghrib_adhan, iqamah: mosque.prayers?.maghrib_iqamah },
                                    { name: 'Isha', adhan: mosque.prayers?.isha_adhan, iqamah: mosque.prayers?.isha_iqamah },
                                ];
                                const upcoming = getUpcomingPrayer(PRAYERS_ARR, new Date());
                                const mapQuery = mosque.latitude && mosque.longitude
                                    ? `${mosque.latitude},${mosque.longitude}`
                                    : encodeURIComponent(`${mosque.name} ${mosque.area || ''} Prayagraj`);
                                const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`;
                                const isSelected = selectedMosqueId === mosque.id;

                                return (
                                    <div
                                        key={mosque.id}
                                        className={`${styles.splitCard} ${isSelected ? styles.splitCardSelected : ''}`}
                                        onClick={() => setSelectedMosqueId(mosque.id)}
                                        role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => { if (e.key === 'Enter') setSelectedMosqueId(mosque.id); }}
                                    >
                                        <div className={styles.splitCardTop}>
                                            <div>
                                                <h3 className={styles.splitCardName}>{mosque.name}</h3>
                                                {mosque.area && (
                                                    <div className={styles.splitCardArea}>
                                                        <MapPin size={12} color="var(--primary-color-light)" />
                                                        {mosque.area}
                                                    </div>
                                                )}
                                            </div>
                                            {upcoming && (
                                                <div className={styles.splitTimeBadge}>
                                                    <span className={styles.splitBadgeLabel}>Next</span>
                                                    <span className={styles.splitBadgePrayer}>{upcoming.name}</span>
                                                    <span className={styles.splitBadgeTime}>{format12Hour(upcoming.time)}</span>
                                                </div>
                                            )}
                                        </div>
                                        <a
                                            href={mapsUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={styles.splitMapsBtn}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <ExternalLink size={13} /> Get Directions
                                        </a>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Split Map */}
                    <div className={styles.splitMapPane}>
                        <MosqueMap
                            mosques={filteredMosques}
                            height="100%"
                            selectedMosqueId={selectedMosqueId}
                            onSelectMosque={setSelectedMosqueId}
                        />
                    </div>
                </div>
            ) : view === 'nearby' ? (
                <div className={styles.nearbyContainer}>
                    {nearbyState === 'loading' && (
                        <div className={styles.nearbyState}>
                            <div className={styles.nearbySpinner} />
                            <p className={styles.nearbyStateTitle}>Getting your location…</p>
                            <p className={styles.nearbyStateDesc}>Please allow location access when prompted.</p>
                        </div>
                    )}
                    {nearbyState === 'denied' && (
                        <div className={styles.nearbyState}>
                            <span className={styles.nearbyStateIcon}>🔒</span>
                            <p className={styles.nearbyStateTitle}>Location access denied</p>
                            <p className={styles.nearbyStateDesc}>Please enable location permissions in your browser settings, then try again.</p>
                            <button className={styles.nearbyRetryBtn} onClick={requestNearbyLocation}>
                                Try Again
                            </button>
                        </div>
                    )}
                    {nearbyState === 'unsupported' && (
                        <div className={styles.nearbyState}>
                            <span className={styles.nearbyStateIcon}>⚠️</span>
                            <p className={styles.nearbyStateTitle}>Geolocation not supported</p>
                            <p className={styles.nearbyStateDesc}>Your browser does not support location services.</p>
                        </div>
                    )}
                    {nearbyState === 'ready' && userCoords && (() => {
                        const { lat, lng } = userCoords;
                        const gmapsUrl = `https://www.google.com/maps/search/mosque/@${lat},${lng},15z`;
                        return (
                            <>
                                <div className={styles.nearbyHeader}>
                                    <div className={styles.nearbyInfo}>
                                        <Navigation2 size={16} color="var(--primary-color-light)" />
                                        <span>Centered on your location — mosques from our directory shown as pins</span>
                                    </div>
                                    <a
                                        href={gmapsUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.nearbyOpenBtn}
                                    >
                                        <ExternalLink size={14} /> Live on Google Maps
                                    </a>
                                </div>
                                <div className={styles.nearbyMapWrap}>
                                    <MosqueMap
                                        mosques={mosques}
                                        height="100%"
                                        autoCenter={true}
                                    />
                                </div>
                            </>
                        );
                    })()}
                </div>
            ) : view === 'map' ? (
                <MosqueMap mosques={filteredMosques} />
            ) : (
                <div className={styles.mosqueList}>
                    {filteredMosques.length === 0 ? (
                        <div className={styles.emptyState}>
                            <h3>No mosques found matching "{searchQuery}"</h3>
                            <p>Try searching for another area or check your spelling.</p>
                        </div>
                    ) : (
                        filteredMosques.map((mosque) => {
                            // Calculate next prayer dynamically
                            const PRAYERS_ARR = [
                                { name: 'Fajr', adhan: mosque.prayers?.fajr_adhan, iqamah: mosque.prayers?.fajr_iqamah },
                                { name: 'Dhuhr', adhan: mosque.prayers?.dhuhr_adhan, iqamah: mosque.prayers?.dhuhr_iqamah },
                                { name: 'Asr', adhan: mosque.prayers?.asr_adhan, iqamah: mosque.prayers?.asr_iqamah },
                                { name: 'Maghrib', adhan: mosque.prayers?.maghrib_adhan, iqamah: mosque.prayers?.maghrib_iqamah },
                                { name: 'Isha', adhan: mosque.prayers?.isha_adhan, iqamah: mosque.prayers?.isha_iqamah },
                            ];
                            const upcoming = getUpcomingPrayer(PRAYERS_ARR, new Date());

                            const mapQuery = mosque.latitude && mosque.longitude
                                ? `${mosque.latitude},${mosque.longitude}`
                                : encodeURIComponent(`${mosque.name} ${mosque.area || ''} Prayagraj`);
                            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

                            const isOpening = navigatingMosque?.id === mosque.id;

                            return (
                                <div
                                    key={mosque.id}
                                    className={`${styles.mosqueCard} ${isOpening ? styles.mosqueCardLoading : ''}`}
                                    onClick={() => handleOpenMosque(mosque)}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleOpenMosque(mosque); } }}
                                >
                                    <div className={styles.mosqueMainInfo}>
                                        <div className={styles.nameHeader}>
                                            <h2 className={styles.mosqueName}>{mosque.name}</h2>
                                            {isOpening ? (
                                                <span className={styles.cardMiniLoader} aria-hidden="true" />
                                            ) : (
                                                <ChevronRight className={styles.arrowIcon} size={20} />
                                            )}
                                        </div>
                                        {mosque.area && (
                                            <div className={styles.mosqueArea}>
                                                <MapPin size={14} color="var(--primary-color-light)" /> {mosque.area}
                                            </div>
                                        )}

                                        <div className={styles.facilitiesIcons}>
                                            {mosque.facilities?.has_wudu_area && (
                                                <span className={styles.facilityPill} title="Wudu Area Available">
                                                    <Droplets size={14} /> Wudu
                                                </span>
                                            )}
                                            {mosque.facilities?.has_ac && (
                                                <span className={styles.facilityPill} title="Air Conditioned">
                                                    <Wind size={14} /> AC
                                                </span>
                                            )}
                                            {mosque.facilities?.has_parking && (
                                                <span className={styles.facilityPill} title="Parking Available">
                                                    <ParkingCircle size={14} /> Parking
                                                </span>
                                            )}
                                            {mosque.facilities?.has_womens_area && (
                                                <span className={styles.facilityPill} title="Women's Section Available">
                                                    <Users size={14} /> Women's Area
                                                </span>
                                            )}
                                            {mosque.facilities?.has_wheelchair_access && (
                                                <span className={styles.facilityPill} title="Wheelchair Accessible">
                                                    <Accessibility size={14} /> Accessible
                                                </span>
                                            )}
                                        </div>

                                        <a
                                            href={mapsUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={styles.mapLink}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <ExternalLink size={14} /> Google Maps
                                        </a>
                                    </div>

                                    {upcoming && (
                                        <div className={styles.nextPrayerMini}>
                                            <div className={styles.npLabel}>Next Jamat</div>
                                            <div className={styles.npPrayerName}>{upcoming.name}</div>
                                            <div className={styles.npTime}>{format12Hour(upcoming.time)}</div>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            )}

            <ScanClockBoardModal
                isOpen={isScanModalOpen}
                onClose={() => setIsScanModalOpen(false)}
            />

            {navigatingMosque && (
                <LoadingLogo
                    label={`Opening ${navigatingMosque.name}...`}
                    variant="overlay"
                />
            )}
        </main>
    );
}

