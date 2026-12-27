import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, ShieldCheck, UserCheck, X } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CopyIdButton } from '../../components/ui/CopyIdButton';
import { SkeletonRows } from '../../components/ui/Skeleton';

export function ManageUsersPage() {
  const { user: currentUser, token } = useAuth();
  const { pushToast } = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getUsers(token, {
        role: roleFilter || undefined,
        isActive: activeFilter || undefined,
        search: search.trim() || undefined,
        page,
        limit: 15,
      });
      setUsers(Array.isArray(res?.data) ? res.data : []);
      setPagination(res?.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, roleFilter, activeFilter, search, page, pushToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleVerify = async (id, isVerified) => {
    setBusyId(id);
    try {
      await api.verifyUser(id, isVerified, token);
      pushToast(`User ${isVerified ? 'verified' : 'unverified'} successfully.`, 'success');
      loadUsers();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleActive = async (id, isActive) => {
    setBusyId(id);
    try {
      await api.setUserActive(id, isActive, token);
      pushToast(`User account ${isActive ? 'activated' : 'deactivated'}.`, 'success');
      loadUsers();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleVolunteerAvail = async (id, isAvailable) => {
    setBusyId(id);
    try {
      await api.adminUpdateVolunteerAvailability(id, { isAvailable }, token);
      pushToast(`Volunteer marked ${isAvailable ? 'Available' : 'Offline'}.`, 'success');
      loadUsers();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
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
        <span className="badge badge--verified">
          <UserCheck size={13} />
          <span>{pagination.total} Registered Users</span>
        </span>
      </div>

      {/* Filter & Search Toolbar */}
      <div
        className="surface-card"
        style={{
          padding: '1rem 1.15rem',
          marginBottom: '1.35rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '0.85rem',
        }}
      >
        <div className="field">
          <label className="field__label" htmlFor="usr-search">
            Search Name / Email / City
          </label>
          <div className="input-wrap">
            <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              id="usr-search"
              className="field__input"
              style={{ paddingLeft: '2.15rem', paddingRight: '2.15rem' }}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search members..."
            />
            {search && (
              <button
                type="button"
                className="input-clear-btn"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="usr-role">
            Role
          </label>
          <select
            id="usr-role"
            className="field__select"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            <option value="Donor">Donor</option>
            <option value="Receiver">Receiver</option>
            <option value="Volunteer">Volunteer</option>
            <option value="Admin">Admin</option>
          </select>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="usr-active">
            Account Status
          </label>
          <select
            id="usr-active"
            className="field__select"
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>
        </div>
      </div>

      {loading ? (
        <SkeletonRows count={5} />
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Member ID</th>
                <th>Role &amp; Status</th>
                <th>City / Contact</th>
                <th>Steward Controls</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    No users match the selected filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u._id === currentUser?.id;
                  return (
                    <tr key={u._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{u.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{u.email}</div>
                      </td>
                      <td>
                        <CopyIdButton value={u._id} label={u._id.slice(-8)} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                          <span className="badge badge--neutral">{u.role}</span>
                          <span className={`badge ${u.isVerified ? 'badge--verified' : 'badge--pending'}`}>
                            <ShieldCheck size={11} />
                            <span>{u.isVerified ? 'Verified' : 'Unverified'}</span>
                          </span>
                          <span className={`badge ${u.isActive ? 'badge--available' : 'badge--rejected'}`}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                          {u.role === 'Volunteer' && (
                            <span className={`badge ${u.isAvailable !== false ? 'badge--verified' : 'badge--neutral'}`}>
                              {u.isAvailable !== false ? 'Online' : 'Offline'} ({u.activeAssignmentsCount || 0}/
                              {u.maxActiveDeliveries || 3})
                            </span>
                          )}
                        </div>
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
                            disabled={busyId === u._id || isSelf}
                            onClick={() => handleVerify(u._id, !u.isVerified)}
                          >
                            {u.isVerified ? 'Unverify' : 'Verify'}
                          </button>
                          <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            disabled={busyId === u._id || isSelf}
                            onClick={() => handleActive(u._id, !u.isActive)}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          {u.role === 'Volunteer' && (
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              disabled={busyId === u._id}
                              onClick={() => handleVolunteerAvail(u._id, u.isAvailable === false)}
                            >
                              {u.isAvailable === false ? 'Set Online' : 'Set Offline'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginTop: '1rem' }}>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={15} />
            <span>Prev</span>
          </button>
          <span className="mono" style={{ fontSize: '0.8rem' }}>
            Page {pagination.page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            <span>Next</span>
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
