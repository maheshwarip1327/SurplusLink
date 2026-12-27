import React, { useCallback, useEffect, useState } from 'react';
import { Check, Inbox, X } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { CustodyStepper } from '../../components/ui/CustodyStepper';
import { LiveTrackingPanel } from '../../components/ui/LiveTrackingPanel';
import { SkeletonRows } from '../../components/ui/Skeleton';
import { CopyIdButton } from '../../components/ui/CopyIdButton';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

export function ReceivedRequestsPage() {
  const { user, token } = useAuth();
  const { pushToast } = useToast();

  const [requests, setRequests] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getDonorRequests(user.id, token);
      const list = Array.isArray(data) ? data : [];
      setRequests(list);
      if (list.length > 0 && !selectedId) setSelectedId(list[0]._id);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, token, pushToast, selectedId]);

  useEffect(() => {
    load();
  }, [load]);

  const selected = requests.find((r) => r._id === selectedId) || requests[0];

  const handleDecision = async (id, decision) => {
    setBusy(true);
    try {
      await api.updateRequestStatus(id, decision, token);
      pushToast(
        decision === 'Accepted'
          ? 'Request accepted! Resource is now Reserved and competing pending requests were rejected.'
          : 'Request rejected.',
        'success'
      );
      await load();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">INCOMING REQUEST TRIAGE</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Requests from Receivers
          </h1>
        </div>
      </div>

      {loading ? (
        <SkeletonRows count={4} />
      ) : requests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Inbox size={24} />
          </div>
          <div style={{ fontWeight: 600 }}>No receiver requests yet</div>
        </div>
      ) : (
        <div className="split-pane">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {requests.map((req) => (
              <button
                key={req._id}
                type="button"
                onClick={() => setSelectedId(req._id)}
                className="surface-card"
                style={{
                  padding: '0.95rem 1.05rem',
                  textAlign: 'left',
                  borderColor: selected?._id === req._id ? 'var(--accent-primary)' : undefined,
                  background: selected?._id === req._id ? 'var(--bg-surface)' : 'var(--bg-canvas)',
                  display: 'flex',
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
                    <div style={{ fontWeight: 600 }}>{req.resourceId?.title || 'Resource'}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.12rem' }}>
                      {req.receiverId?.name || 'Receiver'} · {req.requestedQuantity} {req.resourceId?.unit || 'units'}
                    </div>
                  </div>
                </div>
                <StatusBadge value={req.status} />
              </button>
            ))}
          </div>

          {selected && (
            <div className="surface-card surface-card--elevated" style={{ overflow: 'hidden' }}>
              <div style={{ height: 150, background: 'var(--bg-muted)' }}>
                <img
                  src={getCategoryImage(selected.resourceId?.category, selected.resourceId?.image)}
                  alt={selected.resourceId?.title || 'Surplus'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                  <div>
                    <CopyIdButton value={selected._id} label={`ID: ${selected._id.slice(-8)}`} />
                    <h2 style={{ fontSize: '1.35rem', marginTop: '0.35rem' }}>
                      {selected.resourceId?.title || 'Surplus Batch'}
                    </h2>
                  </div>
                  <StatusBadge value={selected.status} />
                </div>

                <div
                  style={{
                    marginTop: '1rem',
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-hairline)',
                    display: 'grid',
                    gap: '0.4rem',
                    fontSize: '0.88rem',
                  }}
                >
                  <div>
                    <strong>Receiver:</strong> {selected.receiverId?.name} ({selected.receiverId?.city})
                  </div>
                  <div>
                    <strong>Contact:</strong> {selected.receiverId?.phone} · {selected.receiverId?.email}
                  </div>
                  <div>
                    <strong>Requested Quantity:</strong> {selected.requestedQuantity}{' '}
                    {selected.resourceId?.unit || 'units'}
                  </div>
                  {selected.message && (
                    <div>
                      <strong>Note:</strong> “{selected.message}”
                    </div>
                  )}
                </div>

                <CustodyStepper request={selected} />
                <LiveTrackingPanel requestId={selected._id} status={selected.status} />

                {['Pending', 'Accepted', 'Volunteer Assigned'].includes(selected.status) && (
                  <div style={{ marginTop: '1.35rem' }}>
                    {selected.status === 'Pending' && (
                      <div className="alert alert--warning" style={{ marginBottom: '0.9rem', fontSize: '0.82rem' }}>
                        <span>
                          Accepting deducts and reserves the requested quantity from your available batch.
                        </span>
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                      {selected.status === 'Pending' && (
                        <button
                          type="button"
                          className="btn btn--primary"
                          disabled={busy}
                          onClick={() => handleDecision(selected._id, 'Accepted')}
                        >
                          <Check size={16} />
                          <span>Accept &amp; Reserve</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--outline"
                        disabled={busy}
                        onClick={() => setRejectTarget(selected)}
                      >
                        <X size={16} />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title="Reject Receiver Request?"
        message={`Reject ${rejectTarget?.receiverId?.name || 'this receiver'}'s request for "${rejectTarget?.resourceId?.title || 'this batch'}"?`}
        confirmLabel="Reject Request"
        tone="warning"
        busy={busy}
        onConfirm={async () => {
          await handleDecision(rejectTarget._id, 'Rejected');
          setRejectTarget(null);
        }}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  );
}
