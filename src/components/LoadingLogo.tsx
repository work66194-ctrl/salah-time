'use client';

import styles from './LoadingLogo.module.css';

interface LoadingLogoProps {
    label?: string;
    variant?: 'overlay' | 'page';
}

export default function LoadingLogo({
    label = 'Loading Mosque Details...',
    variant = 'overlay',
}: LoadingLogoProps) {
    return (
        <div
            className={variant === 'overlay' ? styles.overlay : styles.pageWrapper}
            role="status"
            aria-live="polite"
            aria-label={label}
        >
            <div className={styles.card}>
                <div className={styles.logoStage}>
                    <div className={styles.outerRing} />
                    <div className={styles.innerRing} />
                    <div className={styles.badge}>
                        {/* Stylized Mosque Dome & Crescent Logo */}
                        <svg
                            width="28"
                            height="28"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="white"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            {/* Crescent */}
                            <path d="M12 2.2a1.8 1.8 0 0 0 0 2.6" />
                            <line x1="12" y1="4.5" x2="12" y2="6" />
                            {/* Main Dome */}
                            <path d="M6.5 12.5C6.5 9 9 6.5 12 6.5s5.5 2.5 5.5 6" />
                            {/* Base & Minarets */}
                            <path d="M3.5 20.5h17" />
                            <path d="M4.5 20.5v-8l1.2-1.5 1.2 1.5v8" />
                            <path d="M17.1 20.5v-8l1.2-1.5 1.2 1.5v8" />
                            <path d="M6.9 12.5h10.2v8H6.9z" />
                            {/* Arch Door */}
                            <path d="M10.5 20.5v-3.5a1.5 1.5 0 0 1 3 0v3.5" />
                        </svg>
                    </div>
                </div>

                <div className={styles.brandText}>
                    Salah<span className={styles.brandHighlight}>Time</span>
                </div>

                {label && <div className={styles.label}>{label}</div>}

                <div className={styles.dots} aria-hidden="true">
                    <span className={styles.dot} />
                    <span className={styles.dot} />
                    <span className={styles.dot} />
                </div>
            </div>
        </div>
    );
}
