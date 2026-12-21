import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, UserCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function ManageUsersPage() {
  const { token } = useAuth();
  const { pushToast } = useToast();

  const [discoveredUsers, setDiscoveredUsers] = useState([]);
  const [targetUserId, setTargetUserId] = useState('');
  const [busy, setBusy] = useState(false);

  const loadDiscovered = useCallback(async () => {
    try {
      const [resources, reports] = await Promise.all([api.getResources(token), api.getReports(token)]);
      const map = new Map();
      (Array.isArray(resources) ? resources : []).forEach((r) => {
        if (r.donorId?._id) map.set(r.donorId._id, { ...r.donorId, roleHint: 'Donor' });
      });
      (Array.isArray(reports) ? reports : []).forEach((rp) => {
        if (rp.reportedBy?._id) map.set(rp.reportedBy._id, { ...rp.reportedBy, roleHint: 'Receiver' });
      });
      setDiscoveredUsers(Array.from(map.values()));
    } catch {
      // ignore initial discovery errors
    }
  }, [token]);

  useEffect(() => {
    loadDiscovered();
  }, [loadDiscovered]);

  const handleVerify = async (id, isVerified) => {
    if (!id.trim()) return pushToast('Enter a valid Member ID.', 'error');
    setBusy(true);
    try {
      await api.verifyUser(id.trim(), isVerified, token);
      pushToast(`User ${isVerified ? 'verified' : 'unverified'} successfully.`, 'success');
      loadDiscovered();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleActive = async (id, isActive) => {
    if (!id.trim()) return pushToast('Enter a valid Member ID.', 'error');
    setBusy(true);
    try {
      await api.setUserActive(id.trim(), isActive, token);
      pushToast(`User account ${isActive ? 'activated' : 'deactivated'}.`, 'success');
      loadDiscovered();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">ACCOUNT STEWARDSHIP</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Verify &amp; Manage User Accounts
          </h1>
        </div>
      </div>

      {/* Direct User ID Action Console matching PATCH /api/admin/users/:id/verify & /active */}
      <div className="surface-card surface-card--elevated" style={{ padding: '1.45rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.65rem' }}>
          <div className="icon-medallion icon-medallion--emerald">
            <UserCheck size={18} />
          </div>
          <h2 style={{ fontSize: '1.2rem' }}>Verify or Update Member by ID</h2>
        </div>
        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          Select a discovered member below or paste any Member ID directly to verify or update account status.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <input
            className="field__input mono"
            style={{ flex: '1 1 280px' }}
            value={targetUserId}
            onChange={(e) => setTargetUserId(e.target.value)}
            placeholder="Paste Member ID"
          />
          <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => handleVerify(targetUserId, true)}>
            Verify Account
          </button>
          <button type="button" className="btn btn--outline btn--sm" disabled={busy} onClick={() => handleVerify(targetUserId, false)}>
            Revoke Verify
          </button>
          <button type="button" className="btn btn--amber btn--sm" disabled={busy} onClick={() => handleActive(targetUserId, true)}>
            Activate
          </button>
          <button type="button" className="btn btn--danger btn--sm" disabled={busy} onClick={() => handleActive(targetUserId, false)}>
            Deactivate
          </button>
        </div>
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Member ID</th>
              <th>Role</th>
              <th>City / Contact</th>
              <th>Quick Steward Controls</th>
            </tr>
          </thead>
          <tbody>
            {discoveredUsers.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                  No users discovered yet from resources or reports. Paste a User _id above to verify or activate directly.
                </td>
              </tr>
            ) : (
              discoveredUsers.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{u.email}</div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm mono"
                      style={{ fontSize: '0.74rem', padding: '0.2rem 0.45rem' }}
                      onClick={() => setTargetUserId(u._id)}
                      title="Fill into Action Console"
                    >
                      {u._id}
                    </button>
                  </td>
                  <td>
                    <span className="badge badge--neutral">{u.role || u.roleHint || 'Member'}</span>
                    {typeof u.isVerified === 'boolean' && (
                      <span
                        className={`badge ${u.isVerified ? 'badge--verified' : 'badge--pending'}`}
                        style={{ marginLeft: '0.35rem' }}
                      >
                        <ShieldCheck size={11} />
                        <span>{u.isVerified ? 'Verified' : 'Unverified'}</span>
                      </span>
                    )}
                  </td>
                  <td>
                    <div>{u.city}</div>
                    <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {u.phone}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        disabled={busy}
                        onClick={() => handleVerify(u._id, true)}
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={busy}
                        onClick={() => handleActive(u._id, !(u.isActive ?? true))}
                      >
                        {u.isActive === false ? 'Activate' : 'Deactivate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
