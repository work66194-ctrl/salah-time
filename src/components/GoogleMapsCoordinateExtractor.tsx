'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Loader2, CheckCircle2, AlertCircle, RefreshCw, Link as LinkIcon, ExternalLink } from 'lucide-react';
import { cleanRawMapInput, formatCoordinate } from '@/lib/googleMapsCoordinates';

export interface ExtractedDetails {
    latitude: number;
    longitude: number;
    name?: string;
    area?: string;
    city?: string;
    country?: string;
    address?: string;
    url: string;
}

interface GoogleMapsCoordinateExtractorProps {
    onCoordinatesExtracted?: (data: ExtractedDetails) => void;
    initialUrl?: string;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
    name?: string;
}

export default function GoogleMapsCoordinateExtractor({
    onCoordinatesExtracted,
    initialUrl = '',
    label = 'Google Maps Location Link',
    placeholder = 'Paste Google Maps link (e.g. https://maps.app.goo.gl/...)',
    disabled = false,
    required = false,
    name = 'google_maps_link'
}: GoogleMapsCoordinateExtractorProps) {
    const [urlInput, setUrlInput] = useState(initialUrl);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [extracted, setExtracted] = useState<ExtractedDetails | null>(null);
    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

    // Synchronize initialUrl if it changes externally
    useEffect(() => {
        if (initialUrl && initialUrl !== urlInput) {
            setUrlInput(initialUrl);
            setError(null);
            setExtracted(null);
        }
    }, [initialUrl]);

    // Clean up timer
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        };
    }, []);

    const performExtraction = async (inputToExtract: string) => {
        const cleaned = cleanRawMapInput(inputToExtract);
        if (!cleaned) {
            setError('Please paste a Google Maps link or enter coordinates.');
            setExtracted(null);
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const response = await fetch('/api/extract-coordinates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: cleaned })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                setError(data.error || 'Could not extract coordinates from this Google Maps link.');
                setExtracted(null);
            } else {
                const resultData: ExtractedDetails = {
                    latitude: data.latitude,
                    longitude: data.longitude,
                    name: data.name || undefined,
                    area: data.area || undefined,
                    city: data.city || undefined,
                    country: data.country || undefined,
                    address: data.address || undefined,
                    url: data.url || cleaned
                };
                setExtracted(resultData);
                setError(null);
                if (onCoordinatesExtracted) {
                    onCoordinatesExtracted(resultData);
                }
            }
        } catch (err: any) {
            setError('Network error: Unable to connect to coordinate resolution service.');
            setExtracted(null);
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (val: string) => {
        setUrlInput(val);
        const cleaned = cleanRawMapInput(val);

        if (!cleaned) {
            setError(null);
            setExtracted(null);
            return;
        }

        // Cancel previous timer
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        // Auto-extract on mobile keyboard paste or when user finishes typing URL
        if (cleaned.includes('http') || cleaned.includes('goo.gl') || cleaned.includes('maps') || /^-?\d{1,2}\.\d+/.test(cleaned)) {
            debounceTimerRef.current = setTimeout(() => {
                performExtraction(cleaned);
            }, 500);
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        try {
            const pasted = e.clipboardData?.getData('text');
            if (pasted && pasted.trim()) {
                const cleaned = cleanRawMapInput(pasted);
                setUrlInput(cleaned);
                performExtraction(cleaned);
            }
        } catch {
            // fallback
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            performExtraction(urlInput);
        }
    };

    return (
        <div style={{ width: '100%', marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {label} {required && <span style={{ color: '#EF4444' }}>*</span>}
                </label>
                {extracted?.url && (
                    <a
                        href={extracted.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                            fontSize: '0.8rem',
                            color: 'var(--primary-color-light)',
                            fontWeight: 600,
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                        }}
                    >
                        View on Map <ExternalLink size={12} />
                    </a>
                )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* Input + Button Row */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative', flex: '1 1 240px' }}>
                        <LinkIcon
                            size={18}
                            style={{
                                position: 'absolute',
                                left: '14px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                color: 'var(--text-muted)'
                            }}
                        />
                        <input
                            type="text"
                            name={name}
                            required={required}
                            disabled={disabled || isLoading}
                            value={urlInput}
                            placeholder={placeholder}
                            onChange={(e) => handleInputChange(e.target.value)}
                            onPaste={handlePaste}
                            onKeyDown={handleKeyDown}
                            onBlur={() => {
                                const cleaned = cleanRawMapInput(urlInput);
                                if (cleaned && !extracted && !isLoading) {
                                    performExtraction(cleaned);
                                }
                            }}
                            style={{
                                width: '100%',
                                padding: '13px 14px 13px 42px',
                                borderRadius: '12px',
                                border: error ? '1px solid #EF4444' : extracted ? '1px solid rgba(4, 122, 85, 0.4)' : '1px solid var(--border-color)',
                                outline: 'none',
                                background: 'var(--bg-color)',
                                color: 'var(--text-primary)',
                                fontSize: '0.94rem'
                            }}
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => performExtraction(urlInput)}
                        disabled={disabled || isLoading || !urlInput.trim()}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            padding: '12px 18px',
                            borderRadius: '12px',
                            border: 'none',
                            background: 'var(--primary-color)',
                            color: 'white',
                            fontWeight: 600,
                            fontSize: '0.9rem',
                            cursor: urlInput.trim() && !isLoading ? 'pointer' : 'not-allowed',
                            opacity: urlInput.trim() && !isLoading ? 1 : 0.6,
                            whiteSpace: 'nowrap',
                            minHeight: '48px',
                            flex: '0 0 auto'
                        }}
                    >
                        {isLoading ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                <span>Resolving...</span>
                            </>
                        ) : (
                            <>
                                <Sparkles size={16} />
                                <span>Extract Coordinates</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Success Card displaying Latitude & Longitude */}
                {extracted && (
                    <div
                        style={{
                            padding: '12px 16px',
                            borderRadius: '12px',
                            background: 'rgba(4, 122, 85, 0.08)',
                            border: '1px solid rgba(4, 122, 85, 0.25)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px',
                            animation: 'fadeIn 0.2s ease-in-out'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary-color-light)', fontWeight: 700, fontSize: '0.88rem' }}>
                            <CheckCircle2 size={18} />
                            <span>Coordinates Successfully Extracted</span>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '2px', fontSize: '0.9rem' }}>
                            <div>
                                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Latitude: </span>
                                <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '0.95rem' }}>
                                    {formatCoordinate(extracted.latitude).toFixed(6)}
                                </strong>
                            </div>
                            <div>
                                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Longitude: </span>
                                <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '0.95rem' }}>
                                    {formatCoordinate(extracted.longitude).toFixed(6)}
                                </strong>
                            </div>
                            {extracted.name && (
                                <div style={{ width: '100%', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                    📍 <strong>{extracted.name}</strong>
                                    {extracted.area ? ` (${extracted.area})` : ''}
                                </div>
                            )}
                            {extracted.address && (
                                <div style={{ width: '100%', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                    🏠 {extracted.address}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Error Banner with Retry */}
                {error && (
                    <div
                        style={{
                            padding: '10px 14px',
                            borderRadius: '10px',
                            background: 'rgba(239, 68, 68, 0.08)',
                            border: '1px solid rgba(239, 68, 68, 0.25)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            color: '#EF4444',
                            fontSize: '0.85rem',
                            fontWeight: 600
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <AlertCircle size={16} />
                            <span>{error}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => performExtraction(urlInput)}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: '#EF4444',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                textDecoration: 'underline'
                            }}
                        >
                            <RefreshCw size={12} /> Retry
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
