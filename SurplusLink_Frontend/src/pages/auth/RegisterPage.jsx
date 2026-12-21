import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, EyeOff, HeartHandshake, ShieldAlert, Truck, Users } from 'lucide-react';
import { PUBLIC_ROLES } from '../../constants/domain';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ROLE_CARDS = {
  Donor: {
    icon: Users,
    medallion: 'icon-medallion--emerald',
    title: 'Donor Partner',
    desc: 'Publish surplus food, books, clothes, or essentials once verified.',
  },
  Receiver: {
    icon: HeartHandshake,
    medallion: 'icon-medallion--amber',
    title: 'NGO / Receiver',
    desc: 'Browse verified listings, request quantities, and track deliveries.',
  },
  Volunteer: {
    icon: Truck,
    medallion: 'icon-medallion--saffron',
    title: 'Volunteer Courier',
    desc: 'Pick up accepted batches and complete neighborhood drop-offs.',
  },
};

export function RegisterPage() {
  const { register } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    age: '',
    email: '',
    password: '',
    role: 'Donor',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    profileImage: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const identityDone =
    form.name.trim().length >= 3 &&
    Number(form.age) >= 16 &&
    form.email.includes('@') &&
    /^\d{10}$/.test(form.phone.trim()) &&
    form.password.length >= 8;
  const addressDone = Boolean(form.address.trim() && form.city.trim() && form.state.trim() && form.pincode.trim());

  const passScore =
    form.password.length >= 12 && /[0-9]/.test(form.password) && /[^A-Za-z0-9]/.test(form.password)
      ? 3
      : form.password.length >= 8
        ? 2
        : form.password.length > 0
          ? 1
          : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.name.trim().length < 3) {
      return setErrorMsg('Name must be at least 3 characters.');
    }
    if (Number(form.age) < 16) {
      return setErrorMsg('Minimum age required is 16.');
    }
    if (form.password.length < 8) {
      return setErrorMsg('Password must be at least 8 characters.');
    }
    if (!/^\d{10}$/.test(form.phone.trim())) {
      return setErrorMsg('Phone number must be exactly 10 digits.');
    }

    setSubmitting(true);
    try {
      await register({
        ...form,
        age: Number(form.age),
      });
      pushToast('Account created successfully! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container register-studio">
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '1.25rem',
          marginBottom: '2rem',
        }}
      >
        <div>
          <span className="eyebrow">SUNLIT COMMUNITY ONBOARDING</span>
          <h1 className="display-lg" style={{ marginTop: '0.6rem' }}>
            Create your SurplusLink account
          </h1>
          <p className="lead" style={{ marginTop: '0.5rem', maxWidth: '54ch' }}>
            Join SurplusLink as a Donor, Receiver, or Volunteer and start redistributing community surplus.
          </p>
        </div>

        <Link to="/login" className="btn btn--outline btn--sm">
          <span>Already registered? Sign In</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {/* Role Trio Selector */}
      <div className="register-role-trio" role="radiogroup" aria-label="Select account role">
        {PUBLIC_ROLES.map((role) => {
          const cfg = ROLE_CARDS[role];
          const Icon = cfg.icon;
          const active = form.role === role;
          return (
            <button
              key={role}
              type="button"
              onClick={() => setForm((p) => ({ ...p, role }))}
              className={`register-role-card ${active ? 'is-active' : ''}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div className={`icon-medallion ${cfg.medallion}`}>
                  <Icon size={20} />
                </div>
                {active && <span className="badge badge--verified">Selected</span>}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700, marginTop: '0.2rem' }}>
                {cfg.title}
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{cfg.desc}</div>
            </button>
          );
        })}
      </div>

      <div className="progress-steps" aria-label="Registration progress">
        <div className="progress-step is-done">
          <CheckCircle2 size={15} />
          <span>1. Role: {form.role}</span>
        </div>
        <div className={`progress-step ${identityDone ? 'is-done' : ''}`}>
          <CheckCircle2 size={15} />
          <span>2. Identity &amp; Security</span>
        </div>
        <div className={`progress-step ${addressDone ? 'is-done' : ''}`}>
          <CheckCircle2 size={15} />
          <span>3. Neighborhood Address</span>
        </div>
      </div>

      <div className="split-pane">
        <form className="surface-card surface-card--elevated" style={{ padding: '2rem' }} onSubmit={handleSubmit}>
          {errorMsg && (
            <div className="alert alert--error" style={{ marginBottom: '1.1rem' }}>
              <ShieldAlert size={18} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="form-grid">
            <div className="form-row">
              <div className="field">
                <label className="field__label" htmlFor="reg-name">
                  Full Name / Organization
                </label>
                <input
                  id="reg-name"
                  className="field__input"
                  value={form.name}
                  onChange={update('name')}
                  placeholder="Min 3 characters"
                  required
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="reg-age">
                  Age <span className="field__hint">Min 16</span>
                </label>
                <input
                  id="reg-age"
                  type="number"
                  min="16"
                  className="field__input"
                  value={form.age}
                  onChange={update('age')}
                  placeholder="24"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label className="field__label" htmlFor="reg-email">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  className="field__input"
                  value={form.email}
                  onChange={update('email')}
                  placeholder="member@domain.org"
                  required
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="reg-phone">
                  Phone <span className="field__hint">{form.phone.trim().length}/10 digits</span>
                </label>
                <input
                  id="reg-phone"
                  className="field__input"
                  value={form.phone}
                  onChange={update('phone')}
                  placeholder="9840112233"
                  maxLength={10}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="reg-pass">
                Password <span className="field__hint">Min 8 characters</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="reg-pass"
                  type={showPass ? 'text' : 'password'}
                  className="field__input"
                  style={{ paddingRight: '2.8rem' }}
                  value={form.password}
                  onChange={update('password')}
                  placeholder="At least 8 characters"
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
              {form.password.length > 0 && (
                <div className="strength-meter" aria-label="Password strength">
                  <div className={`strength-bar ${passScore === 1 ? 'is-weak' : passScore === 2 ? 'is-medium' : passScore === 3 ? 'is-strong' : ''}`} />
                  <div className={`strength-bar ${passScore === 2 ? 'is-medium' : passScore === 3 ? 'is-strong' : ''}`} />
                  <div className={`strength-bar ${passScore === 3 ? 'is-strong' : ''}`} />
                </div>
              )}
            </div>

            <div className="field">
              <label className="field__label" htmlFor="reg-address">
                Street Address
              </label>
              <input
                id="reg-address"
                className="field__input"
                value={form.address}
                onChange={update('address')}
                placeholder="42 Cathedral Garden Lane"
                required
              />
            </div>

            <div className="form-row-3">
              <div className="field">
                <label className="field__label" htmlFor="reg-city">
                  City
                </label>
                <input
                  id="reg-city"
                  className="field__input"
                  value={form.city}
                  onChange={update('city')}
                  placeholder="Chennai"
                  required
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="reg-state">
                  State
                </label>
                <input
                  id="reg-state"
                  className="field__input"
                  value={form.state}
                  onChange={update('state')}
                  placeholder="Tamil Nadu"
                  required
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="reg-pincode">
                  Pincode
                </label>
                <input
                  id="reg-pincode"
                  className="field__input"
                  value={form.pincode}
                  onChange={update('pincode')}
                  placeholder="600006"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn--primary btn--lg" disabled={submitting}>
              <span>{submitting ? 'Creating Account...' : `Complete ${form.role} Registration`}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </form>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="surface-card" style={{ overflow: 'hidden' }}>
            <div style={{ height: 210 }}>
              <img
                src="/images/impact-community.jpg"
                alt="Community surplus handoff"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div style={{ padding: '1.35rem' }}>
              <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                WHAT HAPPENS AFTER SIGNUP
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0.85rem 0 0', display: 'grid', gap: '0.55rem', fontSize: '0.88rem' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={15} style={{ color: 'var(--accent-primary)' }} />
                  <span>Encrypted password protection for every account</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={15} style={{ color: 'var(--accent-primary)' }} />
                  <span>Account activates immediately; Donors await Steward verification</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={15} style={{ color: 'var(--accent-primary)' }} />
                  <span>Sign in anytime to enter your {form.role} Console</span>
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
