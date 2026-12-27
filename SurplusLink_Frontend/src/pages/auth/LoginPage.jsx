import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, EyeOff, HeartHandshake, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/ui/Modal';

export function LoginPage() {
  const { login } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const payload = await login(email, password);
      if (!payload?.role) {
        throw new Error('Unable to determine your account role. Please try again.');
      }
      pushToast(`Signed in as ${payload.role}`, 'success');
      navigate(getRoleHomePath(payload.role));
    } catch (err) {
      setErrorMsg(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <aside className="auth-split__aside">
        <div>
          <span className="eyebrow eyebrow--light">SURPLUSLINK MEMBER PORTAL</span>
          <h1 className="display-lg" style={{ color: '#fff', marginTop: '0.8rem' }}>
            Sign in to your SurplusLink workspace.
          </h1>
          <p style={{ color: 'var(--text-on-ink-muted)', marginTop: '0.9rem', maxWidth: '44ch' }}>
            Access your personalized <code className="mono">Donor</code>, <code className="mono">Receiver</code>,{' '}
            <code className="mono">Volunteer</code>, or <code className="mono">Admin</code> console to coordinate
            community surplus and deliveries.
          </p>

          <div
            style={{
              marginTop: '1.65rem',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              border: '1px solid var(--border-on-ink)',
              height: 185,
            }}
          >
            <img
              src="/images/impact-community.jpg"
              alt="Volunteers passing surplus crates at a community hub"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          <div
            style={{
              marginTop: '1.25rem',
              padding: '1.25rem',
              borderRadius: 'var(--radius-lg)',
              background: 'rgba(251, 248, 241, 0.06)',
              border: '1px solid var(--border-on-ink)',
              display: 'grid',
              gap: '0.55rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 600 }}>
              <HeartHandshake size={17} color="#8ee0b4" />
              <span>Trusted Community Network</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', color: 'var(--text-on-ink-muted)' }}>
              <CheckCircle2 size={14} color="#8ee0b4" />
              <span>Dedicated workspaces for Donors, NGOs, Couriers &amp; Stewards</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', color: 'var(--text-on-ink-muted)' }}>
              <ShieldCheck size={14} color="#f6c478" />
              <span>Protected sign-in with verified account checks</span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.84rem', color: 'var(--text-on-ink-muted)' }}>
          New to SurplusLink?{' '}
          <Link to="/register" style={{ color: '#fff', textDecoration: 'underline' }}>
            Create a member account
          </Link>
        </div>
      </aside>

      <section className="auth-split__main">
        <div className="auth-card surface-card surface-card--elevated" style={{ padding: '2.2rem' }}>
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '1.5rem' }}>
              <span className="eyebrow">MEMBER &amp; ADMIN SIGN IN</span>
              <h2 className="display-md" style={{ marginTop: '0.5rem' }}>
                Welcome Back
              </h2>
              <p style={{ fontSize: '0.89rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
                Enter the email and password you registered with SurplusLink.
              </p>
            </div>

            {errorMsg && (
              <div className="alert alert--error" style={{ marginBottom: '1rem' }}>
                <ShieldAlert size={18} style={{ flexShrink: 0 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="form-grid">
              <div className="field">
                <label className="field__label" htmlFor="login-email">
                  Registered Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  className="field__input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.org"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="login-password">
                  <span>Password</span>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email);
                      setForgotOpen(true);
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      fontSize: '0.78rem',
                      color: 'var(--accent-primary)',
                      fontWeight: 600,
                    }}
                  >
                    Forgot password?
                  </button>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="login-password"
                    type={showPass ? 'text' : 'password'}
                    className="field__input"
                    style={{ paddingRight: '2.8rem' }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      padding: 4,
                    }}
                  >
                    {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn--primary btn--lg" disabled={loading}>
                <Lock size={16} />
                <span>{loading ? 'Signing In...' : 'Sign In'}</span>
              </button>
            </div>
          </form>

          <div
            style={{
              marginTop: '1.5rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              fontSize: '0.86rem',
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>New Donor, Receiver, or Volunteer?</span>
            <Link to="/register" className="btn btn--outline btn--sm">
              <span>Create Account</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <Modal
        open={forgotOpen}
        title="Reset Your Password"
        subtitle="Enter your registered email address to request a password reset link."
        onClose={() => setForgotOpen(false)}
      >
        <form
          className="form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            setForgotBusy(true);
            try {
              const res = await api.forgotPassword(forgotEmail);
              pushToast(res.message || 'Check your email for reset instructions.', 'success');
              setForgotOpen(false);
            } catch (err) {
              pushToast(err.message, 'error');
            } finally {
              setForgotBusy(false);
            }
          }}
        >
          <div className="field">
            <label className="field__label" htmlFor="forgot-email">
              Registered Email
            </label>
            <input
              id="forgot-email"
              type="email"
              className="field__input"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="you@domain.org"
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
            <Link to="/reset-password" className="btn btn--ghost btn--sm" onClick={() => setForgotOpen(false)}>
              Have a token?
            </Link>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn--ghost" onClick={() => setForgotOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn--primary" disabled={forgotBusy}>
                {forgotBusy ? 'Sending...' : 'Send Reset Link'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
