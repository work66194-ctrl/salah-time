'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Search, Map as MapIcon, List as ListIcon, MapPin, Droplets, Wind, ParkingCircle, Accessibility, ExternalLink, ChevronRight, Users, BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getApprovedMosques } from '@/app/actions/getApprovedMosques';
import { getUpcomingPrayer, format12Hour } from '@/lib/utils';
import styles from './page.module.css';

// Dynamically import the map to avoid SSR issues with Leaflet
const MosqueMap = dynamic(() => import('@/components/Map'), {
    ssr: false,
    loading: () => <div className={styles.mapLoading}>Loading Interactive Map...</div>
});

export default function MosqueDirectory() {
    const router = useRouter();
    const [view, setView] = useState<'list' | 'map'>('list');
    const [searchQuery, setSearchQuery] = useState('');
    const [mosques, setMosques] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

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

    const filteredMosques = mosques.filter(m =>
        (m.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.area || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <main className={styles.container}>
            <header className={styles.header}>
                <h1 className={styles.title}>Mosques in Prayagraj (Allahabad)</h1>
                <p className={styles.subtitle}>Discover local Masjids, view accurate Jamat timetables, and find directions.</p>
            </header>

            <div className={styles.controlsGroup}>
                <div className={styles.searchBar}>
                    <Search className={styles.searchIcon} size={20} />
                    <input
                        type="text"
                        placeholder="Search by mosque name or area (e.g. Chowk, Civil Lines)..."
                        className={styles.searchInput}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label="Search mosques"
                    />
                </div>

                <div className={styles.viewToggle} role="group" aria-label="Toggle directory view">
                    <button
                        className={`${styles.toggleBtn} ${view === 'list' ? styles.active : ''}`}
                        onClick={() => setView('list')}
                    >
                        <ListIcon size={18} /> List View
                    </button>
                    <button
                        className={`${styles.toggleBtn} ${view === 'map' ? styles.active : ''}`}
                        onClick={() => setView('map')}
                    >
                        <MapIcon size={18} /> Map View
                    </button>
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

                            return (
                                <div
                                    key={mosque.id}
                                    className={styles.mosqueCard}
                                    onClick={() => router.push(`/mosques/${mosque.id}`)}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => { if (e.key === 'Enter') router.push(`/mosques/${mosque.id}`); }}
                                >
                                    <div className={styles.mosqueMainInfo}>
                                        <div className={styles.nameHeader}>
                                            <h2 className={styles.mosqueName}>{mosque.name}</h2>
                                            <ChevronRight className={styles.arrowIcon} size={20} />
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
        </main>
    );
}

