import React, { useCallback, useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function ManageReportsPage() {
  const { token } = useAuth();
  const { pushToast } = useToast();
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getReports(token);
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id, status) => {
    try {
      await api.updateReport(id, status, token);
      pushToast(`Report marked ${status}.`, 'success');
      load();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">TRUST &amp; SAFETY QUEUE</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Receiver Reports
          </h1>
        </div>
      </div>

      <div className="category-pill-bar">
        {['All', 'Pending', 'Reviewed', 'Resolved', 'Rejected'].map((tab) => {
          const count = tab === 'All' ? reports.length : reports.filter((r) => r.status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              className={`category-pill ${filter === tab ? 'is-active' : ''}`}
              onClick={() => setFilter(tab)}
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
        <p style={{ color: 'var(--text-muted)' }}>Loading safety reports...</p>
      ) : reports.filter((r) => filter === 'All' || r.status === filter).length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Flag size={22} />
          </div>
          <div style={{ fontWeight: 600 }}>No reports submitted</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {reports
            .filter((r) => filter === 'All' || r.status === filter)
            .map((rep) => (
            <div key={rep._id} className="surface-card" style={{ padding: '1.35rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem' }}>
                  <img
                    src={getCategoryImage(rep.resourceId?.category, rep.resourceId?.image)}
                    alt={rep.resourceId?.title || 'Reported batch'}
                    className="thumb-sm"
                  />
                  <div>
                    <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      REPORTED BY: {rep.reportedBy?.name || 'Receiver'} ({rep.reportedBy?.email})
                    </span>
                    <h2 style={{ fontSize: '1.22rem', marginTop: '0.2rem' }}>
                      {rep.reason} — {rep.resourceId?.title || 'Resource'}
                    </h2>
                    {rep.description && (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.35rem' }}>
                        {rep.description}
                      </p>
                    )}
                  </div>
                </div>
                <StatusBadge value={rep.status} />
              </div>

              <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', marginTop: '1rem' }}>
                {['Reviewed', 'Resolved', 'Rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`btn btn--sm ${rep.status === st ? 'btn--primary' : 'btn--outline'}`}
                    disabled={rep.status === st}
                    onClick={() => updateStatus(rep._id, st)}
                  >
                    Mark {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
