'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Compass, Sparkles, CheckCircle2, RotateCw, AlertCircle, Info, Vibrate } from 'lucide-react';
import { calculateAngleDifference, calculateHeadingFromOrientation, lerpAngle } from '@/lib/qiblaUtils';
import styles from './QiblaCompass.module.css';

interface QiblaCompassProps {
    qiblaBearing: number;
    cardinal: string;
    distanceKm: number;
    locationName: string;
    lat: number;
    lng: number;
}

export default function QiblaCompass({
    qiblaBearing,
    cardinal,
    distanceKm,
    locationName,
    lat,
    lng
}: QiblaCompassProps) {
    // Current orientation heading (0-360)
    const [heading, setHeading] = useState<number | null>(null);
    const [smoothHeading, setSmoothHeading] = useState<number>(0);
    const [hasSensorSupport, setHasSensorSupport] = useState<boolean | null>(null);
    const [needsIosPermission, setNeedsIosPermission] = useState<boolean>(false);
    const [permissionGranted, setPermissionGranted] = useState<boolean>(false);
    const [showCalibrationHelp, setShowCalibrationHelp] = useState<boolean>(false);

    // Track if aligned to avoid spamming vibration
    const wasAlignedRef = useRef<boolean>(false);
    const headingRef = useRef<number>(0);
    const receivedReadingRef = useRef<boolean>(false);
    const animationFrameRef = useRef<number | null>(null);

    // Calculate angle difference between current phone top and Qibla bearing
    const currentHeadingVal = heading !== null ? smoothHeading : 0;
    const angleDiff = calculateAngleDifference(currentHeadingVal, qiblaBearing);
    const isAligned = heading !== null && Math.abs(angleDiff) <= 3.5;

    // Trigger haptic vibration on Android/mobile when entering alignment
    useEffect(() => {
        if (isAligned && !wasAlignedRef.current) {
            if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
                try {
                    navigator.vibrate([60, 40, 60]);
                } catch {
                    // Ignore if vibration fails or is disabled by user/browser
                }
            }
            wasAlignedRef.current = true;
        } else if (!isAligned) {
            wasAlignedRef.current = false;
        }
    }, [isAligned]);

    // Wake Lock to keep screen awake while using compass
    useEffect(() => {
        let wakeLock: any = null;
        const requestWakeLock = async () => {
            if ('wakeLock' in navigator) {
                try {
                    wakeLock = await (navigator as any).wakeLock.request('screen');
                } catch {
                    // Wake lock failed or unsupported
                }
            }
        };
        requestWakeLock();

        return () => {
            if (wakeLock) {
                wakeLock.release().catch(() => {});
            }
        };
    }, []);

    // Smooth animation loop for compass rotation
    useEffect(() => {
        let active = true;

        const updateSmoothAngle = () => {
            if (!active) return;
            setSmoothHeading((prev) => {
                const target = headingRef.current;
                const next = lerpAngle(prev, target, 0.2);
                return Math.round(next * 10) / 10;
            });
            animationFrameRef.current = requestAnimationFrame(updateSmoothAngle);
        };

        animationFrameRef.current = requestAnimationFrame(updateSmoothAngle);

        return () => {
            active = false;
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, []);

    // Handle Orientation Event from Android or iOS
    const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
        let currentCompass: number | null = null;

        // 1. iOS webkitCompassHeading (0 to 360 directly from true north)
        if (typeof (event as any).webkitCompassHeading === 'number') {
            currentCompass = (event as any).webkitCompassHeading;
        }
        // 2. Android & W3C standard (deviceorientationabsolute or absolute event)
        else if (event.alpha !== null && typeof event.alpha === 'number') {
            if (event.beta !== null && event.gamma !== null && (Math.abs(event.beta) > 30 || Math.abs(event.gamma) > 30)) {
                // Tilt-compensated heading
                currentCompass = calculateHeadingFromOrientation(event.alpha, event.beta, event.gamma);
            } else {
                // Flat surface heading: alpha measures rotation around Z-axis counter-clockwise
                currentCompass = (360 - event.alpha) % 360;
            }
        }

        if (currentCompass !== null && !isNaN(currentCompass)) {
            receivedReadingRef.current = true;
            setHasSensorSupport(true);
            setHeading(currentCompass);
            headingRef.current = currentCompass;
        }
    }, []);

    // Initialize sensors
    useEffect(() => {
        if (typeof window === 'undefined') return;

        // Check for iOS 13+ permission requirement (only on actual iOS/iPadOS devices)
        const isIosDevice =
            /iPad|iPhone|iPod/.test(navigator.userAgent) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

        if (
            isIosDevice &&
            typeof DeviceOrientationEvent !== 'undefined' &&
            typeof (DeviceOrientationEvent as any).requestPermission === 'function'
        ) {
            setNeedsIosPermission(true);
            return;
        }

        // On Android and modern browsers, add listeners immediately
        const hasAbsolute = 'ondeviceorientationabsolute' in window;
        const hasStandard = 'ondeviceorientation' in window;

        if (hasAbsolute) {
            window.addEventListener('deviceorientationabsolute' as any, handleOrientation, true);
        } else if (hasStandard) {
            window.addEventListener('deviceorientation', handleOrientation, true);
        } else {
            setHasSensorSupport(false);
        }

        // Sensor timeout detection
        const checkTimeout = setTimeout(() => {
            if (!receivedReadingRef.current) {
                setHasSensorSupport(false);
            }
        }, 2000);

        return () => {
            clearTimeout(checkTimeout);
            if (hasAbsolute) {
                window.removeEventListener('deviceorientationabsolute' as any, handleOrientation, true);
            }
            if (hasStandard) {
                window.removeEventListener('deviceorientation', handleOrientation, true);
            }
        };
    }, [handleOrientation]);

    // Request iOS motion permission on button click
    const requestIosPermission = async () => {
        if (
            typeof DeviceOrientationEvent !== 'undefined' &&
            typeof (DeviceOrientationEvent as any).requestPermission === 'function'
        ) {
            try {
                const response = await (DeviceOrientationEvent as any).requestPermission();
                if (response === 'granted') {
                    setPermissionGranted(true);
                    setNeedsIosPermission(false);
                    window.addEventListener('deviceorientation', handleOrientation, true);
                } else {
                    alert('Motion sensor permission was denied. Compass will display static Qibla direction.');
                }
            } catch (err) {
                console.error('Error requesting iOS orientation permission:', err);
            }
        }
    };

    // Calculate rotation:
    // If we have live heading: rotate the compass dial by -heading so North matches real North,
    // and the Kaaba target is at qiblaBearing on the dial!
    const dialRotation = heading !== null ? -smoothHeading : 0;
    
    // Position of Kaaba marker relative to top of dial (qiblaBearing degrees clockwise from 0° North)
    const kaabaMarkerAngle = qiblaBearing;

    return (
        <div className={styles.compassWrapper}>
            {/* Status Direction Guidance Banner */}
            <div
                className={`${styles.statusBanner} ${
                    isAligned ? styles.statusAligned : heading !== null ? styles.statusTurn : ''
                }`}
            >
                {isAligned ? (
                    <>
                        <CheckCircle2 size={20} color="#047A55" />
                        <span>✨ Facing Qibla! You are aligned with the Kaaba ✨</span>
                    </>
                ) : heading !== null ? (
                    <>
                        <RotateCw size={18} />
                        <span>
                            {angleDiff > 0
                                ? `Turn ${Math.abs(Math.round(angleDiff))}° Right ➔`
                                : `⬅ Turn ${Math.abs(Math.round(angleDiff))}° Left`}
                        </span>
                    </>
                ) : (
                    <>
                        <Compass size={18} />
                        <span>
                            Qibla is <strong>{qiblaBearing}° {cardinal}</strong> from True North
                        </span>
                    </>
                )}
            </div>

            {/* iOS Sensor Permission Request Button */}
            {needsIosPermission && !permissionGranted && (
                <div style={{ marginBottom: '18px', width: '100%' }}>
                    <button
                        type="button"
                        onClick={requestIosPermission}
                        className={styles.permissionBtn}
                        style={{ width: '100%' }}
                    >
                        <Compass size={18} /> Enable Compass Sensor (iOS)
                    </button>
                </div>
            )}

            {/* Compass Dial Area */}
            <div className={styles.dialContainer}>
                {/* Glow ring */}
                <div className={`${styles.glowRing} ${isAligned ? styles.glowRingActive : ''}`} />

                {/* Sighting Notch / Phone Top Arrow */}
                <div className={styles.phoneTopPointer}>
                    <div className={styles.pointerHead} />
                </div>

                {/* Rotating Dial */}
                <div
                    className={`${styles.compassDial} ${isAligned ? styles.compassDialAligned : ''}`}
                    style={{ transform: `rotate(${dialRotation}deg)` }}
                >
                    {/* SVG Dial Face with Degree Ticks & Cardinal Labels */}
                    <svg viewBox="0 0 300 300" className={styles.dialSvg}>
                        {/* Degree Tick Marks */}
                        {Array.from({ length: 72 }).map((_, i) => {
                            const deg = i * 5;
                            const isMajor = deg % 30 === 0;
                            const isSemi = deg % 15 === 0 && !isMajor;
                            const length = isMajor ? 12 : isSemi ? 8 : 4;
                            const strokeWidth = isMajor ? 2.5 : isSemi ? 1.5 : 1;
                            const strokeColor = isMajor ? 'var(--text-primary)' : 'var(--text-muted)';

                            return (
                                <line
                                    key={deg}
                                    x1="150"
                                    y1={12}
                                    x2="150"
                                    y2={12 + length}
                                    stroke={strokeColor}
                                    strokeWidth={strokeWidth}
                                    strokeLinecap="round"
                                    transform={`rotate(${deg} 150 150)`}
                                />
                            );
                        })}

                        {/* Cardinal Labels */}
                        <text x="150" y="42" textAnchor="middle" fill="var(--primary-color-light)" fontSize="18" fontWeight="bold">
                            N
                        </text>
                        <text x="264" y="156" textAnchor="middle" fill="var(--text-secondary)" fontSize="16" fontWeight="bold">
                            E
                        </text>
                        <text x="150" y="270" textAnchor="middle" fill="var(--text-secondary)" fontSize="16" fontWeight="bold">
                            S
                        </text>
                        <text x="36" y="156" textAnchor="middle" fill="var(--text-secondary)" fontSize="16" fontWeight="bold">
                            W
                        </text>

                        {/* Cardinal Sub-markers */}
                        <text x="228" y="76" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="600">
                            NE
                        </text>
                        <text x="228" y="232" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="600">
                            SE
                        </text>
                        <text x="72" y="232" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="600">
                            SW
                        </text>
                        <text x="72" y="76" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="600">
                            NW
                        </text>

                        {/* Direct Qibla Ray Line to Kaaba Marker */}
                        <line
                            x1="150"
                            y1="150"
                            x2="150"
                            y2="34"
                            stroke="#D97706"
                            strokeWidth="3"
                            strokeDasharray="4 3"
                            transform={`rotate(${kaabaMarkerAngle} 150 150)`}
                        />
                    </svg>

                    {/* Kaaba Marker on Outer Rim */}
                    <div
                        className={styles.kaabaRimMarker}
                        style={{
                            transform: `rotate(${kaabaMarkerAngle}deg)`,
                        }}
                    >
                        <div className={styles.kaabaIconBadge} title="Holy Kaaba Direction">
                            🕋
                        </div>
                        <div className={styles.kaabaBevel} />
                    </div>

                    {/* Center Info Hub (counter-rotated so text stays upright) */}
                    <div
                        className={styles.centerHub}
                        style={{
                            transform: `translate(-50%, -50%) rotate(${-dialRotation}deg)`,
                        }}
                    >
                        <div className={styles.hubDegree}>{qiblaBearing}°</div>
                        <div className={styles.hubCardinal}>{cardinal}</div>
                        {heading !== null ? (
                            <div className={styles.hubHeading}>
                                Heading: {Math.round(smoothHeading)}°
                            </div>
                        ) : (
                            <div className={styles.hubHeading}>
                                {distanceKm.toLocaleString()} km
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Info & Tips Box */}
            <div className={styles.actionsBar}>
                <div className={styles.tipsBox}>
                    <Info size={20} className={styles.tipsIcon} />
                    <div>
                        <strong>How to use:</strong> Hold your phone flat horizontally away from metal objects or magnets. Rotate yourself until the top notch aligns with the <strong>🕋 Kaaba icon</strong>.
                        {hasSensorSupport === false && (
                            <div style={{ marginTop: '6px', color: 'var(--accent-color)' }}>
                                <em>Tip: Your browser/device doesn't report live compass data. Switch to <strong>Map Mode</strong> above to see the direct line towards Makkah on the map.</em>
                            </div>
                        )}
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-muted)', padding: '0 4px' }}>
                    <button
                        type="button"
                        onClick={() => setShowCalibrationHelp(true)}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--primary-color)',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontWeight: 600,
                            padding: 0
                        }}
                    >
                        <RotateCw size={14} /> Calibrate Compass
                    </button>
                    <span>Sensors: {heading !== null ? '🟢 Active' : '⚪ Static Mode'}</span>
                </div>
            </div>

            {/* Calibration Modal */}
            {showCalibrationHelp && (
                <div className={styles.calibrationModal} onClick={() => setShowCalibrationHelp(false)}>
                    <div className={styles.calibrationCard} onClick={(e) => e.stopPropagation()}>
                        <h3 style={{ fontSize: '1.2rem', marginBottom: '12px', color: 'var(--text-primary)' }}>
                            🧭 Compass Calibration
                        </h3>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
                            To calibrate your mobile phone&apos;s magnetic sensor, wave your device in a <strong>figure-8 (∞)</strong> motion in the air 3 to 4 times.
                        </p>
                        <div style={{ fontSize: '2.5rem', margin: '10px 0 20px' }}>
                            ♾️
                        </div>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                            Ensure you are away from magnetic phone cases, laptops, cars, and heavy metal structures for peak accuracy.
                        </p>
                        <button
                            type="button"
                            className={styles.permissionBtn}
                            onClick={() => setShowCalibrationHelp(false)}
                            style={{ width: '100%' }}
                        >
                            Done
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
