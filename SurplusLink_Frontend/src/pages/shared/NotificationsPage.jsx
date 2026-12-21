import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Clock, Flag } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export function NotificationsPage() {
  const { user, token } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function synthesize() {
      const feed = [];
      try {
        if (user.role === 'Donor') {
          const [resList, reqList] = await Promise.all([
            api.getDonorResources(user.id, token),
            api.getDonorRequests(user.id, token),
          ]);
          (reqList || []).forEach((r) => {
            feed.push({
              id: r._id,
              kind: r.status === 'Pending' ? 'action' : 'done',
              title: `Request ${r.status}: ${r.resourceId?.title || 'Batch'}`,
              detail: `${r.receiverId?.name || 'Receiver'} requested ${r.requestedQuantity} ${r.resourceId?.unit || 'units'}.`,
            });
          });
          (resList || []).forEach((item) => {
            if (item.verificationStatus === 'Pending') {
              feed.push({
                id: `v-${item._id}`,
                kind: 'action',
                title: `Pending Admin Verification: ${item.title}`,
                detail: 'Awaiting steward review before appearing to Receivers.',
              });
            }
          });
        } else if (user.role === 'Receiver') {
          const reqs = await api.getReceiverRequests(user.id, token);
          (reqs || []).forEach((r) => {
            feed.push({
              id: r._id,
              kind: r.deliveryStatus === 'Delivered' ? 'done' : 'action',
              title: `${r.resourceId?.title || 'Resource'} · ${r.status}`,
              detail: `Pickup: ${r.pickupStatus} · Delivery: ${r.deliveryStatus}`,
            });
          });
        } else if (user.role === 'Volunteer') {
          const reqs = await api.getVolunteerRequests(user.id, token);
          (reqs || []).forEach((r) => {
            feed.push({
              id: r._id,
              kind: r.deliveryStatus === 'Delivered' ? 'done' : 'action',
              title: `Dispatch: ${r.resourceId?.title || 'Parcel'}`,
              detail: `${r.donorId?.name} -> ${r.receiverId?.name} (${r.pickupStatus} / ${r.deliveryStatus})`,
            });
          });
        } else if (user.role === 'Admin') {
          const [resList, reps] = await Promise.all([api.getResources(token), api.getReports(token)]);
          (resList || [])
            .filter((r) => r.verificationStatus === 'Pending')
            .forEach((r) => {
              feed.push({
                id: `adm-r-${r._id}`,
                kind: 'action',
                title: `Verification Needed: ${r.title}`,
                detail: `Submitted by ${r.donorId?.name || 'Donor'} in ${r.city}`,
              });
            });
          (reps || [])
            .filter((rp) => rp.status === 'Pending')
            .forEach((rp) => {
              feed.push({
                id: `adm-rep-${rp._id}`,
                kind: 'flag',
                title: `Open Report: ${rp.reason}`,
                detail: `Reported by ${rp.reportedBy?.name || 'Receiver'}`,
              });
            });
        }
      } finally {
        if (active) {
          setAlerts(feed);
          setLoading(false);
        }
      }
    }
    synthesize();
    return () => {
      active = false;
    };
  }, [user.id, user.role, token]);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">LIVE ACTIVITY STREAM</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Notifications &amp; Custody Alerts
          </h1>
        </div>
      </div>

      <div className="category-pill-bar">
        {[
          { id: 'all', label: 'All Alerts' },
          { id: 'action', label: 'Action Needed' },
          { id: 'done', label: 'Completed' },
          { id: 'flag', label: 'Flags' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`category-pill ${filter === t.id ? 'is-active' : ''}`}
            onClick={() => setFilter(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Syncing live status alerts...</p>
      ) : alerts.filter((a) => filter === 'all' || a.kind === filter).length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Bell size={22} />
          </div>
          <div style={{ fontWeight: 600 }}>All caught up</div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
            New request decisions, volunteer checkpoints, and verification notices appear here automatically.
          </p>
        </div>
      ) : (
        <div className="timeline-rail">
          {alerts
            .filter((a) => filter === 'all' || a.kind === filter)
            .map((a) => (
            <div
              key={a.id}
              className="surface-card timeline-node"
              style={{ padding: '1.1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.9rem' }}
            >
              <div
                className={`icon-medallion ${
                  a.kind === 'done'
                    ? 'icon-medallion--emerald'
                    : a.kind === 'flag'
                      ? 'icon-medallion--clay'
                      : 'icon-medallion--amber'
                }`}
              >
                {a.kind === 'done' ? <CheckCircle2 size={18} /> : a.kind === 'flag' ? <Flag size={18} /> : <Clock size={18} />}
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>{a.title}</div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{a.detail}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
