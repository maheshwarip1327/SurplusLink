import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, Clock, Flag } from 'lucide-react';
import { api } from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { SkeletonRows } from '../../components/ui/Skeleton';

export function NotificationsPage() {
  const { token } = useAuth();
  const { pushToast } = useToast();
  const [alerts, setAlerts] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getNotifications(token, {
        unreadOnly: filter === 'unread' ? 'true' : undefined,
        limit: 50,
      });
      setAlerts(Array.isArray(res?.data) ? res.data : []);
      setUnreadCount(res?.unreadCount || 0);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, filter, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const sock = getSocket(token);
    if (!sock) return undefined;
    const onNew = (notif) => {
      setAlerts((prev) => [notif, ...prev.filter((item) => item._id !== notif._id)]);
      setUnreadCount((c) => c + 1);
    };
    const onReconnect = () => {
      load();
    };
    sock.on('notification:new', onNew);
    sock.on('connect', onReconnect);
    return () => {
      sock.off('notification:new', onNew);
      sock.off('connect', onReconnect);
    };
  }, [token, load]);

  const markRead = async (id) => {
    try {
      await api.markNotificationRead(id, token);
      setAlerts((prev) => prev.map((a) => (a._id === id ? { ...a, isRead: true } : a)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await api.markAllNotificationsRead(token);
      setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
      setUnreadCount(0);
      pushToast('All notifications marked as read.', 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">REAL-TIME ACTIVITY STREAM</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Notifications ({unreadCount} unread)
          </h1>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn--outline btn--sm" onClick={markAllRead}>
            <CheckCheck size={15} />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      <div className="category-pill-bar">
        {[
          { id: 'all', label: 'All Notifications' },
          { id: 'unread', label: `Unread (${unreadCount})` },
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
        <SkeletonRows count={4} />
      ) : alerts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Bell size={22} />
          </div>
          <div style={{ fontWeight: 600 }}>All caught up</div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
            New request updates, volunteer assignments, and verification alerts appear here in real time.
          </p>
        </div>
      ) : (
        <div className="timeline-rail">
          {alerts.map((a) => {
            const isAlert = a.type === 'ADMIN_ALERT' || a.type === 'RESOURCE_EXPIRED' || a.type === 'REQUEST_REJECTED';
            return (
              <div
                key={a._id}
                className="surface-card timeline-node"
                style={{
                  padding: '1.1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.9rem',
                  opacity: a.isRead ? 0.78 : 1,
                  borderColor: a.isRead ? undefined : 'rgba(19, 99, 69, 0.35)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                  <div className={`icon-medallion ${isAlert ? 'icon-medallion--clay' : 'icon-medallion--emerald'}`}>
                    {isAlert ? <Flag size={18} /> : <Clock size={18} />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{a.title}</div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{a.message}</div>
                    <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {new Date(a.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                {!a.isRead && (
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => markRead(a._id)}>
                    <Check size={14} />
                    <span>Mark Read</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
