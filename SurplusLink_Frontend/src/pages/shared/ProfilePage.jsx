import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, KeyRound, Leaf, Mail, MapPin, Phone, Save, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { TiltCard } from '../../components/ui/TiltCard';
import { CopyIdButton } from '../../components/ui/CopyIdButton';

export function ProfilePage() {
  const { user, token, logout, refreshProfile } = useAuth();
  const { pushToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    age: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        age: user.age || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
        state: user.state || '',
        pincode: user.pincode || '',
      });
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateProfile(
        {
          ...form,
          age: form.age ? Number(form.age) : undefined,
        },
        token
      );
      await refreshProfile();
      pushToast('Profile updated and saved.', 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await api.uploadProfileImage(file, token);
      await refreshProfile();
      pushToast('Profile photo updated.', 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 8) {
      return pushToast('New password must be at least 8 characters.', 'error');
    }
    setChangingPwd(true);
    try {
      await api.changePassword(pwdForm.currentPassword, pwdForm.newPassword, token);
      pushToast('Password changed successfully.', 'success');
      setPwdForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">ACCOUNT &amp; CREDENTIALS</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            My Profile
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <Link to={getRoleHomePath(user?.role)} className="btn btn--outline btn--sm">
            <span>{user?.role} Console</span>
            <ArrowRight size={14} />
          </Link>
          <button type="button" className="btn btn--danger btn--sm" onClick={logout}>
            Sign Out
          </button>
        </div>
      </div>

      <div className="split-pane">
        <div style={{ display: 'grid', gap: '1.35rem' }}>
          <TiltCard className="civic-pass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontFamily: 'var(--font-display)', fontSize: '1.18rem', fontWeight: 700 }}>
                <Leaf size={18} style={{ color: '#8ee0b4' }} />
                <span>SurplusLink Pass</span>
              </div>
              <div className="civic-pass-chip" aria-hidden="true" />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                {user?.profileImage && (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid #8ee0b4' }}
                  />
                )}
                <div>
                  <div className="mono" style={{ fontSize: '0.7rem', color: '#a9e2c3' }}>
                    SURPLUSLINK MEMBER
                  </div>
                  <h2 style={{ fontSize: '1.55rem', color: '#ffffff', marginTop: '0.15rem' }}>{user?.name}</h2>
                </div>
              </div>
              <span className="badge badge--verified" style={{ background: 'rgba(142,224,180,0.18)', color: '#a9e2c3', borderColor: 'rgba(142,224,180,0.35)' }}>
                <ShieldCheck size={13} />
                <span>{user?.role}</span>
              </span>
            </div>

            <div
              style={{
                marginTop: '1.35rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-on-ink)',
                display: 'grid',
                gap: '0.55rem',
                fontSize: '0.88rem',
                color: 'var(--text-on-ink-muted)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span>Member ID:</span>
                <CopyIdButton value={user?.id || ''} />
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

            <div style={{ marginTop: '1.1rem' }}>
              <label className="btn btn--outline btn--sm" style={{ cursor: 'pointer', background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'var(--border-on-ink)' }}>
                <Camera size={14} />
                <span>{uploading ? 'Uploading...' : 'Upload Profile Photo'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleImageUpload} disabled={uploading} />
              </label>
            </div>
          </TiltCard>

          <form className="surface-card" style={{ padding: '1.5rem' }} onSubmit={handlePasswordChange}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
              <div className="icon-medallion icon-medallion--saffron">
                <KeyRound size={18} />
              </div>
              <h2 style={{ fontSize: '1.2rem' }}>Change Password</h2>
            </div>

            <div className="form-grid">
              <div className="field">
                <label className="field__label" htmlFor="cur-pwd">
                  Current Password
                </label>
                <input
                  id="cur-pwd"
                  type="password"
                  className="field__input"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="new-pwd">
                  New Password <span className="field__hint">Min 8 chars</span>
                </label>
                <input
                  id="new-pwd"
                  type="password"
                  className="field__input"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  required
                />
              </div>
              <button type="submit" className="btn btn--outline btn--sm" disabled={changingPwd}>
                <span>{changingPwd ? 'Updating...' : 'Update Password'}</span>
              </button>
            </div>
          </form>
        </div>

        <form className="surface-card surface-card--elevated" style={{ padding: '1.75rem' }} onSubmit={handleSaveProfile}>
          <h2 style={{ fontSize: '1.35rem', marginBottom: '0.35rem' }}>Edit Profile Details</h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1.2rem' }}>
            Keep your contact phone and address accurate for smooth pickup and delivery coordination.
          </p>

          <div className="form-grid">
            <div className="form-row">
              <div className="field">
                <label className="field__label" htmlFor="prof-name">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  className="field__input"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="prof-age">
                  Age
                </label>
                <input
                  id="prof-age"
                  type="number"
                  min="16"
                  className="field__input"
                  value={form.age}
                  onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="prof-phone">
                Phone (10 digits)
              </label>
              <input
                id="prof-phone"
                className="field__input"
                maxLength={10}
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="prof-address">
                Street Address
              </label>
              <input
                id="prof-address"
                className="field__input"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                required
              />
            </div>

            <div className="form-row-3">
              <div className="field">
                <label className="field__label" htmlFor="prof-city">
                  City
                </label>
                <input
                  id="prof-city"
                  className="field__input"
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="prof-state">
                  State
                </label>
                <input
                  id="prof-state"
                  className="field__input"
                  value={form.state}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="prof-pin">
                  Pincode
                </label>
                <input
                  id="prof-pin"
                  className="field__input"
                  value={form.pincode}
                  onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value }))}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn--primary" disabled={saving}>
              <Save size={15} />
              <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
