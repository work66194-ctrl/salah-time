import Link from 'next/link';
import {
  Sparkles,
  Heart,
  Clock,
  Users,
  Compass,
  Share2,
  MapPin,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import styles from './about.module.css';

export const metadata = {
  title: 'About Us | Prayagraj Salah Time',
  description: 'Learn about our mission to bring accurate prayer timings, mosque locations, and community unity to Prayagraj (Allahabad).',
};

export default function AboutPage() {
  const values = [
    {
      icon: <Clock size={26} />,
      title: 'Precision & Peace of Mind',
      description: 'Accurate, real-time prayer timings updated by local mosque management so you never miss a congregation.',
    },
    {
      icon: <Users size={26} />,
      title: 'Community First',
      description: 'Built with love to unite believers across Prayagraj, bringing neighborhoods together in devotion and harmony.',
    },
    {
      icon: <Compass size={26} />,
      title: 'Instant Navigation',
      description: 'Effortlessly find local masajid near you with built-in map directions, distance tracking, and location sharing.',
    },
    {
      icon: <ShieldCheck size={26} />,
      title: 'Verified & Transparent',
      description: 'Directly managed by mosque admins and verified community members to ensure complete reliability.',
    },
  ];

  return (
    <div className={styles.container}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.badge}>
          <Sparkles size={16} />
          <span>Community Driven & Free Forever</span>
        </div>
        <h1 className={styles.title}>Bringing Peace & Timely Prayer to Prayagraj</h1>
        <p className={styles.subtitle}>
          Prayagraj Salah Time is a dedicated platform created to help Muslims across Prayagraj (Allahabad) easily find accurate prayer schedules, locate nearby mosques, and stay connected with their local congregation.
        </p>
      </section>

      {/* Stats Counter Grid */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>50+</div>
          <div className={styles.statLabel}>Mosques Connected</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>100%</div>
          <div className={styles.statLabel}>Free & Open Access</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>5 Daily</div>
          <div className={styles.statLabel}>Prayers Tracked</div>
        </div>
      </div>

      {/* Inspiring Quran Quote */}
      <div className={styles.quoteCard}>
        <p className={styles.quoteText}>
          &ldquo;Indeed, prayer keeps one away from indecency and wrongdoing, and the remembrance of Allah is greatest.&rdquo;
        </p>
        <div className={styles.quoteAuthor}>— Surah Al-Ankabut (29:45)</div>
      </div>

      {/* Core Values Section */}
      <section>
        <h2 className={styles.sectionTitle}>What Drives Our Mission</h2>
        <div className={styles.valuesGrid}>
          {values.map((v, i) => (
            <div key={i} className={styles.valueCard}>
              <div className={styles.iconWrapper}>{v.icon}</div>
              <h3 className={styles.valueTitle}>{v.title}</h3>
              <p className={styles.valueDescription}>{v.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Positive Vibe Call To Action */}
      <section className={styles.ctaSection}>
        <h2 className={styles.ctaTitle}>Be Part of Our Growing Community</h2>
        <p className={styles.ctaText}>
          Explore local mosques around Prayagraj or help your neighborhood masjid publish their exact Salah timings.
        </p>
        <div className={styles.ctaButtons}>
          <Link href="/mosques" className={styles.btnPrimary}>
            Explore Mosques
          </Link>
          <Link href="/register" className={styles.btnSecondary}>
            Add Your Mosque
          </Link>
        </div>
      </section>
    </div>
  );
}
