'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
    Save, LogOut, Clock, Layers, Calendar, CheckCircle, AlertCircle,
    ClipboardList, Trash2, Check, X, MapPin, Sparkles, Loader2,
    Link as LinkIcon, Plus, Search, Shield, Building2, ExternalLink
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getPendingMosques, approveMosque, rejectMosque } from '@/app/actions/approveMosque';
import { deleteMosque } from '@/app/actions/deleteMosque';
import { getPendingSuggestions, approveSuggestion, rejectSuggestion } from '@/app/actions/manageSuggestions';
import { updateMosqueDetails } from '@/app/actions/updateMosqueDetails';
import { getApprovedMosques } from '@/app/actions/getApprovedMosques';
import { createAdminMosque, CreateAdminMosqueInput } from '@/app/actions/createAdminMosque';
import { resolveShortUrl } from '@/app/actions/resolveUrl';
import { extractCoordinatesFromText, cleanInputMapText } from '@/lib/mapUtils';
import { format12Hour } from '@/lib/utils';
import styles from './page.module.css';

export default function AdminDashboard() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<'manage' | 'pending' | 'suggestions'>('manage');
    const [loadingAuth, setLoadingAuth] = useState(true);
    const [loadingData, setLoadingData] = useState(true);
    const [saving, setSaving] = useState(false);
    const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    // Data lists
    const [mosques, setMosques] = useState<any[]>([]);
    const [pendingMosques, setPendingMosques] = useState<any[]>([]);
    const [pendingSuggestions, setPendingSuggestions] = useState<any[]>([]);

    // Search and Selection
    const [searchQuery, setSearchQuery] = useState('');
    const [activeMosqueId, setActiveMosqueId] = useState<string>('');
    const [approvingId, setApprovingId] = useState<string | null>(null);

    // Active Mosque Edit State
    const [mosqueName, setMosqueName] = useState('');
    const [area, setArea] = useState('');
    const [address, setAddress] = useState('');
    const [latitude, setLatitude] = useState('');
    const [longitude, setLongitude] = useState('');
    const [adminMapLink, setAdminMapLink] = useState('');
    const [isAdminResolvingLink, setIsAdminResolvingLink] = useState(false);
    const [adminLinkFeedback, setAdminLinkFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
    const [prayers, setPrayers] = useState<Record<string, string>>({});
    const [facilities, setFacilities] = useState<Record<string, boolean>>({});

    // Modals
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    // New Mosque Form State
    const [newMosque, setNewMosque] = useState<CreateAdminMosqueInput>({
        name: '',
        area: '',
        address: '',
        latitude: '',
        longitude: '',
        google_maps_link: '',
        prayers: {
            fajr_adhan: '05:00', fajr_iqamah: '05:30',
            dhuhr_adhan: '12:45', dhuhr_iqamah: '13:30',
            asr_adhan: '16:45', asr_iqamah: '17:15',
            maghrib_adhan: '18:30', maghrib_iqamah: '18:35',
            isha_adhan: '20:00', isha_iqamah: '20:30',
            jumuah_khutbah: '13:00', jumuah_iqamah: '13:30'
        },
        facilities: {
            has_wudu_area: true,
            has_womens_area: false,
            has_wheelchair_access: false,
            has_ac: true,
            has_parking: true,
            has_library: false
        }
    });
    const [isNewResolvingLink, setIsNewResolvingLink] = useState(false);
    const [newLinkFeedback, setNewLinkFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
    const [creatingMosque, setCreatingMosque] = useState(false);

    // Auth Enforcement
    useEffect(() => {
        let mounted = true;

        const checkSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                router.push('/admin');
                return;
            }
            if (mounted) {
                setLoadingAuth(false);
                fetchAllData();
            }
        };

        checkSession();

        const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!session) {
                router.push('/admin');
            }
        });

        return () => {
            mounted = false;
            authListener.subscription.unsubscribe();
        };
    }, []);

    const fetchAllData = async () => {
        setLoadingData(true);
        await Promise.all([
            fetchMosques(),
            fetchPendingMosques(),
            fetchSuggestions()
        ]);
        setLoadingData(false);
    };

    const fetchMosques = async () => {
        const result = await getApprovedMosques();
        if (result.data && result.data.length > 0) {
            setMosques(result.data);
            if (!activeMosqueId || !result.data.find((m: any) => m.id === activeMosqueId)) {
                handleSelectMosque(result.data[0].id, result.data);
            }
        } else {
            setMosques([]);
            setActiveMosqueId('');
        }
    };

    const fetchPendingMosques = async () => {
        const result = await getPendingMosques();
        setPendingMosques(result.data || []);
    };

    const fetchSuggestions = async () => {
        const result = await getPendingSuggestions();
        setPendingSuggestions(result.data || []);
    };

    const handleSelectMosque = (id: string, mosqueList = mosques) => {
        const m = mosqueList.find(x => x.id === id);
        if (m) {
            setActiveMosqueId(id);
            setMosqueName(m.name || '');
            setArea(m.area || '');
            setAddress(m.address || '');
            setLatitude(m.latitude ? String(m.latitude) : '');
            setLongitude(m.longitude ? String(m.longitude) : '');

            const existingMapLink = m.google_maps_link || (m.latitude && m.longitude ? `https://www.google.com/maps?q=${m.latitude},${m.longitude}` : '');
            setAdminMapLink(existingMapLink);
            setAdminLinkFeedback(existingMapLink ? { type: 'info', text: m.google_maps_link ? '✓ Map link loaded from database' : '✓ Generated map link from coordinates' } : null);

            const p = Array.isArray(m.prayers) ? m.prayers[0] || {} : m.prayers || {};
            const f = Array.isArray(m.facilities) ? m.facilities[0] || {} : m.facilities || {};

            setPrayers({
                fajr_adhan: p.fajr_adhan || '', fajr_iqamah: p.fajr_iqamah || '',
                dhuhr_adhan: p.dhuhr_adhan || '', dhuhr_iqamah: p.dhuhr_iqamah || '',
                asr_adhan: p.asr_adhan || '', asr_iqamah: p.asr_iqamah || '',
                maghrib_adhan: p.maghrib_adhan || '', maghrib_iqamah: p.maghrib_iqamah || '',
                isha_adhan: p.isha_adhan || '', isha_iqamah: p.isha_iqamah || '',
                jumuah_khutbah: p.jumuah_khutbah || '', jumuah_iqamah: p.jumuah_iqamah || '',
            });

            setFacilities({
                has_wudu_area: !!f.has_wudu_area,
                has_womens_area: !!f.has_womens_area,
                has_wheelchair_access: !!f.has_wheelchair_access,
                has_ac: !!f.has_ac,
                has_parking: !!f.has_parking,
                has_library: !!f.has_library
            });
        }
    };

    // Filtered mosques for quick search
    const filteredMosques = useMemo(() => {
        if (!searchQuery.trim()) return mosques;
        const q = searchQuery.toLowerCase();
        return mosques.filter(m =>
            m.name?.toLowerCase().includes(q) ||
            m.area?.toLowerCase().includes(q) ||
            m.address?.toLowerCase().includes(q)
        );
    }, [mosques, searchQuery]);

    // Google Maps Link Resolving with Debounce
    const adminLinkDebounceRef = useRef<NodeJS.Timeout | null>(null);
    const newLinkDebounceRef = useRef<NodeJS.Timeout | null>(null);

    const handleAdminMapLinkResolve = async (val: string) => {
        const cleaned = cleanInputMapText(val);
        if (!cleaned) return;

        const directCoords = extractCoordinatesFromText(cleaned);
        if (directCoords) {
            setLatitude(directCoords.lat);
            setLongitude(directCoords.lng);
            setAdminLinkFeedback({ type: 'success', text: `✓ Coordinates extracted! Lat: ${directCoords.lat}, Lng: ${directCoords.lng}` });
        }

        if (cleaned.includes('http') || cleaned.includes('goo.gl') || cleaned.includes('apple.com') || cleaned.includes('maps')) {
            setIsAdminResolvingLink(true);
            setAdminLinkFeedback({ type: 'info', text: '🔍 Auto-resolving map link...' });

            const res = await resolveShortUrl(cleaned);
            setIsAdminResolvingLink(false);

            if (res.success) {
                if (res.lat) setLatitude(res.lat);
                if (res.lng) setLongitude(res.lng);
                if (res.name && !mosqueName) setMosqueName(res.name);
                if (res.area && !area) setArea(res.area);
                if (res.address && !address) setAddress(res.address);

                const fetchedLabels: string[] = [];
                if (res.lat && res.lng) fetchedLabels.push(`Coords: ${res.lat}, ${res.lng}`);
                if (res.name) fetchedLabels.push(`Name: "${res.name}"`);

                setAdminLinkFeedback({ type: 'success', text: `✓ Auto-fetched! ${fetchedLabels.join(' | ')}` });
            } else {
                setAdminLinkFeedback({ type: 'error', text: 'Could not resolve coordinates from link.' });
            }
        }
    };

    const handleAdminMapLinkChange = (val: string) => {
        setAdminMapLink(val);
        const cleaned = cleanInputMapText(val);
        if (!cleaned) {
            setAdminLinkFeedback(null);
            return;
        }

        if (adminLinkDebounceRef.current) {
            clearTimeout(adminLinkDebounceRef.current);
        }

        const directCoords = extractCoordinatesFromText(cleaned);
        if (directCoords && !cleaned.includes('http')) {
            setLatitude(directCoords.lat);
            setLongitude(directCoords.lng);
            setAdminLinkFeedback({ type: 'success', text: `✓ Coordinates detected! Lat: ${directCoords.lat}, Lng: ${directCoords.lng}` });
            return;
        }

        if (cleaned.includes('http') || cleaned.includes('goo.gl') || cleaned.includes('maps')) {
            setAdminLinkFeedback({ type: 'info', text: '🔍 Auto-fetching coordinates...' });
            adminLinkDebounceRef.current = setTimeout(() => {
                handleAdminMapLinkResolve(cleaned);
            }, 400);
        }
    };

    // Google Maps Link Resolving for New Mosque Modal
    const handleNewMapLinkResolve = async (val: string) => {
        const cleaned = cleanInputMapText(val);
        if (!cleaned) return;

        const directCoords = extractCoordinatesFromText(cleaned);
        if (directCoords) {
            setNewMosque(prev => ({ ...prev, latitude: directCoords.lat, longitude: directCoords.lng }));
            setNewLinkFeedback({ type: 'success', text: `✓ Coordinates extracted!` });
        }

        if (cleaned.includes('http') || cleaned.includes('goo.gl') || cleaned.includes('maps')) {
            setIsNewResolvingLink(true);
            setNewLinkFeedback({ type: 'info', text: '🔍 Auto-fetching details...' });

            const res = await resolveShortUrl(cleaned);
            setIsNewResolvingLink(false);

            if (res.success) {
                setNewMosque(prev => ({
                    ...prev,
                    latitude: res.lat || prev.latitude,
                    longitude: res.lng || prev.longitude,
                    name: res.name || prev.name,
                    area: res.area || prev.area,
                    address: res.address || prev.address
                }));
                setNewLinkFeedback({ type: 'success', text: '✓ Location details fetched!' });
            } else {
                setNewLinkFeedback({ type: 'error', text: 'Could not resolve map link.' });
            }
        }
    };

    const handleNewMapLinkChange = (val: string) => {
        setNewMosque(prev => ({ ...prev, google_maps_link: val }));
        const cleaned = cleanInputMapText(val);
        if (!cleaned) {
            setNewLinkFeedback(null);
            return;
        }

        if (newLinkDebounceRef.current) {
            clearTimeout(newLinkDebounceRef.current);
        }

        const directCoords = extractCoordinatesFromText(cleaned);
        if (directCoords && !cleaned.includes('http')) {
            setNewMosque(prev => ({ ...prev, latitude: directCoords.lat, longitude: directCoords.lng }));
            setNewLinkFeedback({ type: 'success', text: `✓ Coordinates detected!` });
            return;
        }

        if (cleaned.includes('http') || cleaned.includes('goo.gl') || cleaned.includes('maps')) {
            setNewLinkFeedback({ type: 'info', text: '🔍 Auto-fetching details...' });
            newLinkDebounceRef.current = setTimeout(() => {
                handleNewMapLinkResolve(cleaned);
            }, 400);
        }
    };

    useEffect(() => {
        return () => {
            if (adminLinkDebounceRef.current) clearTimeout(adminLinkDebounceRef.current);
            if (newLinkDebounceRef.current) clearTimeout(newLinkDebounceRef.current);
        };
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeMosqueId) return;

        setSaving(true);
        setStatusMsg(null);

        const result = await updateMosqueDetails(
            activeMosqueId,
            { name: mosqueName, area, address, latitude, longitude, google_maps_link: adminMapLink },
            prayers,
            facilities
        );

        setSaving(false);

        if (result.error) {
            setStatusMsg({ type: 'error', text: result.error });
        } else {
            setStatusMsg({ type: 'success', text: 'Mosque updates published successfully!' });
            setTimeout(() => setStatusMsg(null), 3500);
            fetchMosques();
        }
    };

    const handleDeleteMosque = async () => {
        if (!activeMosqueId) return;

        setSaving(true);
        setIsDeleteModalOpen(false);
        const activeItem = mosques.find(m => m.id === activeMosqueId);
        const name = activeItem ? activeItem.name : 'Mosque';

        const result = await deleteMosque(activeMosqueId);
        setSaving(false);

        if (result.error) {
            setStatusMsg({ type: 'error', text: `Failed to delete: ${result.error}` });
        } else {
            setStatusMsg({ type: 'success', text: `"${name}" has been permanently deleted.` });
            setTimeout(() => setStatusMsg(null), 4000);
            fetchMosques();
        }
    };

    const handleCreateMosque = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreatingMosque(true);
        setStatusMsg(null);

        const res = await createAdminMosque(newMosque);
        setCreatingMosque(false);

        if (res.error) {
            setStatusMsg({ type: 'error', text: res.error });
        } else {
            setIsAddModalOpen(false);
            setStatusMsg({ type: 'success', text: `"${newMosque.name}" added and published!` });
            setTimeout(() => setStatusMsg(null), 4000);
            // Reset form
            setNewMosque({
                name: '', area: '', address: '', latitude: '', longitude: '', google_maps_link: '',
                prayers: {
                    fajr_adhan: '05:00', fajr_iqamah: '05:30',
                    dhuhr_adhan: '12:45', dhuhr_iqamah: '13:30',
                    asr_adhan: '16:45', asr_iqamah: '17:15',
                    maghrib_adhan: '18:30', maghrib_iqamah: '18:35',
                    isha_adhan: '20:00', isha_iqamah: '20:30',
                    jumuah_khutbah: '13:00', jumuah_iqamah: '13:30'
                },
                facilities: { has_wudu_area: true, has_womens_area: false, has_wheelchair_access: false, has_ac: true, has_parking: true, has_library: false }
            });
            await fetchMosques();
            if (res.mosqueId) {
                setActiveMosqueId(res.mosqueId);
            }
        }
    };

    const handleApprove = async (mosqueId: string) => {
        setApprovingId(mosqueId);
        const result = await approveMosque(mosqueId);
        if (result.error) {
            setStatusMsg({ type: 'error', text: `Failed to approve: ${result.error}` });
        } else {
            setStatusMsg({ type: 'success', text: 'Mosque approved and is now live!' });
            setTimeout(() => setStatusMsg(null), 4000);
            fetchPendingMosques();
            fetchMosques();
        }
        setApprovingId(null);
    };

    const handleReject = async (mosqueId: string, name: string) => {
        setApprovingId(mosqueId);
        const result = await rejectMosque(mosqueId);
        if (result.error) {
            setStatusMsg({ type: 'error', text: `Failed to reject: ${result.error}` });
        } else {
            setStatusMsg({ type: 'success', text: `"${name}" rejected and removed.` });
            setTimeout(() => setStatusMsg(null), 4000);
            fetchPendingMosques();
        }
        setApprovingId(null);
    };

    const handleApproveSuggestion = async (suggestionId: string, mosqueId: string, prayerField: string, newTime: string) => {
        setApprovingId(suggestionId);
        const result = await approveSuggestion(suggestionId, mosqueId, prayerField, newTime);
        if (result.error) {
            setStatusMsg({ type: 'error', text: `Failed to approve: ${result.error}` });
        } else {
            setStatusMsg({ type: 'success', text: 'Time change approved & database updated!' });
            setTimeout(() => setStatusMsg(null), 3500);
            fetchSuggestions();
            fetchMosques();
        }
        setApprovingId(null);
    };

    const handleRejectSuggestion = async (suggestionId: string) => {
        setApprovingId(suggestionId);
        const result = await rejectSuggestion(suggestionId);
        if (result.error) {
            setStatusMsg({ type: 'error', text: `Failed to reject: ${result.error}` });
        } else {
            setStatusMsg({ type: 'success', text: 'Suggestion rejected.' });
            setTimeout(() => setStatusMsg(null), 3000);
            fetchSuggestions();
        }
        setApprovingId(null);
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/admin');
    };

    const prayerFields = [
        { name: 'Fajr', adhanKey: 'fajr_adhan', iqamahKey: 'fajr_iqamah' },
        { name: 'Dhuhr', adhanKey: 'dhuhr_adhan', iqamahKey: 'dhuhr_iqamah' },
        { name: 'Asr', adhanKey: 'asr_adhan', iqamahKey: 'asr_iqamah' },
        { name: 'Maghrib', adhanKey: 'maghrib_adhan', iqamahKey: 'maghrib_iqamah' },
        { name: 'Isha', adhanKey: 'isha_adhan', iqamahKey: 'isha_iqamah' },
    ];

    const facilityLabels: Record<string, string> = {
        has_wudu_area: 'Wudu Area',
        has_womens_area: "Women's Area",
        has_ac: 'Air Conditioning',
        has_wheelchair_access: 'Chair / Accessibility',
        has_parking: 'Vehicle Parking',
        has_library: 'Islamic Library',
    };

    if (loadingAuth || loadingData) {
        return (
            <main className={styles.container} style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
                <Loader2 size={36} className="animate-spin" color="var(--primary-color-light)" />
                <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Loading Admin Portal...</p>
            </main>
        );
    }

    const activeMosque = mosques.find(m => m.id === activeMosqueId);

    return (
        <main className={styles.container}>
            {/* Header */}
            <header className={styles.header}>
                <div className={styles.titleWrapper}>
                    <div className={styles.titleIcon}>
                        <Shield size={24} />
                    </div>
                    <div>
                        <h1 className={styles.title}>SalahTime Admin</h1>
                        <p className={styles.subtitle}>Mosque Directory & Live Salah Timetable Management</p>
                    </div>
                </div>

                <div className={styles.headerActions}>
                    <button onClick={() => setIsAddModalOpen(true)} className={styles.addBtn}>
                        <Plus size={18} /> Add Mosque
                    </button>
                    <button onClick={handleLogout} className={styles.logoutBtn}>
                        <LogOut size={16} /> Sign Out
                    </button>
                </div>
            </header>

            {/* Metrics Overview */}
            <div className={styles.metricsGrid}>
                <div className={styles.metricCard}>
                    <div className={styles.metricIcon}>
                        <Building2 size={24} />
                    </div>
                    <div>
                        <div className={styles.metricValue}>{mosques.length}</div>
                        <div className={styles.metricLabel}>Approved Mosques</div>
                    </div>
                </div>

                <div className={styles.metricCard} onClick={() => setActiveTab('pending')} style={{ cursor: 'pointer' }}>
                    <div className={styles.metricIcon} style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#EF4444' }}>
                        <ClipboardList size={24} />
                    </div>
                    <div>
                        <div className={styles.metricValue}>{pendingMosques.length}</div>
                        <div className={styles.metricLabel}>Pending Registrations</div>
                    </div>
                </div>

                <div className={styles.metricCard} onClick={() => setActiveTab('suggestions')} style={{ cursor: 'pointer' }}>
                    <div className={styles.metricIcon} style={{ background: 'rgba(245, 158, 11, 0.12)', color: '#F59E0B' }}>
                        <Clock size={24} />
                    </div>
                    <div>
                        <div className={styles.metricValue}>{pendingSuggestions.length}</div>
                        <div className={styles.metricLabel}>Time Edit Requests</div>
                    </div>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className={styles.tabsContainer}>
                <button
                    onClick={() => setActiveTab('manage')}
                    className={`${styles.tabBtn} ${activeTab === 'manage' ? styles.activeTabBtn : ''}`}
                >
                    <Layers size={18} /> Manage Directory ({mosques.length})
                </button>
                <button
                    onClick={() => setActiveTab('pending')}
                    className={`${styles.tabBtn} ${activeTab === 'pending' ? styles.activeTabBtn : ''}`}
                >
                    <ClipboardList size={18} /> Pending Approvals
                    {pendingMosques.length > 0 && (
                        <span className={styles.tabBadge} style={{ background: '#EF4444', color: 'white' }}>
                            {pendingMosques.length}
                        </span>
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('suggestions')}
                    className={`${styles.tabBtn} ${activeTab === 'suggestions' ? styles.activeTabBtn : ''}`}
                >
                    <Clock size={18} /> Time Suggestions
                    {pendingSuggestions.length > 0 && (
                        <span className={styles.tabBadge} style={{ background: '#F59E0B', color: 'white' }}>
                            {pendingSuggestions.length}
                        </span>
                    )}
                </button>
            </div>

            {/* Status Alert Banner */}
            {statusMsg && (
                <div style={{
                    background: statusMsg.type === 'success' ? '#D1FAE5' : '#FEE2E2',
                    color: statusMsg.type === 'success' ? '#065F46' : '#B91C1C',
                    padding: '14px 18px',
                    borderRadius: '12px',
                    marginBottom: '24px',
                    fontWeight: 600,
                    fontSize: '0.95rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    border: `1px solid ${statusMsg.type === 'success' ? '#A7F3D0' : '#FECACA'}`
                }}>
                    {statusMsg.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                    <div style={{ flex: 1 }}>{statusMsg.text}</div>
                </div>
            )}

            {/* ── TAB 1: MANAGE MOSQUES (MASTER-DETAIL VIEW) ── */}
            {activeTab === 'manage' && (
                <div className={styles.masterDetailGrid}>
                    {/* Left Column: Mosque Search & Directory */}
                    <aside className={styles.sidebarCard}>
                        <div className={styles.searchBox}>
                            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input
                                type="text"
                                placeholder="Search mosques by name or area..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className={styles.searchInput}
                            />
                        </div>

                        <div className={styles.mosqueList}>
                            {filteredMosques.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                                    No mosques match &quot;{searchQuery}&quot;
                                </div>
                            ) : (
                                filteredMosques.map((m) => {
                                    const isSelected = m.id === activeMosqueId;
                                    return (
                                        <div
                                            key={m.id}
                                            onClick={() => handleSelectMosque(m.id)}
                                            className={`${styles.mosqueItem} ${isSelected ? styles.mosqueItemActive : ''}`}
                                        >
                                            <div className={styles.mosqueItemName}>{m.name}</div>
                                            <div className={styles.mosqueItemArea}>
                                                <MapPin size={12} /> {m.area || 'Prayagraj'}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </aside>

                    {/* Right Column: Mosque Workspace & Editor */}
                    <div className={styles.detailWorkspace}>
                        {mosques.length === 0 ? (
                            <div className={styles.section} style={{ textAlign: 'center', padding: '60px 20px' }}>
                                <Building2 size={48} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
                                <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>No Mosques in Directory</h3>
                                <p style={{ color: 'var(--text-muted)', marginTop: '8px', marginBottom: '20px' }}>Click below to add your first mosque.</p>
                                <button onClick={() => setIsAddModalOpen(true)} className={styles.addBtn}>
                                    <Plus size={18} /> Add Mosque
                                </button>
                            </div>
                        ) : activeMosque ? (
                            <form onSubmit={handleSave}>
                                {/* Section 1: Location */}
                                <section className={styles.section}>
                                    <div className={styles.sectionHeader}>
                                        <h2 className={styles.sectionTitle}>
                                            <MapPin size={20} color="var(--primary-color-light)" /> Location & Identity
                                        </h2>
                                        {activeMosque && (
                                            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                                                ID: {activeMosque.id.slice(0, 8)}...
                                            </span>
                                        )}
                                    </div>

                                    <div className={styles.formGrid2} style={{ marginBottom: '16px' }}>
                                        <div className={styles.formField}>
                                            <label className={styles.formLabel}>Mosque Name *</label>
                                            <input
                                                type="text"
                                                required
                                                value={mosqueName}
                                                onChange={(e) => setMosqueName(e.target.value)}
                                                className={styles.formInput}
                                            />
                                        </div>
                                        <div className={styles.formField}>
                                            <label className={styles.formLabel}>Area / Neighborhood *</label>
                                            <input
                                                type="text"
                                                required
                                                value={area}
                                                onChange={(e) => setArea(e.target.value)}
                                                className={styles.formInput}
                                            />
                                        </div>
                                    </div>

                                    <div className={styles.formField} style={{ marginBottom: '16px' }}>
                                        <label className={styles.formLabel}>Full Address</label>
                                        <textarea
                                            rows={2}
                                            value={address}
                                            onChange={(e) => setAddress(e.target.value)}
                                            className={styles.formInput}
                                            style={{ resize: 'vertical' }}
                                        />
                                    </div>

                                    {/* Google Maps Resolver */}
                                    <div className={styles.formField} style={{ marginBottom: '16px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <label className={styles.formLabel}>Google Maps Link</label>
                                            {adminMapLink && (
                                                <a
                                                    href={adminMapLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    style={{ fontSize: '0.82rem', color: 'var(--primary-color-light)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                                >
                                                    Open Map <ExternalLink size={12} />
                                                </a>
                                            )}
                                        </div>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <div style={{ position: 'relative', flex: 1 }}>
                                                <LinkIcon size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                                <input
                                                    type="text"
                                                    value={adminMapLink}
                                                    placeholder="Paste Google Maps URL to auto-extract coordinates..."
                                                    onChange={(e) => handleAdminMapLinkChange(e.target.value)}
                                                    onBlur={() => {
                                                        const cleaned = cleanInputMapText(adminMapLink);
                                                        if (cleaned && !latitude && !isAdminResolvingLink) {
                                                            handleAdminMapLinkResolve(cleaned);
                                                        }
                                                    }}
                                                    onPaste={(e) => {
                                                        try {
                                                            const pasted = e.clipboardData?.getData('text');
                                                            if (pasted && pasted.trim()) {
                                                                const cleaned = cleanInputMapText(pasted);
                                                                setAdminMapLink(cleaned);
                                                                handleAdminMapLinkResolve(cleaned);
                                                            }
                                                        } catch {
                                                            // fallback
                                                        }
                                                    }}
                                                    className={styles.formInput}
                                                    style={{ paddingLeft: '38px' }}
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleAdminMapLinkResolve(adminMapLink)}
                                                disabled={isAdminResolvingLink || !adminMapLink.trim()}
                                                className={styles.addBtn}
                                                style={{ padding: '0 16px', fontSize: '0.86rem', whiteSpace: 'nowrap' }}
                                            >
                                                {isAdminResolvingLink ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                                Fetch Coordinates
                                            </button>
                                        </div>
                                        {adminLinkFeedback && (
                                            <div style={{
                                                fontSize: '0.82rem',
                                                fontWeight: 600,
                                                color: adminLinkFeedback.type === 'success' ? 'var(--primary-color-light)' : adminLinkFeedback.type === 'error' ? '#EF4444' : '#3B82F6'
                                            }}>
                                                {adminLinkFeedback.text}
                                            </div>
                                        )}
                                    </div>

                                    <div className={styles.formGrid2}>
                                        <div className={styles.formField}>
                                            <label className={styles.formLabel}>Latitude</label>
                                            <input
                                                type="number"
                                                step="any"
                                                value={latitude}
                                                onChange={(e) => setLatitude(e.target.value)}
                                                className={styles.formInput}
                                            />
                                        </div>
                                        <div className={styles.formField}>
                                            <label className={styles.formLabel}>Longitude</label>
                                            <input
                                                type="number"
                                                step="any"
                                                value={longitude}
                                                onChange={(e) => setLongitude(e.target.value)}
                                                className={styles.formInput}
                                            />
                                        </div>
                                    </div>
                                </section>

                                {/* Section 2: Daily Prayer Timings */}
                                <section className={styles.section}>
                                    <div className={styles.sectionHeader}>
                                        <h2 className={styles.sectionTitle}>
                                            <Clock size={20} color="var(--primary-color-light)" /> Daily Salah Schedule
                                        </h2>
                                    </div>

                                    <div className={styles.prayersGrid}>
                                        {prayerFields.map((p) => {
                                            const adhanVal = prayers[p.adhanKey] || '';
                                            const iqamahVal = prayers[p.iqamahKey] || '';
                                            return (
                                                <div key={p.name} className={styles.prayerRow}>
                                                    <div className={styles.prayerNameBadge}>{p.name}</div>
                                                    <div className={styles.timeInputWrapper}>
                                                        <label className={styles.formLabel}>Adhan Time</label>
                                                        <input
                                                            type="time"
                                                            value={adhanVal}
                                                            onChange={(e) => setPrayers({ ...prayers, [p.adhanKey]: e.target.value })}
                                                            className={styles.formInput}
                                                        />
                                                        {adhanVal && <span className={styles.timeHelper}>{format12Hour(adhanVal)}</span>}
                                                    </div>
                                                    <div className={styles.timeInputWrapper}>
                                                        <label className={styles.formLabel}>Jamat (Iqamah)</label>
                                                        <input
                                                            type="time"
                                                            value={iqamahVal}
                                                            onChange={(e) => setPrayers({ ...prayers, [p.iqamahKey]: e.target.value })}
                                                            className={styles.formInput}
                                                        />
                                                        {iqamahVal && <span className={styles.timeHelper}>{format12Hour(iqamahVal)}</span>}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>

                                {/* Section 3: Jumu'ah & Facilities */}
                                <section className={styles.section}>
                                    <div className={styles.sectionHeader}>
                                        <h2 className={styles.sectionTitle}>
                                            <Calendar size={20} color="var(--primary-color-light)" /> Friday (Jumu&apos;ah) & Facilities
                                        </h2>
                                    </div>

                                    <div className={styles.formGrid2} style={{ marginBottom: '24px' }}>
                                        <div className={styles.formField}>
                                            <label className={styles.formLabel}>Jumu&apos;ah Khutbah</label>
                                            <input
                                                type="time"
                                                value={prayers.jumuah_khutbah || ''}
                                                onChange={(e) => setPrayers({ ...prayers, jumuah_khutbah: e.target.value })}
                                                className={styles.formInput}
                                            />
                                            {prayers.jumuah_khutbah && <span className={styles.timeHelper}>{format12Hour(prayers.jumuah_khutbah)}</span>}
                                        </div>
                                        <div className={styles.formField}>
                                            <label className={styles.formLabel}>Jumu&apos;ah Jamat</label>
                                            <input
                                                type="time"
                                                value={prayers.jumuah_iqamah || ''}
                                                onChange={(e) => setPrayers({ ...prayers, jumuah_iqamah: e.target.value })}
                                                className={styles.formInput}
                                            />
                                            {prayers.jumuah_iqamah && <span className={styles.timeHelper}>{format12Hour(prayers.jumuah_iqamah)}</span>}
                                        </div>
                                    </div>

                                    <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '12px', color: 'var(--text-secondary)' }}>
                                        Available Facilities
                                    </div>
                                    <div className={styles.facilitiesGrid}>
                                        {Object.entries(facilityLabels).map(([key, label]) => {
                                            const checked = !!facilities[key];
                                            return (
                                                <label
                                                    key={key}
                                                    className={`${styles.facilityCheckbox} ${checked ? styles.facilityCheckboxActive : ''}`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => setFacilities({ ...facilities, [key]: !facilities[key] })}
                                                    />
                                                    {label}
                                                </label>
                                            );
                                        })}
                                    </div>
                                </section>

                                {/* Sticky Bottom Action Bar */}
                                <div className={styles.bottomActionBar}>
                                    <button
                                        type="button"
                                        onClick={() => setIsDeleteModalOpen(true)}
                                        className={styles.deleteBtn}
                                        disabled={saving}
                                    >
                                        <Trash2 size={18} /> Delete Mosque
                                    </button>

                                    <button
                                        type="submit"
                                        className={styles.saveBtn}
                                        disabled={saving}
                                    >
                                        {saving ? (
                                            <>
                                                <Loader2 size={18} className="animate-spin" /> Saving Changes...
                                            </>
                                        ) : (
                                            <>
                                                <Save size={18} /> Publish Updates
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        ) : null}
                    </div>
                </div>
            )}

            {/* ── TAB 2: PENDING REGISTRATIONS ── */}
            {activeTab === 'pending' && (
                <div>
                    {pendingMosques.length === 0 ? (
                        <div className={styles.section} style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                            <CheckCircle size={48} style={{ margin: '0 auto 16px', opacity: 0.4 }} />
                            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>No Pending Mosque Submissions</h3>
                            <p style={{ fontSize: '0.9rem', marginTop: '6px' }}>All community submissions have been reviewed.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {pendingMosques.map((mosque) => {
                                const f = Array.isArray(mosque.facilities) ? mosque.facilities[0] || {} : mosque.facilities || {};
                                const enabledFacilities = Object.entries(facilityLabels).filter(([key]) => f[key]);
                                const isProcessing = approvingId === mosque.id;
                                const submittedMapLink = mosque.google_maps_link || (mosque.latitude && mosque.longitude ? `https://www.google.com/maps?q=${mosque.latitude},${mosque.longitude}` : null);

                                return (
                                    <div key={mosque.id} className={styles.section} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                                            <div>
                                                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>{mosque.name}</h3>
                                                <p style={{ color: 'var(--primary-color-light)', fontSize: '0.92rem', fontWeight: 700, marginTop: '4px' }}>
                                                    📍 {mosque.area}
                                                </p>
                                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '4px' }}>{mosque.address}</p>

                                                {submittedMapLink && (
                                                    <div style={{ marginTop: '8px' }}>
                                                        <a
                                                            href={submittedMapLink}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontWeight: 700, color: 'var(--primary-color-light)', textDecoration: 'none' }}
                                                        >
                                                            🗺️ Verify Location on Maps ↗
                                                        </a>
                                                    </div>
                                                )}
                                            </div>

                                            <div style={{ display: 'flex', gap: '10px' }}>
                                                <button
                                                    onClick={() => handleApprove(mosque.id)}
                                                    disabled={isProcessing}
                                                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 18px', background: '#D1FAE5', color: '#065F46', border: '1px solid #A7F3D0', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                                                >
                                                    <Check size={18} /> Approve & Publish
                                                </button>
                                                <button
                                                    onClick={() => handleReject(mosque.id, mosque.name)}
                                                    disabled={isProcessing}
                                                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 18px', background: '#FEE2E2', color: '#B91C1C', border: '1px solid #FECACA', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                                                >
                                                    <X size={18} /> Reject
                                                </button>
                                            </div>
                                        </div>

                                        {enabledFacilities.length > 0 && (
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                {enabledFacilities.map(([, label]) => (
                                                    <span key={label} style={{ background: 'rgba(4, 122, 85, 0.1)', color: 'var(--primary-color-light)', padding: '4px 12px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 700 }}>
                                                        {label}
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                            Submitted on {new Date(mosque.created_at).toLocaleString()}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ── TAB 3: TIME CHANGE SUGGESTIONS ── */}
            {activeTab === 'suggestions' && (
                <div>
                    {pendingSuggestions.length === 0 ? (
                        <div className={styles.section} style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                            <CheckCircle size={48} style={{ margin: '0 auto 16px', opacity: 0.4 }} />
                            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>No Pending Time Suggestions</h3>
                            <p style={{ fontSize: '0.9rem', marginTop: '6px' }}>All community time update suggestions have been processed.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {pendingSuggestions.map((sug) => {
                                const isProcessing = approvingId === sug.id;
                                const formattedField = sug.prayer_name.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
                                const currentMosque = mosques.find(m => m.id === sug.mosque_id);
                                const p = currentMosque?.prayers ? (Array.isArray(currentMosque.prayers) ? currentMosque.prayers[0] : currentMosque.prayers) : {};
                                const currentTime = p[sug.prayer_name] || '--:--';

                                return (
                                    <div key={sug.id} className={styles.section} style={{ borderLeft: '4px solid #F59E0B' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                                            <div>
                                                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
                                                    {sug.mosques?.name || 'Mosque'}
                                                </h3>
                                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '2px' }}>
                                                    📍 {sug.mosques?.area || 'Prayagraj'}
                                                </p>

                                                <div style={{ background: 'var(--bg-color)', padding: '12px 16px', borderRadius: '12px', marginTop: '12px', display: 'inline-flex', alignItems: 'center', gap: '16px', border: '1px solid var(--border-color)' }}>
                                                    <div>
                                                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Target Salah</div>
                                                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{formattedField}</div>
                                                    </div>
                                                    <div style={{ color: 'var(--text-muted)' }}>|</div>
                                                    <div>
                                                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Current</div>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{format12Hour(currentTime) || currentTime}</div>
                                                    </div>
                                                    <div style={{ color: 'var(--primary-color-light)', fontWeight: 700 }}>➔</div>
                                                    <div>
                                                        <div style={{ fontSize: '0.76rem', color: 'var(--primary-color-light)', fontWeight: 700, textTransform: 'uppercase' }}>Suggested</div>
                                                        <div style={{ fontWeight: 800, color: 'var(--primary-color-light)' }}>{format12Hour(sug.suggested_time)}</div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button
                                                    onClick={() => handleApproveSuggestion(sug.id, sug.mosque_id, sug.prayer_name, sug.suggested_time)}
                                                    disabled={isProcessing}
                                                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 18px', background: '#D1FAE5', color: '#065F46', border: '1px solid #A7F3D0', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                                                >
                                                    <Check size={18} /> Approve
                                                </button>
                                                <button
                                                    onClick={() => handleRejectSuggestion(sug.id)}
                                                    disabled={isProcessing}
                                                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 18px', background: '#FEE2E2', color: '#B91C1C', border: '1px solid #FECACA', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                                                >
                                                    <X size={18} /> Reject
                                                </button>
                                            </div>
                                        </div>

                                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '12px' }}>
                                            Submitted on {new Date(sug.created_at).toLocaleString()}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ── MODAL: ADD NEW MOSQUE DIRECTLY ── */}
            {isAddModalOpen && (
                <div className={styles.modalBackdrop}>
                    <div className={styles.modalContent}>
                        <div className={styles.modalHeader}>
                            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Plus size={22} color="var(--primary-color-light)" /> Add New Mosque
                            </h2>
                            <button onClick={() => setIsAddModalOpen(false)} className={styles.modalCloseBtn}>
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateMosque} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div className={styles.formGrid2}>
                                <div className={styles.formField}>
                                    <label className={styles.formLabel}>Mosque Name *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Jama Masjid"
                                        value={newMosque.name}
                                        onChange={(e) => setNewMosque({ ...newMosque, name: e.target.value })}
                                        className={styles.formInput}
                                    />
                                </div>
                                <div className={styles.formField}>
                                    <label className={styles.formLabel}>Area / Locality *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Kareli, Prayagraj"
                                        value={newMosque.area}
                                        onChange={(e) => setNewMosque({ ...newMosque, area: e.target.value })}
                                        className={styles.formInput}
                                    />
                                </div>
                            </div>

                            <div className={styles.formField}>
                                <label className={styles.formLabel}>Full Address *</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Near Noorullah Road, Kareli, Prayagraj"
                                    value={newMosque.address}
                                    onChange={(e) => setNewMosque({ ...newMosque, address: e.target.value })}
                                    className={styles.formInput}
                                />
                            </div>

                            <div className={styles.formField}>
                                <label className={styles.formLabel}>Google Maps Link (Optional)</label>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <input
                                        type="text"
                                        placeholder="Paste Google Maps URL..."
                                        value={newMosque.google_maps_link || ''}
                                        onChange={(e) => handleNewMapLinkChange(e.target.value)}
                                        onBlur={() => {
                                            const cleaned = cleanInputMapText(newMosque.google_maps_link || '');
                                            if (cleaned && !newMosque.latitude && !isNewResolvingLink) {
                                                handleNewMapLinkResolve(cleaned);
                                            }
                                        }}
                                        onPaste={(e) => {
                                            try {
                                                const pasted = e.clipboardData?.getData('text');
                                                if (pasted && pasted.trim()) {
                                                    const cleaned = cleanInputMapText(pasted);
                                                    setNewMosque(prev => ({ ...prev, google_maps_link: cleaned }));
                                                    handleNewMapLinkResolve(cleaned);
                                                }
                                            } catch {
                                                // fallback
                                            }
                                        }}
                                        className={styles.formInput}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleNewMapLinkResolve(newMosque.google_maps_link || '')}
                                        disabled={isNewResolvingLink || !newMosque.google_maps_link?.trim()}
                                        className={styles.addBtn}
                                        style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}
                                    >
                                        {isNewResolvingLink ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                        Auto-Fill
                                    </button>
                                </div>
                                {newLinkFeedback && (
                                    <div style={{ fontSize: '0.8rem', fontWeight: 600, color: newLinkFeedback.type === 'success' ? 'var(--primary-color-light)' : '#EF4444' }}>
                                        {newLinkFeedback.text}
                                    </div>
                                )}
                            </div>

                            <div className={styles.formGrid2}>
                                <div className={styles.formField}>
                                    <label className={styles.formLabel}>Latitude</label>
                                    <input
                                        type="number"
                                        step="any"
                                        placeholder="e.g. 25.4358"
                                        value={newMosque.latitude || ''}
                                        onChange={(e) => setNewMosque({ ...newMosque, latitude: e.target.value })}
                                        className={styles.formInput}
                                    />
                                </div>
                                <div className={styles.formField}>
                                    <label className={styles.formLabel}>Longitude</label>
                                    <input
                                        type="number"
                                        step="any"
                                        placeholder="e.g. 81.8463"
                                        value={newMosque.longitude || ''}
                                        onChange={(e) => setNewMosque({ ...newMosque, longitude: e.target.value })}
                                        className={styles.formInput}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    className={styles.logoutBtn}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={creatingMosque}
                                    className={styles.addBtn}
                                >
                                    {creatingMosque ? <Loader2 size={16} className="animate-spin" /> : <Check size={18} />}
                                    {creatingMosque ? 'Creating...' : 'Create Mosque'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── MODAL: DELETE CONFIRMATION ── */}
            {isDeleteModalOpen && activeMosque && (
                <div className={styles.modalBackdrop}>
                    <div className={styles.modalContent} style={{ maxWidth: '460px', textAlign: 'center' }}>
                        <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                            <Trash2 size={28} />
                        </div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 8px' }}>Delete Mosque?</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '24px' }}>
                            Are you sure you want to permanently delete <strong>&quot;{activeMosque.name}&quot;</strong>? This will remove all timetable schedules and facilities data.
                        </p>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                type="button"
                                onClick={() => setIsDeleteModalOpen(false)}
                                className={styles.logoutBtn}
                                style={{ flex: 1, justifyContent: 'center' }}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleDeleteMosque}
                                className={styles.deleteBtn}
                                style={{ flex: 1, justifyContent: 'center', background: '#EF4444', color: 'white' }}
                            >
                                Confirm Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
