import Link from 'next/link';
import { MapPin, Heart, ShieldCheck, Mail } from 'lucide-react';

export default function Footer() {
    return (
        <footer className="footer-container">
            <div className="footer-content">
                {/* Brand Column */}
                <div className="footer-info">
                    <div className="footer-logo">
                        <div className="footer-logo-icon">
                            <MapPin size={20} color="white" />
                        </div>
                        <h3>Salah<span style={{ color: 'var(--primary-color-light)' }}>Time</span></h3>
                    </div>
                    <p>
                        Providing accurate prayer timings, local Jamat schedules, and mosque locations worldwide.
                    </p>
                </div>

                {/* Navigation Links */}
                <div className="footer-links">
                    <h4>Quick Links</h4>
                    <ul>
                        <li><Link href="/">Prayer Dashboard</Link></li>
                        <li><Link href="/mosques">Find Mosques</Link></li>
                        <li><Link href="/qibla">Qibla Direction</Link></li>
                        <li><Link href="/about">About SalahTime</Link></li>
                        <li><Link href="/register">Add Your Mosque</Link></li>
                    </ul>
                </div>

                {/* Community & Support */}
                <div className="footer-links">
                    <h4>Community</h4>
                    <ul>
                        <li><Link href="/register">Submit Jamat Times</Link></li>
                        <li><Link href="/about#faq">Calculation Method</Link></li>
                        <li><Link href="/about#privacy">Privacy Policy</Link></li>
                        <li><Link href="/about#contact">Support & Contact</Link></li>
                    </ul>
                </div>

                {/* Portal Link */}
                <div className="footer-links">
                    <h4>Administration</h4>
                    <ul>
                        <li>
                            <Link href="/admin" className="admin-link">
                                <ShieldCheck size={16} /> Admin Portal
                            </Link>
                        </li>
                    </ul>
                </div>
            </div>

            <div className="footer-bottom">
                <p className="copyright">
                    © {new Date().getFullYear()} Salah Time. Built with <Heart size={14} className="heart-icon" /> for the Ummah.
                </p>
                <p className="footer-tagline">
                    Sadaqah Jariyah Initiative • Free & Ad-Free Forever
                </p>
            </div>
        </footer>
    );
}

