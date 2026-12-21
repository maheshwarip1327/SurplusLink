import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { CustodyStepper } from '../../components/ui/CustodyStepper';

export function MyRequestsPage() {
  const { user, token } = useAuth();
  const { pushToast } = useToast();
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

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

  const handleCancel = async (id) => {
    try {
      await api.deleteRequest(id, token);
      pushToast('Pending request cancelled.', 'success');
      load();
    } catch (err) {
      pushToast(err.message, 'error');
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
        {['All', 'Pending', 'Accepted', 'Completed', 'Rejected'].map((tab) => {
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
        <p style={{ color: 'var(--text-muted)' }}>Loading your requests...</p>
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
                    <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      REQUEST #{req._id.slice(-6)} · DONOR: {req.donorId?.name || 'Donor'}
                    </span>
                    <h2 style={{ fontSize: '1.25rem', marginTop: '0.15rem' }}>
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
                  {req.status === 'Pending' && (
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => handleCancel(req._id)}
                    >
                      <Trash2 size={14} />
                      <span>Cancel</span>
                    </button>
                  )}
                </div>
              </div>

              <CustodyStepper request={req} />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
