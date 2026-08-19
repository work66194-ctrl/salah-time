'use client';

import { useState, useRef } from 'react';
import {
    X, Camera, UploadCloud, Sparkles, CheckCircle2,
    AlertCircle, Loader2, Clock, Building, Check, ArrowRight
} from 'lucide-react';
import { extractPrayerBoardFromImage, ExtractedClockData } from '@/app/actions/extractPrayerBoard';
import { submitTimeSuggestion } from '@/app/actions/suggestTime';
import { format12Hour } from '@/lib/utils';
import styles from './ScanClockBoardModal.module.css';

interface ScanClockBoardModalProps {
    isOpen: boolean;
    onClose: () => void;
    preselectedMosqueId?: string;
    preselectedMosqueName?: string;
    onApplied?: (data: { mosqueId: string; prayers: ExtractedClockData; mosqueName?: string; area?: string }) => void;
}

// Helper to compress large smartphone photos in browser to max 1200px / ~150KB
function compressImage(file: File, maxDim = 1200, quality = 0.85): Promise<string> {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    if (width > height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(e.target?.result as string);
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);
                const compressed = canvas.toDataURL('image/jpeg', quality);
                resolve(compressed);
            };
            img.onerror = () => resolve(e.target?.result as string);
            img.src = e.target?.result as string;
        };
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
    });
}

export default function ScanClockBoardModal({
    isOpen,
    onClose,
    preselectedMosqueId,
    preselectedMosqueName,
    onApplied
}: ScanClockBoardModalProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

    const [step, setStep] = useState<'upload' | 'scanning' | 'review' | 'success'>('upload');
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [extracted, setExtracted] = useState<ExtractedClockData>({});
    const [selectedMosqueId, setSelectedMosqueId] = useState<string>(preselectedMosqueId || '');
    const [matchedMosqueName, setMatchedMosqueName] = useState<string>(preselectedMosqueName || '');
    const [availableMosques, setAvailableMosques] = useState<Array<{ id: string; name: string; area?: string }>>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string>('');

    if (!isOpen) return null;

    const handleFileSelect = async (file: File) => {
        if (!file.type.startsWith('image/')) {
            setErrorMessage('Please select a valid image file (JPG, PNG, WebP).');
            return;
        }

        setErrorMessage('');
        setStep('scanning');

        try {
            // Instant client-side compression for smartphone camera shots
            const compressedBase64 = await compressImage(file, 1200, 0.85);
            setImagePreview(compressedBase64);

            const res = await extractPrayerBoardFromImage(compressedBase64, 'image/jpeg');
            if (!res.success || !res.extracted) {
                setErrorMessage(res.error || 'Failed to extract prayer times. Please try a clearer photo.');
                setStep('upload');
                return;
            }

            setExtracted(res.extracted);
            if (res.availableMosques) {
                setAvailableMosques(res.availableMosques);
            }

            // Determine which mosque to select
            if (preselectedMosqueId) {
                setSelectedMosqueId(preselectedMosqueId);
                setMatchedMosqueName(preselectedMosqueName || '');
            } else if (res.matchedMosque) {
                setSelectedMosqueId(res.matchedMosque.id);
                setMatchedMosqueName(res.matchedMosque.name);
            } else if (res.extracted.mosque_name) {
                setMatchedMosqueName(res.extracted.mosque_name);
            }

            setStep('review');
        } catch (err: any) {
            setErrorMessage(err?.message || 'Error processing image.');
            setStep('upload');
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    };

    const handleTimeChange = (field: keyof ExtractedClockData, value: string) => {
        setExtracted(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSubmit = async () => {
        if (!selectedMosqueId && !onApplied) {
            setErrorMessage('Please select a mosque from the list to apply these prayer times.');
            return;
        }

        setIsSubmitting(true);
        setErrorMessage('');

        try {
            if (onApplied) {
                onApplied({
                    mosqueId: selectedMosqueId,
                    prayers: extracted,
                    mosqueName: extracted.mosque_name || undefined,
                    area: extracted.area || undefined
                });
                setStep('success');
                setTimeout(() => {
                    handleReset();
                    onClose();
                }, 2000);
                return;
            }

            // Submit suggestions for each updated prayer
            const pairs: Array<{ key: string; name: string; time: string | null | undefined }> = [
                { key: 'fajr_adhan', name: 'Fajr Adhan', time: extracted.fajr_adhan },
                { key: 'fajr_iqamah', name: 'Fajr Jamat', time: extracted.fajr_iqamah },
                { key: 'dhuhr_adhan', name: 'Dhuhr Adhan', time: extracted.dhuhr_adhan },
                { key: 'dhuhr_iqamah', name: 'Dhuhr Jamat', time: extracted.dhuhr_iqamah },
                { key: 'asr_adhan', name: 'Asr Adhan', time: extracted.asr_adhan },
                { key: 'asr_iqamah', name: 'Asr Jamat', time: extracted.asr_iqamah },
                { key: 'maghrib_adhan', name: 'Maghrib Adhan', time: extracted.maghrib_adhan },
                { key: 'maghrib_iqamah', name: 'Maghrib Jamat', time: extracted.maghrib_iqamah },
                { key: 'isha_adhan', name: 'Isha Adhan', time: extracted.isha_adhan },
                { key: 'isha_iqamah', name: 'Isha Jamat', time: extracted.isha_iqamah },
                { key: 'jumuah_khutbah', name: "Jumu'ah Khutbah", time: extracted.jumuah_khutbah },
                { key: 'jumuah_iqamah', name: "Jumu'ah Jamat", time: extracted.jumuah_iqamah },
            ];

            const validPairs = pairs.filter(p => p.time && /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(p.time));

            for (const p of validPairs) {
                await submitTimeSuggestion(selectedMosqueId, p.key, p.time!);
            }

            setIsSubmitting(false);
            setStep('success');
            setTimeout(() => {
                handleReset();
                onClose();
            }, 2500);

        } catch (err: any) {
            setIsSubmitting(false);
            setErrorMessage(err?.message || 'Failed to submit timetable update.');
        }
    };

    const handleReset = () => {
        setStep('upload');
        setImagePreview(null);
        setExtracted({});
        setErrorMessage('');
        setIsSubmitting(false);
    };

    const prayerRows = [
        { label: 'Fajr', adhanKey: 'fajr_adhan' as const, iqamahKey: 'fajr_iqamah' as const },
        { label: 'Dhuhr', adhanKey: 'dhuhr_adhan' as const, iqamahKey: 'dhuhr_iqamah' as const },
        { label: 'Asr', adhanKey: 'asr_adhan' as const, iqamahKey: 'asr_iqamah' as const },
        { label: 'Maghrib', adhanKey: 'maghrib_adhan' as const, iqamahKey: 'maghrib_iqamah' as const },
        { label: 'Isha', adhanKey: 'isha_adhan' as const, iqamahKey: 'isha_iqamah' as const },
        { label: "Jumu'ah", adhanKey: 'jumuah_khutbah' as const, iqamahKey: 'jumuah_iqamah' as const },
    ];

    return (
        <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className={styles.modal}>
                {/* Close Button */}
                <button onClick={onClose} className={styles.closeBtn} aria-label="Close modal">
                    <X size={18} />
                </button>

                {/* Header */}
                <div className={styles.header}>
                    <div className={styles.badge}>
                        <Sparkles size={14} /> AI Clock Board Scanner
                    </div>
                    <h2 className={styles.title}>Scan Mosque Clock Timetable</h2>
                    <p className={styles.subtitle}>
                        Take a photo of any digital Masjid LED clock board to instantly recognize and extract all Salah timings.
                    </p>
                </div>

                {errorMessage && (
                    <div className={styles.errorBanner}>
                        <AlertCircle size={18} style={{ flexShrink: 0 }} />
                        <span>{errorMessage}</span>
                    </div>
                )}

                {/* Hidden File Inputs */}
                <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                />
                <input
                    type="file"
                    ref={cameraInputRef}
                    accept="image/*"
                    capture="environment"
                    style={{ display: 'none' }}
                    onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                />

                {/* Step 1: Upload & Camera */}
                {step === 'upload' && (
                    <div
                        className={styles.dropzone}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <div className={styles.uploadIconWrap}>
                            <UploadCloud size={32} />
                        </div>
                        <div className={styles.dropzoneTitle}>Upload or Snap Clock Board Photo</div>
                        <div className={styles.dropzoneDesc}>Supports photos of LED digital clock boards, wall posters & timetables</div>

                        <div className={styles.uploadBtns} onClick={(e) => e.stopPropagation()}>
                            <button
                                type="button"
                                className={styles.uploadBtn}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <UploadCloud size={16} /> Choose File
                            </button>
                            <button
                                type="button"
                                className={styles.uploadBtn}
                                style={{ background: '#059669' }}
                                onClick={() => cameraInputRef.current?.click()}
                            >
                                <Camera size={16} /> Take Photo
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 2: Scanning & AI Vision Analysis */}
                {step === 'scanning' && (
                    <div className={styles.scannerWrap}>
                        {imagePreview && (
                            <div className={styles.scannerPreview}>
                                <img src={imagePreview} alt="Clock board upload" />
                                <div className={styles.scanLine} />
                            </div>
                        )}
                        <Loader2 size={36} className={styles.spinnerIcon} />
                        <div className={styles.scannerTitle}>Analyzing Digital Clock Board...</div>
                        <div className={styles.scannerDesc}>
                            Reading LED digits, detecting mosque name, and parsing Adhan/Jamat schedule with AI.
                        </div>
                        <div className={styles.scannerProgressBar}>
                            <div className={styles.scannerProgressFill} />
                        </div>
                        <button
                            type="button"
                            onClick={handleReset}
                            className={styles.cancelScanBtn}
                        >
                            <X size={14} /> Cancel & Choose Another Photo
                        </button>
                    </div>
                )}

                {/* Step 3: Review & Apply */}
                {step === 'review' && (
                    <div className={styles.resultSection}>
                        {/* Matched Mosque Header */}
                        <div className={styles.matchedMosqueCard}>
                            <div className={styles.mosqueInfo}>
                                <span className={styles.mosqueMatchedLabel}>Target Mosque</span>
                                <span className={styles.mosqueMatchedName}>
                                    {availableMosques.find(m => m.id === selectedMosqueId)?.name || matchedMosqueName || 'Select Mosque'}
                                </span>
                                {extracted.area && (
                                    <span className={styles.mosqueMatchedArea}>📍 Detected: {extracted.area}</span>
                                )}
                            </div>

                            {availableMosques.length > 0 && (
                                <select
                                    value={selectedMosqueId}
                                    onChange={(e) => setSelectedMosqueId(e.target.value)}
                                    className={styles.mosqueSelect}
                                    aria-label="Change target mosque"
                                >
                                    <option value="">Select Mosque...</option>
                                    {availableMosques.map(m => (
                                        <option key={m.id} value={m.id}>
                                            {m.name} {m.area ? `(${m.area})` : ''}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>

                        {/* Extracted Timetable Grid */}
                        <div className={styles.timesTable}>
                            <div className={styles.tableHeader}>
                                <span>Prayer</span>
                                <span style={{ textAlign: 'center' }}>Adhan (Azan)</span>
                                <span style={{ textAlign: 'center' }}>Jamat (Iqamah)</span>
                            </div>

                            {prayerRows.map(row => {
                                const adhanVal = extracted[row.adhanKey] || '';
                                const iqamahVal = extracted[row.iqamahKey] || '';
                                return (
                                    <div key={row.label} className={styles.prayerRow}>
                                        <div className={styles.prayerLabel}>{row.label}</div>
                                        <div>
                                            <input
                                                type="time"
                                                value={adhanVal}
                                                onChange={(e) => handleTimeChange(row.adhanKey, e.target.value)}
                                                className={styles.timeInput}
                                            />
                                        </div>
                                        <div>
                                            <input
                                                type="time"
                                                value={iqamahVal}
                                                onChange={(e) => handleTimeChange(row.iqamahKey, e.target.value)}
                                                className={styles.timeInput}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', gap: 10 }}>
                            <button
                                type="button"
                                onClick={handleReset}
                                className={styles.uploadBtn}
                                style={{ background: 'var(--bg-color)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', boxShadow: 'none' }}
                            >
                                Re-scan
                            </button>
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={isSubmitting}
                                className={styles.submitBtn}
                                style={{ flex: 1, marginTop: 0 }}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" /> Submitting...
                                    </>
                                ) : (
                                    <>
                                        <Check size={18} /> Confirm & Apply Timetable
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 4: Success View */}
                {step === 'success' && (
                    <div className={styles.successCard}>
                        <div className={styles.successIcon}>
                            <CheckCircle2 size={36} />
                        </div>
                        <h3 className={styles.successTitle}>Timetable Submitted!</h3>
                        <p className={styles.successDesc}>
                            Jazakallah Khair! The extracted prayer times have been successfully sent to the mosque timetable.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
