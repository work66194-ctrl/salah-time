/**
 * Qibla calculation and orientation utilities
 */

// Exact Holy Kaaba coordinates in Makkah Al-Mukarramah, Saudi Arabia
export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

export interface QiblaResult {
    bearing: number;           // 0 to 360 degrees from True North
    cardinal: string;          // e.g. "WNW"
    distanceKm: number;        // in kilometers
    distanceMiles: number;     // in miles
}

/**
 * Degrees to radians helper
 */
function toRad(deg: number): number {
    return (deg * Math.PI) / 180;
}

/**
 * Radians to degrees helper
 */
function toDeg(rad: number): number {
    return (rad * 180) / Math.PI;
}

/**
 * Calculates the forward azimuth (Qibla bearing) from a given lat/lng to the Kaaba
 * using the spherical trigonometry Great-Circle formula.
 */
export function calculateQiblaBearing(lat: number, lng: number): number {
    const phi1 = toRad(lat);
    const phi2 = toRad(KAABA_LAT);
    const deltaLambda = toRad(KAABA_LNG - lng);

    const y = Math.sin(deltaLambda) * Math.cos(phi2);
    const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

    const bearingRad = Math.atan2(y, x);
    const bearingDeg = (toDeg(bearingRad) + 360) % 360;

    return Math.round(bearingDeg * 10) / 10; // Round to 1 decimal place
}

/**
 * Calculates the great-circle distance between user's coordinates and the Kaaba in kilometers and miles.
 */
export function calculateDistanceToKaaba(lat: number, lng: number): { distanceKm: number; distanceMiles: number } {
    const R = 6371; // Earth's mean radius in km
    const phi1 = toRad(lat);
    const phi2 = toRad(KAABA_LAT);
    const deltaPhi = toRad(KAABA_LAT - lat);
    const deltaLambda = toRad(KAABA_LNG - lng);

    const a =
        Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
        Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distanceKm = Math.round(R * c);
    const distanceMiles = Math.round(distanceKm * 0.621371);

    return { distanceKm, distanceMiles };
}

/**
 * Returns cardinal direction (e.g. N, NNE, NE, ENE, E, ...) for a bearing angle.
 */
export function getCardinalDirection(bearing: number): string {
    const directions = [
        'N', 'NNE', 'NE', 'ENE',
        'E', 'ESE', 'SE', 'SSE',
        'S', 'SSW', 'SW', 'WSW',
        'W', 'WNW', 'NW', 'NNW'
    ];
    const index = Math.round(((bearing % 360) / 22.5)) % 16;
    return directions[index];
}

/**
 * Returns comprehensive Qibla metrics for a location.
 */
export function getQiblaInfo(lat: number, lng: number): QiblaResult {
    const bearing = calculateQiblaBearing(lat, lng);
    const { distanceKm, distanceMiles } = calculateDistanceToKaaba(lat, lng);
    const cardinal = getCardinalDirection(bearing);

    return {
        bearing,
        cardinal,
        distanceKm,
        distanceMiles,
    };
}

/**
 * Calculates shortest signed angle deviation between current phone heading and Qibla bearing.
 * Positive = Need to turn right (clockwise)
 * Negative = Need to turn left (counter-clockwise)
 * Range: -180 to +180
 */
export function calculateAngleDifference(currentHeading: number, targetBearing: number): number {
    let diff = (targetBearing - currentHeading) % 360;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return Math.round(diff * 10) / 10;
}

/**
 * Calculates heading from device orientation angles (alpha, beta, gamma).
 * Includes tilt compensation for Android & Web standards.
 */
export function calculateHeadingFromOrientation(alpha: number, beta: number, gamma: number): number {
    // Standard angles to radians
    const _alpha = toRad(alpha);
    const _beta = toRad(beta);
    const _gamma = toRad(gamma);

    // Calculate heading components with 3D tilt compensation
    const cA = Math.cos(_alpha);
    const sA = Math.sin(_alpha);
    const cB = Math.cos(_beta);
    const sB = Math.sin(_beta);
    const cG = Math.cos(_gamma);
    const sG = Math.sin(_gamma);

    // Calculate normal vector components
    const rA = -cA * sG - sA * sB * cG;
    const rB = -sA * sG + cA * sB * cG;

    // Calculate compass heading
    let heading = Math.atan2(rA, rB);
    if (heading < 0) {
        heading += 2 * Math.PI;
    }

    return toDeg(heading);
}

/**
 * Smooth angle interpolation (handles wrap-around across 0°/360°)
 */
export function lerpAngle(current: number, target: number, speed: number = 0.15): number {
    let diff = (target - current) % 360;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return (current + diff * speed + 360) % 360;
}
