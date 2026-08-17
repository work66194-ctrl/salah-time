'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, MapPin, Building, Droplets, Wind, ParkingCircle, Accessibility, Users, BookOpen, Link as LinkIcon, CheckCircle2, ShieldAlert, Sparkles, Loader2 } from 'lucide-react';
import { submitMosqueRegistration } from '../actions/registerMosque';
import { resolveShortUrl } from '../actions/resolveUrl';
import { extractCoordinatesFromText, cleanInputMapText } from '@/lib/mapUtils';

export default function RegisterMosque() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [name, setName] = useState('');
    const [area, setArea] = useState('');
    const [address, setAddress] = useState('');
    const [mapLink, setMapLink] = useState('');
    const [latitude, setLatitude] = useState('');
    const [longitude, setLongitude] = useState('');
    const [isResolvingLink, setIsResolvingLink] = useState(false);
    const [statusFeedback, setStatusFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

    const resolveDebounceRef = useRef<NodeJS.Timeout | null>(null);

    const processMapLinkResolve = async (val: string) => {
        const cleaned = cleanInputMapText(val);
        if (!cleaned) return;

        // Try direct coord extraction first (handles full Maps URLs with @lat,lng or !3d!4d)
        const directCoords = extractCoordinatesFromText(cleaned);
        if (directCoords) {
            setLatitude(directCoords.lat);
            setLongitude(directCoords.lng);
            setStatusFeedback({
                type: 'success',
                text: `✓ Coordinates extracted! Lat: ${directCoords.lat}, Lng: ${directCoords.lng}`
            });
        }

        // Run full URL resolution — handles short links, mobile share links, etc.
        if (cleaned.includes('http') || cleaned.includes('goo.gl') || cleaned.includes('apple.com') || cleaned.includes('maps')) {
            setIsResolvingLink(true);
            setStatusFeedback({ type: 'info', text: '🔍 Auto-resolving link & fetching mosque details...' });

            const res = await resolveShortUrl(cleaned);
            setIsResolvingLink(false);

            if (res.success) {
                if (res.lat) setLatitude(res.lat);
                if (res.lng) setLongitude(res.lng);
                if (res.name) setName(res.name);
                if (res.area) setArea(res.area);
                if (res.address) setAddress(res.address);

                const fetchedLabels: string[] = [];
                if (res.lat && res.lng) fetchedLabels.push(`Coords: ${res.lat}, ${res.lng}`);
                if (res.name) fetchedLabels.push(`Name: "${res.name}"`);
                if (res.area) fetchedLabels.push(`Area: "${res.area}"`);

                if (fetchedLabels.length > 0) {
                    setStatusFeedback({
                        type: 'success',
                        text: `✓ Auto-fetched! ${fetchedLabels.join(' | ')}`
                    });
                } else {
                    setStatusFeedback({
                        type: 'error',
                        text: 'Could not extract details from this link. Fill in the form manually below.'
                    });
                }
            } else {
                setStatusFeedback({
                    type: 'error',
                    text: 'Could not resolve this link. Fill in the form manually below.'
                });
            }
        }
    };

    const processMapLinkChange = (val: string) => {
        setMapLink(val);
        const cleaned = cleanInputMapText(val);
        if (!cleaned) {
            setStatusFeedback(null);
            return;
        }

        // Clear previous pending debounced resolution
        if (resolveDebounceRef.current) {
            clearTimeout(resolveDebounceRef.current);
        }

        // Instantly handle raw coordinates typed directly (no http)
        const directCoords = extractCoordinatesFromText(cleaned);
        if (directCoords && !cleaned.includes('http')) {
            setLatitude(directCoords.lat);
            setLongitude(directCoords.lng);
            setStatusFeedback({
                type: 'success',
                text: `✓ Coordinates detected! Lat: ${directCoords.lat}, Lng: ${directCoords.lng}`
            });
            return;
        }

        // Auto-fetch for URLs with a small debounce (handles mobile keyboard pastes and typing seamlessly)
        if (cleaned.includes('http') || cleaned.includes('goo.gl') || cleaned.includes('maps')) {
            setStatusFeedback({ type: 'info', text: '🔍 Auto-fetching details from map link...' });
            resolveDebounceRef.current = setTimeout(() => {
                processMapLinkResolve(cleaned);
            }, 400);
        }
    };

    useEffect(() => {
        return () => {
            if (resolveDebounceRef.current) {
                clearTimeout(resolveDebounceRef.current);
            }
        };
    }, []);


    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSuccess(false);

        const formData = new FormData(e.currentTarget);
        const res = await submitMosqueRegistration(formData);

        if (res.error) {
            setError(res.error);
        } else if (res.success) {
            setSuccess(true);
            (e.target as HTMLFormElement).reset();
            setName('');
            setArea('');
            setAddress('');
            setMapLink('');
            setLatitude('');
            setLongitude('');
        }
        setLoading(false);
    };

    if (success) {
        return (
            <main style={{ padding: '48px 20px', maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
                <div style={{ background: 'rgba(4, 122, 85, 0.12)', border: '1px solid rgba(4, 122, 85, 0.3)', padding: '36px 28px', borderRadius: '24px', marginBottom: '28px' }}>
                    <CheckCircle2 size={56} color="var(--primary-color-light)" style={{ margin: '0 auto 16px' }} />
                    <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>Registration Submitted!</h2>
                    <p style={{ fontSize: '0.98rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                        Jazakallah Khair! Your mosque submission has been received. Our team will review the details for accuracy before publishing it on the platform.
                    </p>
                </div>
                <button className="btn-primary" onClick={() => router.push('/mosques')} style={{ width: '100%', maxWidth: '280px', padding: '14px' }}>
                    View Mosques Directory
                </button>
            </main>
        );
    }

    return (
        <main style={{ padding: '24px 20px 48px', maxWidth: '680px', margin: '0 auto' }}>
            <button onClick={() => router.back()} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '24px', fontSize: '0.92rem', fontWeight: 600 }}>
                <ChevronLeft size={20} /> Back to Directory
            </button>

            <div style={{ background: 'var(--surface-color)', padding: '36px 32px', borderRadius: '24px', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(4, 122, 85, 0.1)', color: 'var(--primary-color-light)', padding: '4px 12px', borderRadius: '16px', fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
                    <Building size={14} /> Community Addition
                </div>
                <h1 style={{ fontSize: '1.9rem', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>Register Your Mosque</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', marginBottom: '32px', lineHeight: 1.5 }}>
                    Add your local Masjid to the Prayagraj (Allahabad) Salah Time platform. Submissions are reviewed for accuracy before being published.
                </p>

                {error && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', border: '1px solid rgba(239, 68, 68, 0.25)', padding: '16px', borderRadius: '14px', marginBottom: '24px', fontSize: '0.92rem' }}>
                        <ShieldAlert size={20} style={{ flexShrink: 0 }} />
                        <div><strong>Error:</strong> {error}</div>
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                    {/* Maps Link Input — FIRST: paste link to auto-fill everything */}
                    <div>
                        <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)' }}>
                            Google Maps or Apple Maps Link <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '10px', lineHeight: 1.4 }}>
                            Paste a Google or Apple Maps link to auto-fill the mosque name, area, address and coordinates below.
                        </p>
                        <div style={{ position: 'relative', display: 'flex', gap: '8px' }}>
                            <div style={{ position: 'relative', flex: 1 }}>
                                <LinkIcon size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type="text"
                                    name="google_maps_link"
                                    required
                                    value={mapLink}
                                    placeholder="Paste Google Maps or Apple Maps link..."
                                    onChange={(e) => processMapLinkChange(e.target.value)}
                                    onBlur={() => {
                                        const cleaned = cleanInputMapText(mapLink);
                                        if (cleaned && !latitude && !isResolvingLink) {
                                            processMapLinkResolve(cleaned);
                                        }
                                    }}
                                    onPaste={(e) => {
                                        try {
                                            const pasted = e.clipboardData?.getData('text');
                                            if (pasted && pasted.trim()) {
                                                const cleaned = cleanInputMapText(pasted);
                                                setMapLink(cleaned);
                                                processMapLinkResolve(cleaned);
                                            }
                                        } catch {
                                            // fallback to native paste
                                        }
                                    }}
                                    style={{
                                        width: '100%',
                                        padding: '13px 14px 13px 44px',
                                        borderRadius: '12px',
                                        border: '1px solid var(--border-color)',
                                        outline: 'none',
                                        background: 'var(--bg-color)',
                                        color: 'var(--text-primary)',
                                        fontSize: '0.95rem'
                                    }}
                                />
                                {isResolvingLink && (
                                    <Loader2 size={18} className="animate-spin" style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--primary-color-light)' }} />
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => processMapLinkResolve(mapLink)}
                                disabled={isResolvingLink || !mapLink.trim()}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '0 16px',
                                    borderRadius: '12px',
                                    border: 'none',
                                    background: 'var(--primary-color)',
                                    color: 'white',
                                    fontWeight: 600,
                                    fontSize: '0.88rem',
                                    cursor: mapLink.trim() ? 'pointer' : 'not-allowed',
                                    opacity: mapLink.trim() && !isResolvingLink ? 1 : 0.6,
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                <Sparkles size={16} /> Fetch
                            </button>
                        </div>

                        {/* Status Feedback Badge */}
                        {statusFeedback && (
                            <div style={{
                                marginTop: '10px',
                                padding: '10px 14px',
                                borderRadius: '10px',
                                fontSize: '0.85rem',
                                fontWeight: 600,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                background: statusFeedback.type === 'success' ? 'rgba(4, 122, 85, 0.12)' : statusFeedback.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                                color: statusFeedback.type === 'success' ? 'var(--primary-color-light)' : statusFeedback.type === 'error' ? '#EF4444' : '#3B82F6',
                                border: `1px solid ${statusFeedback.type === 'success' ? 'rgba(4, 122, 85, 0.25)' : statusFeedback.type === 'error' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(59, 130, 246, 0.25)'}`
                            }}>
                                {statusFeedback.text}
                            </div>
                        )}
                    </div>

                    <hr style={{ border: 'none', borderTop: '1px dashed var(--border-color)', margin: '4px 0' }} />

                    {/* Auto-filled Mosque Details */}
                    <div>
                        <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                            Mosque Name <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        <div style={{ position: 'relative' }}>
                            <Building size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input name="name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jama Masjid, Kydganj" style={{ width: '100%', padding: '13px 14px 13px 44px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.98rem' }} />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                            Area / Neighborhood <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        <div style={{ position: 'relative' }}>
                            <MapPin size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input name="area" type="text" required value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Chowk, Civil Lines, Kareli" style={{ width: '100%', padding: '13px 14px 13px 44px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.98rem' }} />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                            Full Address <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        <textarea name="address" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full street address in Prayagraj..." style={{ width: '100%', padding: '13px 14px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.98rem', minHeight: '80px', resize: 'vertical' }} />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-muted)' }}>Latitude (Auto)</label>
                            <input name="latitude" type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="e.g. 25.4358" style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.94rem' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-muted)' }}>Longitude (Auto)</label>
                            <input name="longitude" type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="e.g. 81.8463" style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.94rem' }} />
                        </div>
                    </div>

                    <hr style={{ border: 'none', borderTop: '1px dashed var(--border-color)', margin: '4px 0' }} />

                    {/* Facilities Section */}
                    <div>
                        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '14px', color: 'var(--text-primary)' }}>Available Facilities</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '14px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                                <input type="checkbox" name="wudu" style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color-light)' }} />
                                <Droplets size={16} color="var(--primary-color-light)" /> Wudu Area
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                                <input type="checkbox" name="womens" style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color-light)' }} />
                                <Users size={16} color="var(--primary-color-light)" /> Women's Section
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                                <input type="checkbox" name="ac" style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color-light)' }} />
                                <Wind size={16} color="var(--primary-color-light)" /> Air Conditioning
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                                <input type="checkbox" name="wheelchair" style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color-light)' }} />
                                <Accessibility size={16} color="var(--primary-color-light)" /> Wheelchair Access
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                                <input type="checkbox" name="parking" style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color-light)' }} />
                                <ParkingCircle size={16} color="var(--primary-color-light)" /> Parking
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                                <input type="checkbox" name="library" style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color-light)' }} />
                                <BookOpen size={16} color="var(--primary-color-light)" /> Library
                            </label>
                        </div>
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', marginTop: '12px', padding: '15px', fontSize: '1.02rem', borderRadius: 'var(--border-radius)' }}>
                        {loading ? 'Submitting Registration...' : 'Submit Mosque for Review'}
                    </button>
                    <p style={{ textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        By submitting, you confirm that all information provided is accurate and truthful.
                    </p>
                </form>
            </div>
        </main>
    );
}
