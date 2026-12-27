import React, { useCallback, useEffect, useState } from 'react';
import { Check, ShieldCheck, Trash2, X } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonRows } from '../../components/ui/Skeleton';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

export function VerifyResourcesPage() {
  const { token } = useAuth();
  const { pushToast } = useToast();
  const [resources, setResources] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getResources(token);
      setResources(Array.isArray(data) ? data : []);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleVerify = async (id, verificationStatus) => {
    try {
      await api.verifyResource(id, verificationStatus, token);
      pushToast(`Resource marked ${verificationStatus}.`, 'success');
      load();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteResource(deleteTarget._id, token);
      pushToast('Resource deleted.', 'success');
      setDeleteTarget(null);
      load();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = filter === 'All' ? resources : resources.filter((r) => r.verificationStatus === filter);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">RESOURCE INSPECTION QUEUE</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Verify Submitted Resources
          </h1>
        </div>
      </div>

      <div className="category-pill-bar">
        {['All', 'Pending', 'Verified', 'Rejected'].map((tab) => {
          const count = tab === 'All' ? resources.length : resources.filter((r) => r.verificationStatus === tab).length;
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
        <SkeletonRows count={4} />
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <ShieldCheck size={24} style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }} />
          <div style={{ fontWeight: 600 }}>No resources in this verification filter</div>
        </div>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Donor</th>
                <th>Location</th>
                <th>Verification</th>
                <th>Status</th>
                <th>Steward Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <img src={getCategoryImage(item.category, item.image)} alt={item.title} className="thumb-sm" />
                      <div>
                        <div style={{ fontWeight: 600 }}>{item.title}</div>
                        <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {item.category} · {item.quantity} {item.unit}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>{item.donorId?.name || 'Donor'}</div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {item.donorId?.email}
                    </div>
                  </td>
                  <td>
                    {item.area}, {item.city}
                  </td>
                  <td>
                    <StatusBadge value={item.verificationStatus} />
                  </td>
                  <td>
                    <StatusBadge value={item.status} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        disabled={item.verificationStatus === 'Verified'}
                        onClick={() => handleVerify(item._id, 'Verified')}
                      >
                        <Check size={14} />
                        <span>Verify</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={item.verificationStatus === 'Rejected'}
                        onClick={() => handleVerify(item._id, 'Rejected')}
                      >
                        <X size={14} />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        disabled={item.status === 'Reserved'}
                        onClick={() => setDeleteTarget(item)}
                        title={item.status === 'Reserved' ? 'Reserved resources cannot be deleted' : 'Delete'}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Submitted Resource?"
        message={`Permanently delete "${deleteTarget?.title || ''}" from the platform?`}
        confirmLabel="Delete Resource"
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
