import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, KeyRound, ShieldAlert } from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [token, setToken] = useState(() => searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!token.trim()) return setErrorMsg('Reset token is required.');
    if (newPassword.length < 8) return setErrorMsg('New password must be at least 8 characters.');

    setSubmitting(true);
    try {
      await api.resetPassword(token.trim(), newPassword);
      pushToast('Password reset successfully! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ paddingBlock: '3.5rem', display: 'flex', justifyContent: 'center' }}>
      <form
        className="surface-card surface-card--elevated"
        style={{ width: 'min(100%, 480px)', padding: '2.1rem' }}
        onSubmit={handleSubmit}
      >
        <span className="eyebrow">ACCOUNT RECOVERY</span>
        <h1 className="display-md" style={{ marginTop: '0.5rem' }}>
          Set a New Password
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.35rem', marginBottom: '1.3rem' }}>
          Paste your reset token from your email and choose a strong new password (minimum 8 characters).
        </p>

        {errorMsg && (
          <div className="alert alert--error" style={{ marginBottom: '1rem' }}>
            <ShieldAlert size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="form-grid">
          <div className="field">
            <label className="field__label" htmlFor="reset-token">
              Reset Token
            </label>
            <input
              id="reset-token"
              className="field__input mono"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste reset token"
              required
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="reset-new-pass">
              New Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="reset-new-pass"
                type={showPass ? 'text' : 'password'}
                className="field__input"
                style={{ paddingRight: '2.8rem' }}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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
          </div>

          <button type="submit" className="btn btn--primary btn--lg" disabled={submitting}>
            <KeyRound size={16} />
            <span>{submitting ? 'Updating Password...' : 'Reset Password'}</span>
          </button>
        </div>

        <div style={{ marginTop: '1.25rem', fontSize: '0.86rem', textAlign: 'center' }}>
          <Link to="/login" className="btn btn--ghost btn--sm">
            <span>Back to Sign In</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </form>
    </div>
  );
}
