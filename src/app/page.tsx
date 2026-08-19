'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { MapPin, Navigation, Clock, Sparkles } from 'lucide-react';
import { getUpcomingPrayer, formatTimeRemaining, format12Hour, addMinutesToTime } from '@/lib/utils';
import styles from './page.module.css';

// Allahabad (Prayagraj) coordinates
const LAT = 25.4358;
const LON = 81.8464;

type PrayerRow = { name: string; start: string; end: string };

type TimingsData = {
  prayers: PrayerRow[];
  hijriDate: string;
};

async function fetchTimes(method: number, school: 0 | 1 = 0): Promise<TimingsData> {
  const today = format(new Date(), 'dd-MM-yyyy');
  // Pass an adjustment offset parameter (e.g. -1 days) to correctly calibrate the local Hijri date.
  const url = `https://api.aladhan.com/v1/timings/${today}?latitude=${LAT}&longitude=${LON}&method=${method}&school=${school}&adjustment=-1`;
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

  const [standardTimes, setStandardTimes] = useState<PrayerRow[]>([]);
  const [hanafiTimes, setHanafiTimes] = useState<PrayerRow[]>([]);
  const [hijriDateStr, setHijriDateStr] = useState<string>('');
  const [school, setSchool] = useState<'standard' | 'hanafi'>('standard');
  const [loading, setLoading] = useState(true);

  const cityTimes = school === 'hanafi' ? hanafiTimes : standardTimes;

  // Fetch standard and Hanafi times in parallel
  useEffect(() => {
    Promise.all([
      fetchTimes(5, 0),   // Umm Al-Qura, Shafi
      fetchTimes(5, 1),   // Umm Al-Qura, Hanafi
    ])
      .then(([std, han]) => {
        setStandardTimes(std.prayers);
        setHanafiTimes(han.prayers);
        setHijriDateStr(std.hijriDate);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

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


  return (
    <main className={styles.homeContainer}>

      {/* Location & Date Header */}
      <header className={styles.headerLocation}>
        <div className={styles.cityBadge}>
          <MapPin size={18} color="var(--primary-color-light)" />
          <span>Prayagraj (Allahabad)</span>
        </div>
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

      {/* Action Button */}
      <div className={styles.ctaSection}>
        <Link href="/mosques" className={`btn-primary ${styles.mosqueButton}`}>
          <Navigation size={20} />
          Find Nearby Mosques & Jamat Times
        </Link>
      </div>

      {/* Informational Cards */}
      <section className={styles.infoSection}>
        <div className={styles.infoBlock}>
          <h2 className={styles.infoTitle}>
            <Sparkles size={18} color="var(--primary-color-light)" /> Core Services
          </h2>
          <ul className={styles.infoList}>
            <li><strong>Live Prayer Timings:</strong> Accurate Salah calculations for Prayagraj, updated in real-time.</li>
            <li><strong>Mosque Directory:</strong> Find nearby Masjids with exact Jamat (Congregation) schedules.</li>
            <li><strong>One-Click Navigation:</strong> Get instant turn-by-turn Google Maps directions to any mosque.</li>
            <li><strong>Community Contributions:</strong> Easily register local mosques or update Jamat timings.</li>
          </ul>
        </div>

        <div className={styles.infoBlock}>
          <h2 className={styles.infoTitle}>
            <Sparkles size={18} color="var(--accent-color)" /> Why Use SalahTime?
          </h2>
          <ul className={styles.infoList}>
            <li><strong>100% Free & Open:</strong> No subscriptions, no registration, and zero data collection.</li>
            <li><strong>Zero Advertisements:</strong> Distraction-free, clean experience tailored for worship.</li>
            <li><strong>Sadaqah Jariyah:</strong> Built by the local community to serve the Ummah in Prayagraj.</li>
            <li><strong>Mobile Optimized:</strong> Lightning fast performance across desktop, laptop, and mobile devices.</li>
          </ul>
        </div>
      </section>

    </main>
  );
}

