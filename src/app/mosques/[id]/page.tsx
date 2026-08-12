'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ChevronLeft, MapPin, Droplets, Wind, ParkingCircle, Accessibility, Users, BookOpen, Clock, Calendar, Edit2, X, CheckCircle, Navigation, Share2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { format12Hour } from '@/lib/utils';
import { submitTimeSuggestion } from '@/app/actions/suggestTime';
import styles from './page.module.css';

const MosqueMap = dynamic(() => import('@/components/Map'), { ssr: false, loading: () => <div style={{ height: 200, background: 'var(--surface-color)' }}></div> });

export default function MosqueDetail({ params }: { params: Promise<{ id: string }> }) {
    const router = useRouter();
    const { id } = use(params);

    const [mosque, setMosque] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    // Suggestion Modal State
    const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);
    const [suggestField, setSuggestField] = useState({ name: '', key: '', currentLine: '' });
    const [suggestedTime, setSuggestedTime] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);

    const openSuggestModal = (prayerName: string, fieldKey: string, currentTime: string) => {
        setSuggestField({ name: prayerName, key: fieldKey, currentLine: currentTime || '--:--' });
        setSuggestedTime(currentTime || '');
        setSubmitSuccess(false);
        setIsSuggestModalOpen(true);
    };

    const handleSuggestSubmit = async () => {
        if (!suggestedTime) return;
        setIsSubmitting(true);
        const res = await submitTimeSuggestion(mosque.id, suggestField.key, suggestedTime);
        setIsSubmitting(false);
        if (res.success) {
            setSubmitSuccess(true);
            setTimeout(() => setIsSuggestModalOpen(false), 2500);
        } else {
            alert('Failed to submit suggestion: ' + res.error);
        }
    };

    const handleShare = async () => {
        const shareData = {
            title: `${mosque.name} - Salah Time`,
            text: `View prayer timings and details for ${mosque.name} in ${mosque.area || 'Prayagraj'}.`,
            url: window.location.href,
        };

        if (navigator.share && navigator.canShare(shareData)) {
            try {
                await navigator.share(shareData);
            } catch (err) {
                console.error('Error sharing:', err);
            }
        } else {
            // Fallback for desktop/unsupported browsers
            navigator.clipboard.writeText(window.location.href);
            alert('Link copied to clipboard!');
        }
    };

    const handleDirections = () => {
        const query = mosque.latitude && mosque.longitude
            ? `${mosque.latitude},${mosque.longitude}`
            : encodeURIComponent(`${mosque.name} ${mosque.area || ''} Prayagraj`);
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${query}`;
        window.open(mapsUrl, '_blank');
    };

    useEffect(() => {
        async function fetchMosque() {
            const { data, error } = await supabase
                .from('mosques')
                .select(`
          *,
          facilities (*),
          prayers (*)
        `)
                .eq('id', id)
                .single();

            if (!error && data) {
                setMosque({
                    ...data,
                    facilities: Array.isArray(data.facilities) ? (data.facilities[0] || {}) : (data.facilities || {}),
                    prayers: Array.isArray(data.prayers) ? (data.prayers[0] || {}) : (data.prayers || {})
                });
            }
            setLoading(false);
        }
        fetchMosque();
    }, [id]);

    if (loading) return <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Loading Mosque Details...</div>;
    if (!mosque) return <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Mosque not found</div>;

    const PRAYERS = [
        { name: 'Fajr', adhan: mosque.prayers?.fajr_adhan, iqamah: mosque.prayers?.fajr_iqamah, adhanKey: 'fajr_adhan', iqamahKey: 'fajr_iqamah' },
        { name: 'Dhuhr', adhan: mosque.prayers?.dhuhr_adhan, iqamah: mosque.prayers?.dhuhr_iqamah, adhanKey: 'dhuhr_adhan', iqamahKey: 'dhuhr_iqamah' },
        { name: 'Asr', adhan: mosque.prayers?.asr_adhan, iqamah: mosque.prayers?.asr_iqamah, adhanKey: 'asr_adhan', iqamahKey: 'asr_iqamah' },
        { name: 'Maghrib', adhan: mosque.prayers?.maghrib_adhan, iqamah: mosque.prayers?.maghrib_iqamah, adhanKey: 'maghrib_adhan', iqamahKey: 'maghrib_iqamah' },
        { name: 'Isha', adhan: mosque.prayers?.isha_adhan, iqamah: mosque.prayers?.isha_iqamah, adhanKey: 'isha_adhan', iqamahKey: 'isha_iqamah' },
    ];

    return (
        <main className={styles.container}>
            <button className={styles.backBtn} onClick={() => router.back()} aria-label="Go back">
                <ChevronLeft size={24} />
            </button>

            {/* Mini Map Header */}
            <div className={styles.mapHeader}>
                <MosqueMap mosques={[mosque]} height="100%" />
            </div>

            <div className={styles.headerContent}>
                <h1 className={styles.title}>{mosque.name}</h1>
                <div className={styles.address}>
                    <MapPin size={18} style={{ flexShrink: 0, marginTop: 2, color: 'var(--primary-color-light)' }} />
                    <span>{mosque.address || mosque.area || 'Prayagraj (Allahabad)'}</span>
                </div>

                {/* Quick Actions */}
                <div className={styles.actionRow}>
                    <button onClick={handleDirections} className={styles.actionBtn} aria-label="Get Directions via Google Maps">
                        <Navigation size={18} />
                        Get Directions
                    </button>
                    <button onClick={handleShare} className={styles.actionBtn} aria-label="Share Link">
                        <Share2 size={18} />
                        Share Mosque
                    </button>
                </div>

                {/* Facilities */}
                <div className={styles.facilitiesGrid}>
                    {mosque.facilities?.has_wudu_area && <div className={styles.facilityBadge}><Droplets size={16} /> Wudu Area</div>}
                    {mosque.facilities?.has_womens_area && <div className={styles.facilityBadge}><Users size={16} /> Women's Section</div>}
                    {mosque.facilities?.has_ac && <div className={styles.facilityBadge}><Wind size={16} /> Air Conditioned</div>}
                    {mosque.facilities?.has_parking && <div className={styles.facilityBadge}><ParkingCircle size={16} /> Parking Space</div>}
                    {mosque.facilities?.has_wheelchair_access && <div className={styles.facilityBadge}><Accessibility size={16} /> Wheelchair Access</div>}
                    {mosque.facilities?.has_library && <div className={styles.facilityBadge}><BookOpen size={16} /> Islamic Library</div>}
                </div>
            </div>

            <div className={styles.section}>
                <h2 className={styles.sectionTitle}><Clock size={20} color="var(--primary-color-light)" /> Congregation Timetable</h2>
                <div className={styles.timetable}>
                    <div className={styles.tableHeader}>
                        <div>Prayer</div>
                        <div>Adhan</div>
                        <div>Jamat Time</div>
                    </div>
                    {PRAYERS.map(p => (
                        <div key={p.name} className={styles.tableRow}>
                            <div className={styles.prayerName}>{p.name}</div>
                            <div className={styles.timeCol} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                {format12Hour(p.adhan)}
                                <button className={styles.editBtn} onClick={() => openSuggestModal(`${p.name} Adhan`, p.adhanKey, p.adhan)} title={`Suggest change for ${p.name} Adhan`}>
                                    <Edit2 size={14} />
                                </button>
                            </div>
                            <div className={styles.iqamahCol} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                {format12Hour(p.iqamah)}
                                <button className={styles.editBtn} onClick={() => openSuggestModal(`${p.name} Jamat`, p.iqamahKey, p.iqamah)} title={`Suggest change for ${p.name} Jamat`}>
                                    <Edit2 size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className={styles.section}>
                {/* Jumu'ah Section */}
                {mosque.prayers?.jumuah_iqamah && (
                    <div className={styles.specialCard}>
                        <h3><Calendar size={18} /> Jumu'ah (Friday Congregation)</h3>
                        {mosque.prayers.jumuah_khutbah && (
                            <div className={styles.specialRow}>
                                <span>Khutbah Starts</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <strong>{format12Hour(mosque.prayers.jumuah_khutbah)}</strong>
                                    <button className={styles.editBtn} onClick={() => openSuggestModal("Jumu'ah Khutbah", "jumuah_khutbah", mosque.prayers.jumuah_khutbah)}>
                                        <Edit2 size={14} />
                                    </button>
                                </div>
                            </div>
                        )}
                        <div className={styles.specialRow}>
                            <span>Jamat Time</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <strong>{format12Hour(mosque.prayers.jumuah_iqamah)}</strong>
                                <button className={styles.editBtn} onClick={() => openSuggestModal("Jumu'ah Jamat", "jumuah_iqamah", mosque.prayers.jumuah_iqamah)}>
                                    <Edit2 size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Suggestion Modal overlay */}
            {isSuggestModalOpen && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalCard}>
                        <button onClick={() => setIsSuggestModalOpen(false)} className={styles.modalCloseBtn} aria-label="Close modal">
                            <X size={20} />
                        </button>

                        {submitSuccess ? (
                            <div className={styles.successBox}>
                                <CheckCircle size={48} color="var(--primary-color-light)" style={{ margin: '0 auto 16px' }} />
                                <h3>Suggestion Submitted!</h3>
                                <p>Jazakallah Khair. An admin will review your suggested time.</p>
                            </div>
                        ) : (
                            <>
                                <h3 className={styles.modalTitle}>Suggest Time Change</h3>
                                <p className={styles.modalSubtitle}>
                                    Know a more accurate time for <strong>{suggestField.name}</strong>? Suggest an edit to help the community.
                                </p>

                                <div className={styles.formGroup}>
                                    <label className={styles.formLabel}>Current Time</label>
                                    <div className={styles.timeDisplayBox}>
                                        {format12Hour(suggestField.currentLine)}
                                    </div>
                                </div>

                                <div className={styles.formGroup} style={{ marginBottom: 24 }}>
                                    <label className={styles.formLabel}>Suggested Time</label>
                                    <input
                                        type="time"
                                        value={suggestedTime}
                                        onChange={(e) => setSuggestedTime(e.target.value)}
                                        className={styles.timeInput}
                                    />
                                </div>

                                <button
                                    onClick={handleSuggestSubmit}
                                    disabled={isSubmitting || !suggestedTime}
                                    className="btn-primary"
                                    style={{ width: '100%', padding: '12px' }}
                                >
                                    {isSubmitting ? 'Submitting...' : 'Submit Suggestion'}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

        </main>
    );
}
