import React, { useEffect, useState } from 'react';
import { PackageCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { TiltCard } from '../../components/ui/TiltCard';

export function ReceivedResourcesPage() {
  const { user, token } = useAuth();
  const [completed, setCompleted] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getReceiverRequests(user.id, token)
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        if (active) setCompleted(list.filter((r) => ['Completed', 'Delivered'].includes(r.status) || r.deliveryStatus === 'Delivered'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, token]);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">COLLECTED SUPPLIES GALLERY</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Received Resources
          </h1>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading collected supplies...</p>
      ) : completed.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <PackageCheck size={24} />
          </div>
          <div style={{ fontWeight: 600 }}>No delivered resources yet</div>
        </div>
      ) : (
        <div className="resource-grid">
          {completed.map((req) => (
            <TiltCard key={req._id} className="surface-card surface-card--interactive" style={{ overflow: 'hidden' }}>
              <div className="media-zoom" style={{ height: 165, background: 'var(--bg-muted)' }}>
                <img
                  src={getCategoryImage(req.resourceId?.category, req.resourceId?.image)}
                  alt={req.resourceId?.title || 'Delivered'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                  <span className="badge badge--neutral">{req.resourceId?.category || 'Surplus'}</span>
                  <StatusBadge value="Delivered" />
                </div>
                <h2 style={{ fontSize: '1.16rem' }}>{req.resourceId?.title || 'Resource'}</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                  From {req.donorId?.name || 'Donor'} ·{' '}
                  <span className="mono">
                    {req.requestedQuantity} {req.resourceId?.unit || 'units'}
                  </span>
                </p>
              </div>
            </TiltCard>
          ))}
        </div>
      )}
    </div>
  );
}
