import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Flag, Layers, ShieldCheck, Truck, UserCheck, X } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';

export function AdminDashboard() {
  const { token } = useAuth();
  const { pushToast } = useToast();
  const [resources, setResources] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [resList, repList] = await Promise.all([api.getResources(token), api.getReports(token)]);
      setResources(Array.isArray(resList) ? resList : []);
      setReports(Array.isArray(repList) ? repList : []);
    } finally {
      setLoading(false);
    }
  }, [token]);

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

  const pendingResources = resources.filter((r) => r.verificationStatus === 'Pending');
  const reservedResources = resources.filter((r) => r.status === 'Reserved');
  const pendingReports = reports.filter((r) => r.status === 'Pending');

  return (
    <div>
      <section className="workspace-hero-banner">
        <div>
          <span className="eyebrow eyebrow--light">PLATFORM STEWARDSHIP OVERVIEW</span>
          <h1 className="display-md" style={{ color: '#fff', marginTop: '0.55rem' }}>
            Admin Trust &amp; Dispatch Console
          </h1>
          <p style={{ color: 'var(--text-on-ink-muted)', marginTop: '0.45rem', fontSize: '0.92rem', maxWidth: '48ch' }}>
            Verify donor accounts, approve incoming surplus batches, dispatch active volunteers, and audit reports.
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
          </div>
        </div>
        <div className="workspace-hero-banner__media">
          <img src="/images/civic-supplies.jpg" alt="Curated community surplus categories" />
        </div>
      </section>

      <div className="kpi-grid">
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              PENDING VERIFICATION
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-amber)' }}>
              {pendingResources.length}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Listings awaiting approval</div>
          </div>
          <div className="icon-medallion icon-medallion--amber">
            <ShieldCheck size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              RESERVED FOR DISPATCH
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-primary)' }}>
              {reservedResources.length}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Accepted by Donors</div>
          </div>
          <div className="icon-medallion icon-medallion--emerald">
            <Truck size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              OPEN SAFETY REPORTS
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-clay)' }}>
              {pendingReports.length}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Submitted by Receivers</div>
          </div>
          <div className="icon-medallion icon-medallion--clay">
            <Flag size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              TOTAL INVENTORY
            </div>
            <div className="kpi-tile__value">{resources.length}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Across all statuses</div>
          </div>
          <div className="icon-medallion icon-medallion--saffron">
            <Layers size={20} />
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
            <h2 style={{ fontSize: '1.25rem' }}>Steward Quick Links</h2>
          </div>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <Link to="/admin/manage-users" className="surface-card surface-card--interactive" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div className="icon-medallion icon-medallion--emerald">
                  <UserCheck size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>Verify &amp; Activate Accounts</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Verify Donors, Receivers, and Volunteers</div>
                </div>
              </div>
              <ArrowRight size={15} />
            </Link>

            <Link to="/admin/assign-volunteers" className="surface-card surface-card--interactive" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div className="icon-medallion icon-medallion--amber">
                  <Truck size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>Dispatch Volunteers</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Assign verified couriers to Accepted requests</div>
                </div>
              </div>
              <ArrowRight size={15} />
            </Link>

            <Link to="/admin/manage-reports" className="surface-card surface-card--interactive" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div className="icon-medallion icon-medallion--clay">
                  <Flag size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>Review Safety Reports ({pendingReports.length})</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Audit flagged resource listings</div>
                </div>
              </div>
              <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
