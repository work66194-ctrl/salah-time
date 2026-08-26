import { format, parse, isAfter, differenceInSeconds } from 'date-fns';

export interface NextPrayerInfo {
    name: string;
    time: string;
    type: 'Adhan' | 'Jamat';
    secondsRemaining: number;
}

// Helper to convert typical 'HH:mm' time strings to today's Date object
export function getUpcomingPrayer(
    prayerTimes: { name: string; adhan: string; iqamah: string }[],
    currentTime: Date
): NextPrayerInfo | null {
    const currentStr = format(currentTime, 'HH:mm');

    for (const p of prayerTimes) {
        if (!p.adhan || !p.iqamah) continue;

        // Check Adhan
        if (currentStr < p.adhan) {
            const adhanDate = parse(p.adhan, 'HH:mm', currentTime);
            return {
                name: p.name,
                time: p.adhan,
                type: 'Adhan',
                secondsRemaining: differenceInSeconds(adhanDate, currentTime),
            };
        }

        // Check Iqamah
        if (currentStr < p.iqamah) {
            const iqamahDate = parse(p.iqamah, 'HH:mm', currentTime);
            return {
                name: p.name,
                time: p.iqamah,
                type: 'Jamat',
                secondsRemaining: differenceInSeconds(iqamahDate, currentTime),
            };
        }
    }

    // If all prayers today have passed, return tomorrow's Fajr
    const firstPrayer = prayerTimes[0];
    if (firstPrayer && firstPrayer.adhan) {
        const tomorrowFajrDate = parse(firstPrayer.adhan, 'HH:mm', new Date(currentTime.getTime() + 86400000));
        return {
            name: firstPrayer.name,
            time: firstPrayer.adhan,
            type: 'Adhan',
            secondsRemaining: differenceInSeconds(tomorrowFajrDate, currentTime),
        };
    }

    return null;
}

export function formatTimeRemaining(totalSeconds: number): string {
    if (totalSeconds <= 0) return "00:00:00";
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function format12Hour(time24: string): string {
    if (!time24) return '--:--';
    const [h, m] = time24.split(':');
    const hours = parseInt(h, 10);
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hours12 = hours % 12 || 12;
    return `${hours12}:${m} ${ampm}`;
}

export const DEFAULT_GLOBAL_LAT = 21.4225; // Mecca (Global spiritual default)
export const DEFAULT_GLOBAL_LNG = 39.8262;

/**
 * Gets local timezone offset in hours (e.g., +5.5 for IST, -4 for EDT, +0 for GMT, +4 for GST)
 */
export function getLocalTimezoneOffsetHours(lng?: number): number {
    if (typeof window !== 'undefined') {
        return -(new Date().getTimezoneOffset() / 60);
    }
    // Server-side fallback: estimate based on longitude if available, or UTC
    if (typeof lng === 'number' && !isNaN(lng)) {
        return Math.round((lng / 15) * 2) / 2; // rounds to nearest 0.5 hour
    }
    return 0;
}

/**
 * Calculates official astronomical sunset time (HH:mm in 24h format) for any global coordinates
 */
export function calculateSunset(
    date: Date = new Date(),
    lat?: number | string | null,
    lng?: number | string | null,
    tzOffsetHours?: number
): string {
    const rad = Math.PI / 180;
    const deg = 180 / Math.PI;

    const parsedLat = typeof lat === 'string' ? parseFloat(lat) : (lat ?? undefined);
    const parsedLng = typeof lng === 'string' ? parseFloat(lng) : (lng ?? undefined);

    const validLat = parsedLat !== undefined && !isNaN(parsedLat) && parsedLat >= -90 && parsedLat <= 90 ? parsedLat : 25.4358;
    const validLng = parsedLng !== undefined && !isNaN(parsedLng) && parsedLng >= -180 && parsedLng <= 180 ? parsedLng : 81.8464;

    const effectiveTz = tzOffsetHours !== undefined ? tzOffsetHours : getLocalTimezoneOffsetHours(validLng);

    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    // Day of year
    const N1 = Math.floor((275 * month) / 9);
    const N2 = Math.floor((month + 9) / 12);
    const N3 = 1 + Math.floor((year - 4 * Math.floor(year / 4) + 2) / 3);
    const N = N1 - N2 * N3 + day - 30;

    // Approximate sunset in days
    const lngHour = validLng / 15;
    const t = N + (18 - lngHour) / 24;

    // Sun mean anomaly
    const M = 0.9856 * t - 3.289;

    // Sun true longitude
    let L = M + 1.916 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 282.634;
    L = (L + 360) % 360;

    // Sun right ascension
    let RA = deg * Math.atan(0.91764 * Math.tan(L * rad));
    RA = (RA + 360) % 360;

    const Lquadrant = Math.floor(L / 90) * 90;
    const RAquadrant = Math.floor(RA / 90) * 90;
    RA = (RA + (Lquadrant - RAquadrant)) / 15;

    // Sun declination
    const sinDec = 0.39782 * Math.sin(L * rad);
    const cosDec = Math.cos(Math.asin(sinDec));

    // Official zenith 90.8333 deg (90 deg 50')
    const zenith = 90.8333;
    const cosH = (Math.cos(zenith * rad) - sinDec * Math.sin(validLat * rad)) / (cosDec * Math.cos(validLat * rad));

    if (cosH > 1 || cosH < -1) return '18:30'; // fallback if polar day/night

    const H = (deg * Math.acos(cosH)) / 15;
    const T = H + RA - 0.06571 * t - 6.622;
    const UT = (T - lngHour + 24) % 24;

    const totalMinutes = Math.round((UT + effectiveTz) * 60 + 1440) % 1440;
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;

    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Add or subtract minutes from a "HH:mm" 24-hour string
 */
export function addMinutesToTime(time24: string, minutesToAdd: number): string {
    if (!time24 || !time24.includes(':')) return time24;
    const [hStr, mStr] = time24.split(':');
    const h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    if (isNaN(h) || isNaN(m)) return time24;
    const total = (h * 60 + m + minutesToAdd + 1440) % 1440;
    const newH = Math.floor(total / 60);
    const newM = total % 60;
    return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
}

/**
 * Maghrib Prayer Times Logic:
 * - Azan is exactly 1 minute after sunset
 * - Namaz / Jamat (Iqamah) is exactly 3 minutes after Azan (i.e. 4 minutes after sunset)
 */
export function getMaghribTimes(
    date: Date = new Date(),
    coords?: { latitude?: number | string | null; longitude?: number | string | null }
): { sunset: string; adhan: string; iqamah: string } {
    const sunset = calculateSunset(date, coords?.latitude, coords?.longitude);
    const adhan = addMinutesToTime(sunset, 1);
    const iqamah = addMinutesToTime(adhan, 3);
    return { sunset, adhan, iqamah };
}

/**
 * Ensures mosque prayer object has dynamically calculated Maghrib times applied
 */
export function ensureMosquePrayerTimes<T extends Record<string, any> | null | undefined>(
    prayers: T,
    coords?: { latitude?: number | string | null; longitude?: number | string | null },
    date: Date = new Date()
): T {
    const maghrib = getMaghribTimes(date, coords);
    return {
        ...(prayers || {}),
        maghrib_adhan: maghrib.adhan,
        maghrib_iqamah: maghrib.iqamah,
    } as unknown as T;
}
