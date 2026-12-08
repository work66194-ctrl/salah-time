'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { MapPin, Navigation, Clock, Sparkles, Loader2, Search, Compass } from 'lucide-react';
import { getUpcomingPrayer, formatTimeRemaining, format12Hour, addMinutesToTime } from '@/lib/utils';
import styles from './page.module.css';

// Global Default coordinates (Prayagraj)
const DEFAULT_LAT = 25.4358;
const DEFAULT_LON = 81.8464;

const POPULAR_GLOBAL_CITIES = [
  { name: 'Prayagraj (Allahabad)', country: 'India', lat: 25.4358, lng: 81.8464 },
  { name: 'Makkah (Mecca)', country: 'Saudi Arabia', lat: 21.4225, lng: 39.8262 },
  { name: 'Madinah (Medina)', country: 'Saudi Arabia', lat: 24.4672, lng: 39.6111 },
  { name: 'Dubai', country: 'United Arab Emirates', lat: 25.2048, lng: 55.2708 },
  { name: 'London', country: 'United Kingdom', lat: 51.5074, lng: -0.1278 },
  { name: 'New York', country: 'United States', lat: 40.7128, lng: -74.0060 },
  { name: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784 },
  { name: 'Karachi', country: 'Pakistan', lat: 24.8607, lng: 67.0011 },
  { name: 'Cairo', country: 'Egypt', lat: 30.0444, lng: 31.2357 },
  { name: 'Kuala Lumpur', country: 'Malaysia', lat: 3.1390, lng: 101.6869 },
  { name: 'Jakarta', country: 'Indonesia', lat: -6.2088, lng: 106.8456 },
  { name: 'Toronto', country: 'Canada', lat: 43.6532, lng: -79.3832 },
  { name: 'Lucknow', country: 'India', lat: 26.8467, lng: 80.9462 },
  { name: 'Delhi', country: 'India', lat: 28.6139, lng: 77.2090 },
  { name: 'Mumbai', country: 'India', lat: 19.0760, lng: 72.8777 }
];

type PrayerRow = { name: string; start: string; end: string };

type TimingsData = {
  prayers: PrayerRow[];
  hijriDate: string;
};

async function fetchTimes(lat: number = DEFAULT_LAT, lon: number = DEFAULT_LON, method: number = 5, school: 0 | 1 = 0): Promise<TimingsData> {
  const today = format(new Date(), 'dd-MM-yyyy');
  const url = `https://api.aladhan.com/v1/timings/${today}?latitude=${lat}&longitude=${lon}&method=${method}&school=${school}&adjustment=-1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Aladhan API error');
  const json = await res.json();
  const t = json.data.timings;
  const hijri = json.data.date.hijri;

  const sunset = t.Sunset || t.Maghrib;
  const maghribAdhan = addMinutesToTime(sunset, 1);

  return {
    prayers: [
      { name: 'Fajr', start: t.Fajr, end: t.Sunrise },
      { name: 'Dhuhr', start: t.Dhuhr, end: t.Asr },
      { name: 'Asr', start: t.Asr, end: sunset },
      { name: 'Maghrib', start: maghribAdhan, end: t.Isha },
      { name: 'Isha', start: t.Isha, end: t.Midnight },
    ],
    hijriDate: `${hijri.day} ${hijri.month.en} ${hijri.year}`
  };
}

export default function Home() {
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [nextPrayerName, setNextPrayerName] = useState<string>('');
  const [nextPrayerTarget, setNextPrayerTarget] = useState<string>('');

  const [locationName, setLocationName] = useState<string>('Prayagraj (Allahabad)');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>({ lat: DEFAULT_LAT, lng: DEFAULT_LON });
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const [liveSearchResults, setLiveSearchResults] = useState<Array<{ id: string; name: string; state?: string; country: string; displayName: string; lat: number; lng: number }>>([]);
  const [searchingCities, setSearchingCities] = useState(false);

  // Live worldwide city search effect
  useEffect(() => {
    if (!citySearchQuery || citySearchQuery.trim().length < 2) {
      setLiveSearchResults([]);
      setSearchingCities(false);
      return;
    }

    setSearchingCities(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search-cities?q=${encodeURIComponent(citySearchQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.results)) {
            setLiveSearchResults(data.results);
          }
        }
      } catch (err) {
        console.error('Error searching cities:', err);
      } finally {
        setSearchingCities(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [citySearchQuery]);

  const [standardTimes, setStandardTimes] = useState<PrayerRow[]>([]);
  const [hanafiTimes, setHanafiTimes] = useState<PrayerRow[]>([]);
  const [hijriDateStr, setHijriDateStr] = useState<string>('');
  const [school, setSchool] = useState<'standard' | 'hanafi'>('standard');
  const [loading, setLoading] = useState(true);

  const cityTimes = school === 'hanafi' ? hanafiTimes : standardTimes;

  const detectIpLocation = async () => {
    try {
      const res = await fetch('/api/detect-location');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.latitude && data.longitude) {
          setUserCoords({ lat: data.latitude, lng: data.longitude });
          let disp = data.city;
          if (disp.toLowerCase().includes('allahabad') || disp.toLowerCase().includes('prayagraj')) {
            disp = 'Prayagraj (Allahabad)';
          } else if (data.country && !disp.includes(data.country)) {
            disp = `${disp}, ${data.country}`;
          }
          setLocationName(disp);
        }
      }
    } catch {
      // Keep default
    }
  };

  const requestGpsLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setUserCoords({ lat, lng });

          // Check if in Prayagraj / Allahabad district
          if (Math.abs(lat - DEFAULT_LAT) < 0.4 && Math.abs(lng - DEFAULT_LON) < 0.4) {
            setLocationName('Prayagraj (Allahabad)');
            return;
          }

          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
            if (res.ok) {
              const data = await res.json();
              const city = data.address?.city || data.address?.town || data.address?.municipality || data.address?.village || data.address?.state;
              const country = data.address?.country;
              if (city && (city.toLowerCase().includes('allahabad') || city.toLowerCase().includes('prayagraj'))) {
                setLocationName('Prayagraj (Allahabad)');
              } else if (city && country) {
                setLocationName(`${city}, ${country}`);
              } else if (city || country) {
                setLocationName(city || country);
              }
            }
          } catch {
            setLocationName('Current GPS Location');
          }
        },
        () => {
          // If denied, fallback to IP detection
          detectIpLocation();
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      detectIpLocation();
    }
  };

  // Auto-detect user location via IP & GPS on mount
  useEffect(() => {
    detectIpLocation();
    requestGpsLocation();
  }, []);

  // Fetch standard and Hanafi times for current user coordinates
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchTimes(userCoords.lat, userCoords.lng, 5, 0),   // Shafi
      fetchTimes(userCoords.lat, userCoords.lng, 5, 1),   // Hanafi
    ])
      .then(([std, han]) => {
        setStandardTimes(std.prayers);
        setHanafiTimes(han.prayers);
        setHijriDateStr(std.hijriDate);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [userCoords]);

  // Update Countdown Timer
  useEffect(() => {
    setCurrentTime(new Date());
    if (cityTimes.length === 0) return;

    const mapped = cityTimes.map((p) => ({ name: p.name, adhan: p.start, iqamah: p.start }));

    const intervalId = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      const upcoming = getUpcomingPrayer(mapped, now);
      if (upcoming) {
        setTimeLeft(upcoming.secondsRemaining);
        setNextPrayerName(upcoming.name);
        setNextPrayerTarget(`${format12Hour(upcoming.time)}`);
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [cityTimes]);

  const handleSelectCity = (c: { name: string; country: string; lat: number; lng: number }) => {
    setUserCoords({ lat: c.lat, lng: c.lng });
    setLocationName(c.country ? `${c.name}, ${c.country}` : c.name);
    setIsCityModalOpen(false);
  };

  const filteredCities = POPULAR_GLOBAL_CITIES.filter(c =>
    c.name.toLowerCase().includes(citySearchQuery.toLowerCase()) ||
    c.country.toLowerCase().includes(citySearchQuery.toLowerCase())
  );

  return (
    <main className={styles.homeContainer}>

      {/* Location & Date Header */}
      <header className={styles.headerLocation}>
        <button
          type="button"
          onClick={() => setIsCityModalOpen(true)}
          className={styles.cityBadge}
          style={{
            cursor: 'pointer',
            border: 'none',
            outline: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s ease',
          }}
          title="Click to change city or location"
        >
          <MapPin size={18} color="var(--primary-color-light)" />
          <span style={{ fontWeight: 700 }}>{locationName}</span>
          <span style={{ fontSize: '0.75rem', opacity: 0.7, marginLeft: '4px' }}>▼ Change</span>
        </button>
        <h1 className={styles.cityTitle}>Today's Prayer Schedule</h1>
        <div className={styles.dateRow}>
          <span className={styles.gregorianDate}>
            {currentTime ? format(currentTime, 'EEEE, MMMM d, yyyy') : 'Loading date...'}
          </span>
          {hijriDateStr && (
            <>
              <span className={styles.dateDot}>•</span>
              <span className={styles.hijriDate}>{hijriDateStr}</span>
            </>
          )}
        </div>
      </header>

      {/* City Switcher Modal */}
      {isCityModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px'
          }}
          onClick={() => setIsCityModalOpen(false)}
        >
          <div
            style={{
              background: 'var(--surface-color)',
              border: '1px solid var(--border-color)',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '460px',
              maxHeight: '85vh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                Select City or Location
              </h3>
              <button
                type="button"
                onClick={() => setIsCityModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                  color: 'var(--text-muted)'
                }}
              >
                ✕
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                requestGpsLocation();
                setIsCityModalOpen(false);
              }}
              className="btn-primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '12px',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.92rem',
                boxShadow: '0 4px 12px rgba(4, 122, 85, 0.25)'
              }}
            >
              <Navigation size={18} /> Use My Current GPS Location
            </button>

            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Type ANY city worldwide (e.g. Cairo, Sydney, Berlin)..."
                value={citySearchQuery}
                onChange={(e) => setCitySearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px 12px 40px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-color)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  fontSize: '0.94rem'
                }}
              />
              {searchingCities && (
                <Loader2 size={16} className="animate-spin" style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--primary-color-light)' }} />
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '300px', overflowY: 'auto' }}>
              {citySearchQuery.trim().length >= 2 ? (
                // Live Worldwide Search Results
                searchingCities && liveSearchResults.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    Searching world cities...
                  </div>
                ) : liveSearchResults.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    No world cities found matching &quot;{citySearchQuery}&quot;
                  </div>
                ) : (
                  liveSearchResults.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCity({ name: c.name, country: c.country, lat: c.lat, lng: c.lng })}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '11px 14px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-color)',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontSize: '0.9rem',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ fontWeight: 700 }}>📍 {c.name}</span>
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{c.displayName}</span>
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--primary-color-light)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                        Select →
                      </span>
                    </button>
                  ))
                )
              ) : (
                // Popular Cities Worldwide
                <>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px', marginBottom: '2px' }}>
                    Popular World Cities
                  </div>
                  {filteredCities.map((c) => (
                    <button
                      key={`${c.name}-${c.country}`}
                      type="button"
                      onClick={() => handleSelectCity(c)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        background: locationName.includes(c.name) ? 'rgba(4, 122, 85, 0.12)' : 'var(--bg-color)',
                        color: locationName.includes(c.name) ? 'var(--primary-color-light)' : 'var(--text-primary)',
                        fontWeight: locationName.includes(c.name) ? 700 : 500,
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontSize: '0.9rem'
                      }}
                    >
                      <span>📍 {c.name}</span>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.country}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Islamic Quote Card */}
      <div className={styles.quranVerse}>
        <p className={styles.arabicText} dir="rtl">أَوَّلُ مَا يُحَاسَبُ بِهِ الْعَبْدُ يَوْمَ الْقِيَامَةِ الصَّلَاةُ</p>
        <p className={styles.translationText}>&quot;The first matter that the slave will be brought to account for on the Day of Judgment is the prayer.&quot;</p>
        <p className={styles.referenceText}>— Prophet Muhammad (ﷺ) • Sunan al-Tirmidhi</p>
      </div>

      {/* Main Prayer Dashboard Grid */}
      <div className={styles.topSection}>
        {/* Next Prayer Countdown Card */}
        <div className={styles.countdownCard}>
          {loading ? (
            <div className={styles.countdownSkeleton}>
              <div className={styles.nextPrayerLabel}>Next Prayer</div>
              <div className={styles.countdownTimer}>--:--:--</div>
              <div className={styles.upcomingTarget}>Fetching schedule...</div>
            </div>
          ) : cityTimes.length === 0 ? (
            <div style={{ opacity: 0.85 }}>Unable to load prayer times right now.</div>
          ) : (
            <>
              <div className={styles.nextPrayerBadge}>
                <Clock size={14} /> Next Prayer
              </div>
              <div className={styles.nextPrayerName}>
                {nextPrayerName || 'Next Prayer'}
              </div>
              <div className={styles.countdownTimer} aria-label="Time remaining to next prayer">
                {currentTime ? formatTimeRemaining(timeLeft) : '--:--:--'}
              </div>
              {nextPrayerTarget && (
                <div className={styles.upcomingTarget}>
                  Starts at <strong>{nextPrayerTarget}</strong>
                </div>
              )}
            </>
          )}
        </div>

        {/* Today's General Timings Card */}
        <div className={styles.prayerList}>
          <div className={styles.prayerListHeader}>
            <div>
              <h2>General Timings</h2>
              <p className={styles.calculationInfo}>
                Umm Al-Qura, Makkah Standard
              </p>
            </div>

            {/* School toggle */}
            <div className={styles.schoolToggle} role="group" aria-label="Jurat calculation method switch">
              <button
                className={`${styles.toggleBtn} ${school === 'standard' ? styles.toggleActive : ''}`}
                onClick={() => setSchool('standard')}
                title="Shafi / Standard method"
              >
                Shafi
              </button>
              <button
                className={`${styles.toggleBtn} ${school === 'hanafi' ? styles.toggleActive : ''}`}
                onClick={() => setSchool('hanafi')}
                title="Hanafi method"
              >
                Hanafi
              </button>
            </div>
          </div>

          <div className={styles.prayerTableHeader}>
            <span>Prayer</span>
            <div className={styles.prayerHeaderTimes}>
              <span>Start</span>
              <span>End</span>
            </div>
          </div>

          {loading ? (
            <div className={styles.skeletonList}>
              {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((name) => (
                <div key={name} className={styles.prayerRowSkeleton}>
                  <span className={styles.prayerName}>{name}</span>
                  <div className={styles.prayerTimes}>
                    <span className="skeleton" style={{ width: 50, height: 16 }}></span>
                    <span className="skeleton" style={{ width: 50, height: 16 }}></span>
                  </div>
                </div>
              ))}
            </div>
          ) : cityTimes.length === 0 ? (
            <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)' }}>Could not load timings.</div>
          ) : (
            cityTimes.map((prayer) => {
              const isActive = nextPrayerName === prayer.name;
              return (
                <div key={prayer.name} className={`${styles.prayerRow} ${isActive ? styles.active : ''}`}>
                  <div className={styles.prayerNameWrapper}>
                    {isActive && <span className={styles.activeDot} />}
                    <span className={styles.prayerName}>{prayer.name}</span>
                  </div>
                  <div className={styles.prayerTimes}>
                    <span className={styles.startTime}>{format12Hour(prayer.start)}</span>
                    <span className={styles.endTime}>{format12Hour(prayer.end)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className={styles.ctaSection} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
        <Link href="/mosques" className={`btn-primary ${styles.mosqueButton}`}>
          <Navigation size={20} />
          Find Nearby Mosques
        </Link>
        <Link
          href="/qibla"
          className={styles.mosqueButton}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            background: 'var(--surface-color)',
            color: 'var(--primary-color)',
            border: '2px solid var(--primary-color)',
            fontWeight: 700,
            textDecoration: 'none',
            transition: 'all 0.2s ease',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <Compass size={20} />
          Find Qibla Direction
        </Link>
      </div>

      {/* Informational Cards */}
      <section className={styles.infoSection}>
        <div className={styles.infoBlock}>
          <h2 className={styles.infoTitle}>
            <Sparkles size={18} color="var(--primary-color-light)" /> Core Services
          </h2>
          <ul className={styles.infoList}>
            <li><strong>Live Prayer Timings:</strong> Accurate Salah calculations for any city worldwide, updated in real-time.</li>
            <li><strong>Qibla Direction Compass:</strong> Real-time magnetometer compass & geodesic map pointing straight to the Holy Kaaba.</li>
            <li><strong>Global Mosque Directory:</strong> Find nearby Masjids across any city with exact Jamat (Congregation) schedules.</li>
            <li><strong>One-Click Navigation:</strong> Get instant turn-by-turn Google Maps directions to any mosque globally.</li>
            <li><strong>Community Contributions:</strong> Easily register local mosques or update Jamat timetables.</li>
          </ul>
        </div>

        <div className={styles.infoBlock}>
          <h2 className={styles.infoTitle}>
            <Sparkles size={18} color="var(--accent-color)" /> Why Use SalahTime?
          </h2>
          <ul className={styles.infoList}>
            <li><strong>100% Free & Open:</strong> No subscriptions, no registration, and zero data collection.</li>
            <li><strong>Zero Advertisements:</strong> Distraction-free, clean experience tailored for worship.</li>
            <li><strong>Sadaqah Jariyah:</strong> Built by the community to serve the global Muslim Ummah.</li>
            <li><strong>Mobile Optimized:</strong> Lightning fast performance across desktop, tablet, and mobile devices.</li>
          </ul>
        </div>
      </section>

    </main>
  );
}

