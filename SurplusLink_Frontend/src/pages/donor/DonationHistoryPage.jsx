import React, { useEffect, useState } from 'react';
import { PackageCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function DonationHistoryPage() {
  const { user, token } = useAuth();
  const [completed, setCompleted] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [resources, requests] = await Promise.all([
          api.getDonorResources(user.id, token),
          api.getDonorRequests(user.id, token),
        ]);
        const doneReqs = (Array.isArray(requests) ? requests : []).filter(
          (r) => ['Delivered', 'Completed'].includes(r.status) || r.deliveryStatus === 'Delivered'
        );
        const doneReqResourceIds = new Set(
          doneReqs.map((r) => String(r.resourceId?._id || r.resourceId || ''))
        );
        const doneRes = (Array.isArray(resources) ? resources : []).filter(
          (r) => r.status === 'Completed' && !doneReqResourceIds.has(String(r._id))
        );
        if (active) {
          const reqEntries = doneReqs.map((r) => ({
            id: r._id,
            title: r.resourceId?.title || 'Surplus Batch',
            category: r.resourceId?.category,
            image: r.resourceId?.image,
            qty: `${r.requestedQuantity} ${r.resourceId?.unit || 'units'}`,
            partner: r.receiverId?.name || 'Community Receiver',
            volunteer: r.volunteerId?.name || '',
            city: r.receiverId?.city || r.resourceId?.city || '',
            date: r.deliveredAt || r.updatedAt || r.createdAt,
            badge: 'Delivered',
          }));
          const resEntries = doneRes.map((res) => ({
            id: res._id,
            title: res.title,
            category: res.category,
            image: res.image,
            qty: `${res.totalQuantity || res.quantity} ${res.unit}`,
            partner: 'Delivered via SurplusLink Relay',
            volunteer: '',
            city: res.city,
            date: res.updatedAt || res.createdAt,
            badge: 'Completed',
          }));
          const merged = [...reqEntries, ...resEntries].sort(
            (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
          );
          setCompleted(merged);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user.id, token]);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">CHRONOLOGICAL MILESTONE ARCHIVE</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Completed Donation History
          </h1>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading donation archive...</p>
      ) : completed.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <PackageCheck size={24} />
          </div>
          <div style={{ fontWeight: 600 }}>No completed donations yet</div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
            Donations appear here once a Volunteer marks final delivery.
          </p>
        </div>
      ) : (
        <div className="timeline-rail">
          {completed.map((entry) => (
            <div
              key={entry.id}
              className="surface-card timeline-node"
              style={{
                padding: '1.15rem 1.35rem',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                <img src={getCategoryImage(entry.category, entry.image)} alt={entry.title} className="thumb-sm" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{entry.title}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.18rem' }}>
                    Delivered to <strong>{entry.partner}</strong>
                    {entry.volunteer ? ` · Courier: ${entry.volunteer}` : ''}
                    {entry.city ? ` · ${entry.city}` : ''}
                  </div>
                  {entry.date && (
                    <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.18rem' }}>
                      {new Date(entry.date).toLocaleString()}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  {entry.qty}
                </span>
                <StatusBadge value={entry.badge || 'Delivered'} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
