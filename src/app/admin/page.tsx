'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Mail, Lock, ArrowRight, ShieldAlert, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function AdminLogin() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const checkExistingSession = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (session) {
                    router.push('/admin/dashboard');
                    return;
                }
            } catch {
                // Ignore session check error
            } finally {
                setCheckingSession(false);
            }
        };
        checkExistingSession();
    }, [router]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
            if (error) {
                setError(error.message || 'Invalid email or password. Please check your credentials.');
                setLoading(false);
                return;
            }
            if (data?.session) {
                router.push('/admin/dashboard');
            } else {
                setError('Login failed. Please try again.');
                setLoading(false);
            }
        } catch (err: any) {
            setError(err?.message || 'An unexpected error occurred during authentication.');
            setLoading(false);
        }
    };

    if (checkingSession) {
        return (
            <main style={{ padding: '40px 20px', minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                <Loader2 size={32} className="animate-spin" color="var(--primary-color-light)" />
                <p style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.9rem' }}>Verifying session...</p>
            </main>
        );
    }

    return (
        <main style={{ padding: '40px 20px', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="card animate-slide-up" style={{ width: '100%', maxWidth: '420px', padding: '36px 32px', borderRadius: '24px', background: 'var(--surface-color)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)' }}>
                <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                    <div style={{ background: 'rgba(4, 122, 85, 0.12)', width: '64px', height: '64px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', border: '1px solid rgba(4, 122, 85, 0.25)' }}>
                        <Shield size={32} color="var(--primary-color-light)" />
                    </div>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>Admin Portal</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: '6px' }}>SalahTime Platform Administration</p>
                </div>

                {error && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', padding: '14px', borderRadius: '12px', fontSize: '0.9rem', marginBottom: '20px', border: '1px solid rgba(239, 68, 68, 0.25)' }}>
                        <ShieldAlert size={18} />
                        <div>{error}</div>
                    </div>
                )}

                <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>Email Address</label>
                        <div style={{ position: 'relative' }}>
                            <Mail size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                style={{ width: '100%', padding: '13px 14px 13px 44px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.98rem' }}
                                placeholder="admin@salahtime.com"
                            />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>Password</label>
                        <div style={{ position: 'relative' }}>
                            <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                style={{ width: '100%', padding: '13px 14px 13px 44px', borderRadius: '12px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-color)', color: 'var(--text-primary)', fontSize: '0.98rem' }}
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '8px', padding: '14px', fontSize: '1rem', borderRadius: 'var(--border-radius)' }} disabled={loading}>
                        {loading ? 'Authenticating...' : 'Sign In to Dashboard'} <ArrowRight size={18} />
                    </button>
                </form>

                <p style={{ textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: '28px' }}>
                    Need to register your mosque? <a href="/register" style={{ color: 'var(--primary-color-light)', fontWeight: 700 }}>Submit Registration Here</a>
                </p>
            </div>
        </main>
    );
}

