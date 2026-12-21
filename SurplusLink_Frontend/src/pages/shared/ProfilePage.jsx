import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Leaf, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import { TiltCard } from '../../components/ui/TiltCard';

export function ProfilePage() {
  const { user, logout } = useAuth();

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">ACCOUNT &amp; CREDENTIALS</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            My Profile
          </h1>
        </div>
      </div>

      <div className="split-pane">
        <TiltCard className="civic-pass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontFamily: 'var(--font-display)', fontSize: '1.18rem', fontWeight: 700 }}>
              <Leaf size={18} style={{ color: '#8ee0b4' }} />
              <span>SurplusLink Pass</span>
            </div>
            <div className="civic-pass-chip" aria-hidden="true" />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <div className="mono" style={{ fontSize: '0.7rem', color: '#a9e2c3' }}>
                SURPLUSLINK MEMBER
              </div>
              <h2 style={{ fontSize: '1.6rem', color: '#ffffff', marginTop: '0.2rem' }}>{user?.name}</h2>
            </div>
            <span className="badge badge--verified" style={{ background: 'rgba(142,224,180,0.18)', color: '#a9e2c3', borderColor: 'rgba(142,224,180,0.35)' }}>
              <ShieldCheck size={13} />
              <span>{user?.role}</span>
            </span>
          </div>

          <div
            style={{
              marginTop: '1.45rem',
              paddingTop: '1.15rem',
              borderTop: '1px solid var(--border-on-ink)',
              display: 'grid',
              gap: '0.55rem',
              fontSize: '0.88rem',
              color: 'var(--text-on-ink-muted)',
            }}
          >
            <div className="mono" style={{ fontSize: '0.76rem' }}>
              Member ID: {user?.id}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Mail size={14} style={{ color: '#f6c478' }} />
              <span>{user?.email}</span>
            </div>
            {user?.phone && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Phone size={14} style={{ color: '#8ee0b4' }} />
                <span className="mono">{user.phone}</span>
              </div>
            )}
            {user?.city && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={14} style={{ color: '#f6c478' }} />
                <span>
                  {user.address ? `${user.address}, ` : ''}
                  {user.city} {user.state ? `, ${user.state}` : ''} {user.pincode}
                </span>
              </div>
            )}
          </div>
        </TiltCard>

        <div className="surface-card surface-card--elevated" style={{ padding: '1.75rem', display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="icon-medallion icon-medallion--emerald">
              <CheckCircle2 size={19} />
            </div>
            <h2 style={{ fontSize: '1.25rem' }}>Account Status</h2>
          </div>
          <p style={{ fontSize: '0.89rem', color: 'var(--text-secondary)' }}>
            Your <strong>{user?.role}</strong> account is active and signed in to the SurplusLink redistribution
            network.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '0.35rem' }}>
            <Link to={getRoleHomePath(user?.role)} className="btn btn--primary btn--sm">
              <span>Back to {user?.role} Console</span>
              <ArrowRight size={14} />
            </Link>
            <button type="button" className="btn btn--danger btn--sm" onClick={logout}>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
