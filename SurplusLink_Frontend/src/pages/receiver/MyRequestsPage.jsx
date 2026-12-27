import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { CustodyStepper } from '../../components/ui/CustodyStepper';
import { LiveTrackingPanel } from '../../components/ui/LiveTrackingPanel';
import { SkeletonRows } from '../../components/ui/Skeleton';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { CopyIdButton } from '../../components/ui/CopyIdButton';

export function MyRequestsPage() {
  const { user, token } = useAuth();
  const { pushToast } = useToast();
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getReceiverRequests(user.id, token);
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, token, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.cancelRequest(cancelTarget._id, token);
      pushToast('Request cancelled and reserved inventory restored.', 'success');
      setCancelTarget(null);
      load();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">REQUEST PIPELINE TRACKER</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            My Resource Requests
          </h1>
        </div>
        <Link to="/receiver/explore" className="btn btn--outline btn--sm">
          Explore More Supplies
        </Link>
      </div>

      <div className="category-pill-bar">
        {['All', 'Pending', 'Accepted', 'Volunteer Assigned', 'Picked Up', 'Delivered', 'Rejected', 'Cancelled'].map((tab) => {
          const count = tab === 'All' ? requests.length : requests.filter((r) => r.status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              className={`category-pill ${statusFilter === tab ? 'is-active' : ''}`}
              onClick={() => setStatusFilter(tab)}
            >
              <span>{tab}</span>
              <span className="mono" style={{ fontSize: '0.72rem', opacity: 0.85 }}>
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <SkeletonRows count={4} />
      ) : requests.filter((r) => statusFilter === 'All' || r.status === statusFilter).length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Send size={22} />
          </div>
          <div style={{ fontWeight: 600 }}>No requests submitted yet</div>
          <Link to="/receiver/explore" className="btn btn--primary btn--sm" style={{ marginTop: '0.85rem' }}>
            Browse Verified Supplies
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {requests
            .filter((r) => statusFilter === 'All' || r.status === statusFilter)
            .map((req) => (
            <article key={req._id} className="surface-card" style={{ padding: '1.35rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                  <img
                    src={getCategoryImage(req.resourceId?.category, req.resourceId?.image)}
                    alt={req.resourceId?.title || 'Batch'}
                    className="thumb-sm"
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <CopyIdButton value={req._id} label={`#${req._id.slice(-6)}`} />
                      <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        DONOR: {req.donorId?.name || 'Donor'}
                      </span>
                    </div>
                    <h2 style={{ fontSize: '1.25rem', marginTop: '0.25rem' }}>
                      {req.resourceId?.title || 'Surplus Batch'}
                    </h2>
                    {req.message && (
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        Note: “{req.message}”
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <StatusBadge value={req.status} />
                  {['Pending', 'Accepted', 'Volunteer Assigned'].includes(req.status) && (
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => setCancelTarget(req)}
                    >
                      <Trash2 size={14} />
                      <span>Cancel</span>
                    </button>
                  )}
                </div>
              </div>

              <CustodyStepper request={req} />
              <LiveTrackingPanel requestId={req._id} status={req.status} />
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Pending Request?"
        message={`Withdraw your request for "${cancelTarget?.resourceId?.title || 'this surplus batch'}"?`}
        confirmLabel="Yes, Cancel Request"
        busy={cancelling}
        onConfirm={confirmCancel}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
