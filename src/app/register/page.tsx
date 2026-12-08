'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, MapPin, Building, Droplets, Wind, ParkingCircle, Accessibility, Users, BookOpen, CheckCircle2, ShieldAlert, Camera, Sparkles, Navigation, Loader2 } from 'lucide-react';
import { submitMosqueRegistration } from '../actions/registerMosque';
import ScanClockBoardModal from '@/components/ScanClockBoardModal';
import GoogleMapsCoordinateExtractor, { ExtractedDetails } from '@/components/GoogleMapsCoordinateExtractor';

export default function RegisterMosque() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [isScanModalOpen, setIsScanModalOpen] = useState(false);
    const [name, setName] = useState('');
    const [area, setArea] = useState('');
    const [city, setCity] = useState('');
    const [country, setCountry] = useState('');
    const [address, setAddress] = useState('');
    const [mapLink, setMapLink] = useState('');
    const [latitude, setLatitude] = useState('');
    const [longitude, setLongitude] = useState('');
    const [gpsLoading, setGpsLoading] = useState(false);
    const [gpsError, setGpsError] = useState<string | null>(null);
    const [gpsSuccess, setGpsSuccess] = useState<string | null>(null);

    const handleFetchCurrentCoordinates = () => {
        if (typeof window === 'undefined' || !('geolocation' in navigator)) {
            setGpsError('Geolocation is not supported by your browser.');
            return;
        }

        if (!window.isSecureContext) {
            setGpsError('GPS access requires a secure (HTTPS) connection or localhost. Please paste a Google Maps link instead.');
            return;
        }

        setGpsLoading(true);
        setGpsError(null);
        setGpsSuccess(null);

        const onPositionSuccess = async (pos: GeolocationPosition) => {
            const lat = Number(pos.coords.latitude.toFixed(6));
            const lng = Number(pos.coords.longitude.toFixed(6));
            const accuracy = pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null;
            const generatedMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

            setLatitude(lat.toString());
            setLongitude(lng.toString());
            setMapLink(generatedMapsUrl);

            let resolvedLocationLabel = '';

            try {
                const res = await fetch(`/api/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.success) {
                        if (data.area) setArea(data.area);
                        if (data.city) setCity(data.city);
                        if (data.country) setCountry(data.country);
                        if (data.address) setAddress(data.address);
                        resolvedLocationLabel = [data.area, data.city].filter(Boolean).join(', ');
                    }
                }
            } catch {
                // Coordinates are already populated even if reverse geocoding fails
            } finally {
                setGpsLoading(false);
                setGpsSuccess(
                    `Fetched current coordinates (${lat}, ${lng})${resolvedLocationLabel ? ` • ${resolvedLocationLabel}` : ''}${accuracy ? ` • Accuracy ~${accuracy}m` : ''}`
                );
            }
        };

        const onPositionError = (err: GeolocationPositionError, allowFallback: boolean) => {
            // Desktop browsers often fail with enableHighAccuracy: true; retry with network/Wi-Fi accuracy
            if (allowFallback && (err.code === err.POSITION_UNAVAILABLE || err.code === err.TIMEOUT)) {
                navigator.geolocation.getCurrentPosition(
                    onPositionSuccess,
                    (fallbackErr) => onPositionError(fallbackErr, false),
                    { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 }
                );
                return;
            }

            setGpsLoading(false);
            if (err.code === err.PERMISSION_DENIED) {
                setGpsError('Location permission denied. Please allow location access in your browser settings.');
            } else if (err.code === err.POSITION_UNAVAILABLE) {
                setGpsError('Unable to determine your current location. Check device Location Services or paste a Google Maps link.');
            } else if (err.code === err.TIMEOUT) {
                setGpsError('Location request timed out. Please try again or paste a Google Maps link.');
            } else {
                setGpsError('Could not fetch current coordinates.');
            }
        };

        navigator.geolocation.getCurrentPosition(
            onPositionSuccess,
            (err) => onPositionError(err, true),
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    };

    const handleCoordinatesExtracted = (details: ExtractedDetails) => {
        setLatitude(details.latitude.toString());
        setLongitude(details.longitude.toString());
        if (details.name) setName(details.name);
        if (details.area) setArea(details.area);
        if (details.city) setCity(details.city);
        if (details.country) setCountry(details.country);
        if (details.address) setAddress(details.address);
        if (details.url) setMapLink(details.url);
    };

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
            setCity('');
            setCountry('');
            setAddress('');
            setMapLink('');
            setLatitude('');
            setLongitude('');
            setGpsError(null);
            setGpsSuccess(null);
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
                    Back to Mosques
                </button>
            </main>
        );
    }

    return (
        <main style={{ padding: '40px 16px 80px', maxWidth: '680px', margin: '0 auto' }}>
            <button
                onClick={() => router.back()}
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    fontWeight: 600,
                    fontSize: '0.92rem',
                    cursor: 'pointer',
                    marginBottom: '24px',
                    padding: '6px 0'
                }}
            >
                <ChevronLeft size={18} /> Back
            </button>

            <div style={{ background: 'var(--surface-color)', padding: '36px 32px', borderRadius: '24px', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(4, 122, 85, 0.1)', color: 'var(--primary-color-light)', padding: '4px 12px', borderRadius: '16px', fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
                    <Building size={14} /> Community Addition
                </div>
                <h1 style={{ fontSize: '1.9rem', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>Register Your Mosque</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', marginBottom: '32px', lineHeight: 1.5 }}>
                    Add your local Masjid to the Worldwide Salah Time platform. Submissions are reviewed for accuracy before being published.
                </p>

                {error && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', border: '1px solid rgba(239, 68, 68, 0.25)', padding: '16px', borderRadius: '14px', marginBottom: '24px', fontSize: '0.92rem' }}>
                        <ShieldAlert size={20} style={{ flexShrink: 0 }} />
                        <div><strong>Error:</strong> {error}</div>
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                    {/* Google Maps Extractor Component */}
                    <GoogleMapsCoordinateExtractor
                        label="Google Maps Link"
                        placeholder="Paste Google Maps link from any city/country (e.g. https://maps.app.goo.gl/...)"
                        initialUrl={mapLink}
                        required={!latitude || !longitude}
                        name="google_maps_link"
                        onCoordinatesExtracted={handleCoordinatesExtracted}
                    />

                    {/* OR Option: Fetch Current GPS Coordinates */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '-10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-muted)', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                            <span style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
                            <span>OR</span>
                            <span style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
                        </div>

                        <button
                            type="button"
                            onClick={handleFetchCurrentCoordinates}
                            disabled={gpsLoading}
                            style={{
                                width: '100%',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                border: '1.5px solid var(--primary-color)',
                                background: 'rgba(4, 122, 85, 0.08)',
                                color: 'var(--primary-color-light)',
                                fontWeight: 700,
                                fontSize: '0.94rem',
                                cursor: gpsLoading ? 'wait' : 'pointer',
                                opacity: gpsLoading ? 0.75 : 1,
                                transition: 'all 0.2s ease'
                            }}
                        >
                            {gpsLoading ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    <span>Fetching Current Coordinates...</span>
                                </>
                            ) : (
                                <>
                                    <Navigation size={18} />
                                    <span>Fetch Current Coordinates (Use My GPS Location)</span>
                                </>
                            )}
                        </button>

                        {gpsSuccess && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(4, 122, 85, 0.1)', border: '1px solid rgba(4, 122, 85, 0.28)', color: 'var(--primary-color-light)', fontSize: '0.85rem', fontWeight: 600 }}>
                                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                                <span>{gpsSuccess}</span>
                            </div>
                        )}

                        {gpsError && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.25)', color: '#EF4444', fontSize: '0.85rem', fontWeight: 600 }}>
                                <ShieldAlert size={16} style={{ flexShrink: 0 }} />
                                <span>{gpsError}</span>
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
                            <input name="name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jama Masjid / East London Mosque / Islamic Center" style={{ width: '100%', padding: '13px 14px 13px 44px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.98rem' }} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '14px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                                Area / Neighborhood
                            </label>
                            <input name="area" type="text" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Whitechapel / Kareli / Downtown" style={{ width: '100%', padding: '13px 14px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.94rem' }} />
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                                City
                            </label>
                            <input name="city" type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. London / Dubai / Prayagraj" style={{ width: '100%', padding: '13px 14px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.94rem' }} />
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                                Country
                            </label>
                            <input name="country" type="text" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g. United Kingdom / UAE / India" style={{ width: '100%', padding: '13px 14px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.94rem' }} />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                            Full Address <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        <textarea name="address" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full street address..." style={{ width: '100%', padding: '13px 14px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.98rem', minHeight: '80px', resize: 'vertical' }} />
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

            <ScanClockBoardModal
                isOpen={isScanModalOpen}
                onClose={() => setIsScanModalOpen(false)}
                onApplied={(data) => {
                    if (data.mosqueName) setName(data.mosqueName);
                    if (data.area) setArea(data.area);
                }}
            />
        </main>
    );
}
