'use client';

import { useState, useEffect } from 'react';
import { X, ChevronUp, ChevronDown, Check, Clock, Sparkles, Loader2, CheckCircle2 } from 'lucide-react';
import { format12Hour } from '@/lib/utils';
import styles from './SuggestTimeModal.module.css';

interface SuggestTimeModalProps {
    isOpen: boolean;
    onClose: () => void;
    prayerName: string;
    fieldKey: string;
    currentTimeString: string;
    onSubmit: (newTime24: string) => Promise<{ success?: boolean; error?: string }>;
}

// Convert "17:30" -> { hour: 5, minute: 30, ampm: 'PM' }
function parse24Hour(time24: string) {
    if (!time24 || !time24.includes(':')) {
        return { hour: 5, minute: 0, ampm: 'AM' };
    }
    const [hStr, mStr] = time24.split(':');
    let h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10) || 0;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return { hour: h, minute: m, ampm };
}

// Convert { hour: 5, minute: 30, ampm: 'PM' } -> "17:30"
function to24HourString(hour: number, minute: number, ampm: string): string {
    let h = hour;
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    const hh = String(h).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    return `${hh}:${mm}`;
}

export default function SuggestTimeModal({
    isOpen,
    onClose,
    prayerName,
    currentTimeString,
    onSubmit
}: SuggestTimeModalProps) {
    const [hour, setHour] = useState(5);
    const [minute, setMinute] = useState(0);
    const [ampm, setAmpm] = useState<'AM' | 'PM'>('AM');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        if (isOpen) {
            setSubmitSuccess(false);
            setErrorMessage('');
            const parsed = parse24Hour(currentTimeString);
            setHour(parsed.hour);
            setMinute(parsed.minute);
            setAmpm(parsed.ampm as 'AM' | 'PM');
        }
    }, [isOpen, currentTimeString]);

    if (!isOpen) return null;

    const current24 = to24HourString(hour, minute, ampm);

    // Calculate time difference badge
    const getDiffBadge = () => {
        if (!currentTimeString || !currentTimeString.includes(':')) {
            return null;
        }
        const [origH, origM] = currentTimeString.split(':').map(Number);
        const [newH, newM] = current24.split(':').map(Number);

        const origTotal = origH * 60 + origM;
        const newTotal = newH * 60 + newM;
        const diff = newTotal - origTotal;

        if (diff === 0) {
            return <span className={`${styles.diffBadge} ${styles.diffBadgeNeutral}`}>No Change</span>;
        }
        const sign = diff > 0 ? '+' : '';
        return (
            <span className={styles.diffBadge}>
                {sign}{diff} min difference
            </span>
        );
    };

    const handleHourStep = (delta: number) => {
        setHour(prev => {
            let next = prev + delta;
            if (next > 12) next = 1;
            if (next < 1) next = 12;
            return next;
        });
    };

    const handleMinuteStep = (delta: number) => {
        setMinute(prev => {
            let next = prev + delta;
            if (next >= 60) next = 0;
            if (next < 0) next = 55;
            return next;
        });
    };

    const applyMinuteOffset = (offset: number) => {
        const [hStr, mStr] = current24.split(':');
        const totalMinutes = (parseInt(hStr, 10) * 60 + parseInt(mStr, 10) + offset + 1440) % 1440;
        const newH24 = Math.floor(totalMinutes / 60);
        const newM = totalMinutes % 60;

        let h12 = newH24 % 12;
        if (h12 === 0) h12 = 12;
        const newAmpm = newH24 >= 12 ? 'PM' : 'AM';

        setHour(h12);
        setMinute(newM);
        setAmpm(newAmpm);
    };

    const resetToOriginal = () => {
        const parsed = parse24Hour(currentTimeString);
        setHour(parsed.hour);
        setMinute(parsed.minute);
        setAmpm(parsed.ampm as 'AM' | 'PM');
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        setErrorMessage('');
        try {
            const res = await onSubmit(current24);
            setIsSubmitting(false);
            if (res?.success) {
                setSubmitSuccess(true);
                setTimeout(() => {
                    onClose();
                }, 2200);
            } else {
                setErrorMessage(res?.error || 'Failed to submit suggestion');
            }
        } catch (err: any) {
            setIsSubmitting(false);
            setErrorMessage(err?.message || 'Failed to submit suggestion');
        }
    };

    return (
        <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className={styles.modal3d}>
                {/* Mobile Drag Indicator */}
                <div className={styles.grabHandle} />

                {/* Close Button */}
                <button onClick={onClose} className={styles.closeBtn} aria-label="Close modal">
                    <X size={18} />
                </button>

                {submitSuccess ? (
                    <div className={styles.successCard}>
                        <div className={styles.successIconWrapper}>
                            <CheckCircle2 size={40} color="#34d399" />
                        </div>
                        <h3 className={styles.successTitle}>Suggestion Submitted!</h3>
                        <p className={styles.successText}>
                            Jazakallah Khair! Your update for <strong>{prayerName}</strong> has been sent to mosque administrators for verification.
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Header */}
                        <div className={styles.header}>
                            <div className={styles.headerBadge}>
                                <Sparkles size={14} /> Community Salah Update
                            </div>
                            <h2 className={styles.title}>Suggest Time Change</h2>
                            <p className={styles.subtitle}>
                                Know a more accurate time for <strong style={{ color: '#34d399' }}>{prayerName}</strong>?
                            </p>
                        </div>

                        {/* Current Time Display Card */}
                        <div className={styles.currentBox}>
                            <span className={styles.currentLabel}>Current Timetable</span>
                            <span className={styles.currentTimeVal}>
                                {currentTimeString ? (format12Hour(currentTimeString) || currentTimeString) : 'Not Specified'}
                            </span>
                        </div>

                        {/* 3D Digital Time Selector */}
                        <div className={styles.clockContainer}>
                            <div className={styles.clockHeader}>
                                <span className={styles.clockLabel}>
                                    <Clock size={14} style={{ display: 'inline', marginRight: 5, verticalAlign: -2 }} />
                                    Target Time
                                </span>
                                {getDiffBadge()}
                            </div>

                            <div className={styles.stepperRow}>
                                {/* Hours Stepper */}
                                <div className={styles.digitBlock}>
                                    <button
                                        type="button"
                                        onClick={() => handleHourStep(1)}
                                        className={styles.stepperBtn}
                                        aria-label="Increase hour"
                                    >
                                        <ChevronUp size={20} />
                                    </button>
                                    <div className={styles.digitCard}>
                                        {String(hour).padStart(2, '0')}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleHourStep(-1)}
                                        className={styles.stepperBtn}
                                        aria-label="Decrease hour"
                                    >
                                        <ChevronDown size={20} />
                                    </button>
                                </div>

                                <div className={styles.colon}>:</div>

                                {/* Minutes Stepper */}
                                <div className={styles.digitBlock}>
                                    <button
                                        type="button"
                                        onClick={() => handleMinuteStep(5)}
                                        className={styles.stepperBtn}
                                        aria-label="Increase minutes"
                                    >
                                        <ChevronUp size={20} />
                                    </button>
                                    <div className={styles.digitCard}>
                                        {String(minute).padStart(2, '0')}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleMinuteStep(-5)}
                                        className={styles.stepperBtn}
                                        aria-label="Decrease minutes"
                                    >
                                        <ChevronDown size={20} />
                                    </button>
                                </div>

                                {/* AM / PM 3D Toggle */}
                                <div className={styles.ampmWrapper}>
                                    <button
                                        type="button"
                                        onClick={() => setAmpm('AM')}
                                        className={`${styles.ampmBtn} ${ampm === 'AM' ? styles.ampmBtnActive : ''}`}
                                    >
                                        AM
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAmpm('PM')}
                                        className={`${styles.ampmBtn} ${ampm === 'PM' ? styles.ampmBtnActive : ''}`}
                                    >
                                        PM
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Quick 3D Adjustment Chips */}
                        <div className={styles.quickChipsLabel}>Quick Adjustments</div>
                        <div className={styles.quickChipsRow}>
                            <button type="button" onClick={() => applyMinuteOffset(-15)} className={styles.quickChip}>-15 min</button>
                            <button type="button" onClick={() => applyMinuteOffset(-5)} className={styles.quickChip}>-5 min</button>
                            <button type="button" onClick={resetToOriginal} className={styles.quickChip} style={{ color: '#94a3b8' }}>Reset</button>
                            <button type="button" onClick={() => applyMinuteOffset(5)} className={styles.quickChip}>+5 min</button>
                            <button type="button" onClick={() => applyMinuteOffset(10)} className={styles.quickChip}>+10 min</button>
                            <button type="button" onClick={() => applyMinuteOffset(15)} className={styles.quickChip}>+15 min</button>
                        </div>

                        {errorMessage && (
                            <div style={{
                                background: 'rgba(239, 68, 68, 0.15)',
                                color: '#f87171',
                                border: '1px solid rgba(239, 68, 68, 0.3)',
                                padding: '10px 14px',
                                borderRadius: '12px',
                                fontSize: '0.85rem',
                                marginBottom: '16px',
                                textAlign: 'center',
                                fontWeight: 600
                            }}>
                                {errorMessage}
                            </div>
                        )}

                        {/* 3D Push Button */}
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className={styles.submitBtn3d}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 size={20} className="animate-spin" /> Submitting...
                                </>
                            ) : (
                                <>
                                    <Check size={20} /> Submit Suggestion
                                </>
                            )}
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
