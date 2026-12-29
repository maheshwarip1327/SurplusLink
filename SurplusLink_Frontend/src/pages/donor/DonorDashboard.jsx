import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, Clock, Layers, Package, PlusCircle, ShieldAlert, Truck, X } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonRows } from '../../components/ui/Skeleton';

export function DonorDashboard() {
  const { user, token } = useAuth();
  const { pushToast } = useToast();
  const [resources, setResources] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [resList, reqList] = await Promise.all([
        api.getDonorResources(user.id, token),
        api.getDonorRequests(user.id, token),
      ]);
      setResources(Array.isArray(resList) ? resList : []);
      setRequests(Array.isArray(reqList) ? reqList : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user.id, token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleQuickDecision = async (reqId, decision) => {
    setBusyId(reqId);
    try {
      await api.updateRequestStatus(reqId, decision, token);
      pushToast(`Request ${decision.toLowerCase()}!`, 'success');
      load();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const available = resources.filter((r) => r.status === 'Available').length;
  const reserved = resources.filter((r) => r.status === 'Reserved').length;
  const completed =
    requests.filter((r) => ['Delivered', 'Completed'].includes(r.status) || r.deliveryStatus === 'Delivered').length ||
    resources.filter((r) => r.status === 'Completed').length;
  const pendingRequests = requests.filter((r) => r.status === 'Pending');

  return (
    <div>
      {/* Warm Sunlit Kraft Masthead (Distinct from dark canopy banners) */}
      <section
        className="surface-card surface-card--elevated"
        style={{
          padding: '1.65rem 1.85rem',
          marginBottom: '1.65rem',
          background: 'linear-gradient(135deg, #ffffff 0%, #f5efe3 65%, #e5f3eb 100%)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1.25rem',
        }}
      >
        <div>
          <span className="eyebrow">DONOR PANTRY &amp; INVENTORY COMMAND</span>
          <h1 className="display-md" style={{ marginTop: '0.55rem' }}>
            Good day, {user.name}
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.35rem', fontSize: '0.92rem' }}>
            You currently have <strong>{available}</strong> available batches and{' '}
            <strong>{pendingRequests.length}</strong> incoming requests waiting for a decision.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
          <Link to="/donor/add-resource" className="btn btn--primary">
            <PlusCircle size={16} />
            <span>Publish Surplus</span>
          </Link>
          <Link to="/donor/my-resources" className="btn btn--outline">
            <span>Manage Inventory</span>
          </Link>
        </div>
      </section>

      {error && (
        <div className="alert alert--error" style={{ marginBottom: '1.25rem' }}>
          <ShieldAlert size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="kpi-grid">
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              TOTAL LISTINGS
            </div>
            <div className="kpi-tile__value">{resources.length}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Batches submitted</div>
          </div>
          <div className="icon-medallion icon-medallion--saffron">
            <Layers size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              AVAILABLE NOW
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-primary)' }}>
              {available}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Open for requests</div>
          </div>
          <div className="icon-medallion icon-medallion--emerald">
            <Package size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              RESERVED IN TRANSIT
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-amber)' }}>
              {reserved}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Awaiting courier completion</div>
          </div>
          <div className="icon-medallion icon-medallion--amber">
            <Truck size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              COMPLETED DONATIONS
            </div>
            <div className="kpi-tile__value">{completed}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Confirmed delivered</div>
          </div>
          <div className="icon-medallion icon-medallion--emerald">
            <CheckCircle2 size={20} />
          </div>
        </div>
      </div>

      <div className="split-pane">
        <section className="surface-card" style={{ padding: '1.45rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Quick Request Triage ({pendingRequests.length})</h2>
            <Link to="/donor/received-requests" className="btn btn--ghost btn--sm">
              <span>Full Inspector</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <SkeletonRows count={3} />
          ) : pendingRequests.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}>
              <Clock size={24} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 600 }}>No pending requests right now</div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Verified listings open for Receivers will appear here when requested.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {pendingRequests.slice(0, 4).map((req) => (
                <div
                  key={req._id}
                  style={{
                    padding: '0.9rem',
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
                    <img
                      src={getCategoryImage(req.resourceId?.category, req.resourceId?.image)}
                      alt={req.resourceId?.title || 'Resource'}
                      className="thumb-sm"
                    />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                        {req.resourceId?.title || 'Surplus Resource'}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {req.receiverId?.name || 'Receiver'} · {req.requestedQuantity}{' '}
                        {req.resourceId?.unit || 'units'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      disabled={busyId === req._id}
                      onClick={() => handleQuickDecision(req._id, 'Accepted')}
                    >
                      <Check size={14} />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      disabled={busyId === req._id}
                      onClick={() => handleQuickDecision(req._id, 'Rejected')}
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Recent Surplus Batches</h2>
            <Link to="/donor/my-resources" className="btn btn--ghost btn--sm">
              <span>All Batches</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <SkeletonRows count={3} />
          ) : resources.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}>
              <Package size={24} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 600 }}>No surplus batches published yet</div>
              <Link to="/donor/add-resource" className="btn btn--primary btn--sm" style={{ marginTop: '0.75rem' }}>
                Add First Resource
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {resources.slice(0, 4).map((item) => (
                <div
                  key={item._id}
                  style={{
                    padding: '0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-hairline)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img src={getCategoryImage(item.category, item.image)} alt={item.title} className="thumb-sm" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.title}</div>
                      <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {item.quantity} {item.unit} · {item.area}, {item.city}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <StatusBadge value={item.verificationStatus} />
                    <StatusBadge value={item.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
