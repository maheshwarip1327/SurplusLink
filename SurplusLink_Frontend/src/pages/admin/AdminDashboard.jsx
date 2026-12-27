import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Check,
  Download,
  Flag,
  Layers,
  ShieldCheck,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';

export function AdminDashboard() {
  const { token } = useAuth();
  const { pushToast } = useToast();
  const [resources, setResources] = useState([]);
  const [reports, setReports] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [resList, repList, analyticsData] = await Promise.all([
        api.getResources(token),
        api.getReports(token),
        api.getAdminAnalytics(token, { startDate, endDate }),
      ]);
      setResources(Array.isArray(resList) ? resList : []);
      setReports(Array.isArray(repList) ? repList : []);
      setAnalytics(analyticsData || null);
    } catch (err) {
      pushToast(err.message || 'Failed to load dashboard analytics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, startDate, endDate, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleQuickVerify = async (id, status) => {
    setBusyId(id);
    try {
      await api.verifyResource(id, status, token);
      pushToast(`Resource marked ${status}.`, 'success');
      load();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    if (!analytics) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Registered Users', analytics.users?.total ?? 0],
      ['Active Donors', analytics.users?.activeDonors ?? 0],
      ['Active Receivers', analytics.users?.activeReceivers ?? 0],
      ['Active Volunteers', analytics.users?.activeVolunteers ?? 0],
      ['Unverified Users', analytics.users?.unverified ?? 0],
      ['Total Resources', analytics.resources?.total ?? 0],
      ['Available Resources', analytics.resources?.available ?? 0],
      ['Reserved Resources', analytics.resources?.reserved ?? 0],
      ['Expired Resources', analytics.resources?.expired ?? 0],
      ['Pending Requests', analytics.requests?.pending ?? 0],
      ['Accepted Requests', analytics.requests?.accepted ?? 0],
      ['Completed Deliveries', analytics.requests?.delivered ?? 0],
      ['Units Delivered', analytics.requests?.unitsDelivered ?? 0],
      ['Pending Safety Reports', analytics.reports?.pending ?? 0],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `surpluslink-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast('CSV report downloaded.', 'success');
  };

  const pendingResources = resources.filter((r) => r.verificationStatus === 'Pending');
  const pendingReports = reports.filter((r) => r.status === 'Pending');
  const users = analytics?.users || {};
  const resStats = analytics?.resources || {};
  const reqStats = analytics?.requests || {};
  const monthlyDonations = analytics?.monthlyDonations || [];
  const volunteerActivity = analytics?.volunteerActivity || [];

  return (
    <div>
      <section className="workspace-hero-banner">
        <div>
          <span className="eyebrow eyebrow--light">PLATFORM STEWARDSHIP OVERVIEW</span>
          <h1 className="display-md" style={{ color: '#fff', marginTop: '0.55rem' }}>
            Admin Trust &amp; Dispatch Console
          </h1>
          <p style={{ color: 'var(--text-on-ink-muted)', marginTop: '0.45rem', fontSize: '0.92rem', maxWidth: '48ch' }}>
            Live database analytics for users, surplus inventory, request custody, volunteer deliveries, and safety reports.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '1.1rem' }}>
            <Link to="/admin/verify-resources" className="btn btn--amber btn--sm">
              <ShieldCheck size={15} />
              <span>Review Queue ({pendingResources.length})</span>
            </Link>
            <Link
              to="/admin/assign-volunteers"
              className="btn btn--outline btn--sm"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'var(--border-on-ink)' }}
            >
              <Truck size={15} />
              <span>Assign Volunteers</span>
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!analytics}
              className="btn btn--outline btn--sm"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'var(--border-on-ink)' }}
            >
              <Download size={15} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
        <div className="workspace-hero-banner__media">
          <img src="/images/civic-supplies.jpg" alt="Curated community surplus categories" />
        </div>
      </section>

      {/* Date Range Filter */}
      <div
        className="surface-card"
        style={{
          padding: '0.9rem 1.15rem',
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>
          <Calendar size={15} style={{ color: 'var(--accent-primary)' }} />
          Filter by Date:
        </span>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="field__input"
          style={{ width: 'auto', padding: '0.35rem 0.6rem' }}
          aria-label="Start date"
        />
        <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>to</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="field__input"
          style={{ width: 'auto', padding: '0.35rem 0.6rem' }}
          aria-label="End date"
        />
        {(startDate || endDate) && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Primary KPI Grid */}
      <div className="kpi-grid">
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              REGISTERED USERS
            </div>
            <div className="kpi-tile__value">{loading ? '—' : users.total ?? 0}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {users.activeDonors ?? 0} donors · {users.activeReceivers ?? 0} receivers · {users.activeVolunteers ?? 0} vols
            </div>
          </div>
          <div className="icon-medallion icon-medallion--emerald">
            <Users size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              PENDING VERIFICATION
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-amber)' }}>
              {loading ? '—' : resStats.pendingVerification ?? pendingResources.length}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {users.unverified ?? 0} unverified user accounts
            </div>
          </div>
          <div className="icon-medallion icon-medallion--amber">
            <ShieldCheck size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              COMPLETED DELIVERIES
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-primary)' }}>
              {loading ? '—' : reqStats.delivered ?? 0}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {reqStats.unitsDelivered ?? 0} units delivered · {reqStats.pending ?? 0} pending
            </div>
          </div>
          <div className="icon-medallion icon-medallion--saffron">
            <Truck size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              INVENTORY / REPORTS
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-clay)' }}>
              {loading ? '—' : resStats.available ?? 0}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {resStats.expired ?? 0} expired · {pendingReports.length} open reports
            </div>
          </div>
          <div className="icon-medallion icon-medallion--clay">
            <Flag size={20} />
          </div>
        </div>
      </div>

      <div className="split-pane">
        <section className="surface-card" style={{ padding: '1.45rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Instant Verification Queue</h2>
            <Link to="/admin/verify-resources" className="btn btn--ghost btn--sm">
              <span>Inspect All</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <p style={{ color: 'var(--text-muted)' }}>Loading verification queue...</p>
          ) : pendingResources.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}>
              <ShieldCheck size={22} style={{ color: 'var(--accent-primary)', marginBottom: '0.4rem' }} />
              <div style={{ fontWeight: 600 }}>Verification queue is clear</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {pendingResources.slice(0, 4).map((r) => (
                <div
                  key={r._id}
                  style={{
                    padding: '0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-hairline)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img src={getCategoryImage(r.category, r.image)} alt={r.title} className="thumb-sm" />
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.title}</div>
                      <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {r.quantity} {r.unit} · Donor: {r.donorId?.name || 'Donor'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      disabled={busyId === r._id}
                      onClick={() => handleQuickVerify(r._id, 'Verified')}
                    >
                      <Check size={14} />
                      <span>Verify</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      disabled={busyId === r._id}
                      onClick={() => handleQuickVerify(r._id, 'Rejected')}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card" style={{ padding: '1.45rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Monthly Donations</h2>
            <Layers size={18} style={{ color: 'var(--accent-primary)' }} />
          </div>
          {monthlyDonations.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}>
              <div style={{ fontWeight: 600 }}>No donations in selected range</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.55rem' }}>
              {monthlyDonations.map((m) => (
                <div
                  key={m.month}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.55rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-canvas)',
                    fontSize: '0.86rem',
                  }}
                >
                  <span className="mono" style={{ fontWeight: 600 }}>{m.month}</span>
                  <span className="mono" style={{ color: 'var(--accent-primary)' }}>
                    {m.units} units · {m.count} listings
                  </span>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.35rem', marginBottom: '0.75rem' }}>
            <h3 style={{ fontSize: '1.05rem' }}>Volunteer Activity</h3>
            <Link to="/admin/manage-users" className="btn btn--ghost btn--sm">
              <UserCheck size={14} />
              <span>Manage Users</span>
            </Link>
          </div>
          {volunteerActivity.length === 0 ? (
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No volunteer accounts registered yet.</div>
          ) : (
            <div style={{ display: 'grid', gap: '0.45rem' }}>
              {volunteerActivity.slice(0, 5).map((v) => (
                <div
                  key={v._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.5rem 0.7rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-canvas)',
                    fontSize: '0.82rem',
                  }}
                >
                  <span>
                    <strong>{v.name}</strong> {v.city ? `· ${v.city}` : ''}
                  </span>
                  <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                    {v.activeAssignmentsCount}/{v.maxActiveDeliveries} active · {v.deliveredCount} delivered
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
