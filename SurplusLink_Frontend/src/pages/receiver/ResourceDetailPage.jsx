import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Flag, MapPin, Phone, Send, User } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { REPORT_REASONS, getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';

export function ResourceDetailPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requestedQuantity, setRequestedQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDesc, setReportDesc] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getResourceById(id, token)
      .then((data) => {
        if (active) {
          setResource(data);
          setRequestedQuantity(Math.min(1, data.quantity || 1));
        }
      })
      .catch((err) => {
        pushToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, token, pushToast]);

  const handleRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createRequest(
        {
          resourceId: resource._id,
          requestedQuantity: Number(requestedQuantity),
          message,
        },
        token
      );
      pushToast('Request sent to Donor!', 'success');
      navigate('/receiver/my-requests');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    try {
      await api.createReport(
        {
          resourceId: resource._id,
          reason: reportReason,
          description: reportDesc,
        },
        token
      );
      pushToast('Resource reported to Admin stewards.', 'success');
      setReportOpen(false);
      setReportDesc('');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Loading resource dossier...</p>;
  if (!resource) {
    return (
      <div className="empty-state">
        <div style={{ fontWeight: 600 }}>Resource not found</div>
        <Link to="/receiver/explore" className="btn btn--outline btn--sm" style={{ marginTop: '0.85rem' }}>
          Back to Explore
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <Link to="/receiver/explore" className="btn btn--ghost btn--sm">
          <ArrowLeft size={15} />
          <span>Back to Explore</span>
        </Link>

        <button type="button" className="btn btn--outline btn--sm" onClick={() => setReportOpen(true)}>
          <Flag size={14} />
          <span>Report Listing</span>
        </button>
      </div>

      <div className="split-pane">
        <div className="surface-card" style={{ overflow: 'hidden' }}>
          <div style={{ height: 270, background: 'var(--bg-muted)' }}>
            <img
              src={getCategoryImage(resource.category, resource.image)}
              alt={resource.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => {
                e.currentTarget.src = getCategoryImage(resource.category);
              }}
            />
          </div>

          <div style={{ padding: '1.6rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="badge badge--neutral">{resource.category}</span>
              <StatusBadge value={resource.verificationStatus} />
              <StatusBadge value={resource.status} />
            </div>

            <h1 className="display-md" style={{ marginTop: '0.9rem' }}>
              {resource.title}
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.75rem' }}>{resource.description}</p>

            <div
              style={{
                marginTop: '1.4rem',
                padding: '1rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-hairline)',
                display: 'grid',
                gap: '0.55rem',
                fontSize: '0.9rem',
              }}
            >
              <div>
                <strong>Available Quantity:</strong>{' '}
                <span className="mono">
                  {resource.quantity} {resource.unit}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MapPin size={15} style={{ color: 'var(--accent-primary)' }} />
                <span>
                  {resource.area}, {resource.city}, {resource.district}
                </span>
              </div>
              {resource.expiryDate && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--accent-amber)' }}>
                  <Calendar size={15} />
                  <span>Best before {new Date(resource.expiryDate).toLocaleDateString()}</span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <User size={15} />
                <span>Donor: {resource.donorId?.name || 'Verified Donor'}</span>
              </div>
              {resource.donorId?.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Phone size={15} />
                  <span className="mono">{resource.donorId.phone}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <form className="surface-card surface-card--elevated" style={{ padding: '1.65rem' }} onSubmit={handleRequest}>
          <span className="eyebrow">SUBMIT ALLOCATION REQUEST</span>
          <h2 style={{ fontSize: '1.45rem', marginTop: '0.45rem' }}>Request This Batch</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.35rem', marginBottom: '1.2rem' }}>
            Specify how many {resource.unit} your organization needs (up to {resource.quantity}).
          </p>

          <div className="form-grid">
            <div className="field">
              <label className="field__label" htmlFor="req-qty">
                Requested Quantity ({resource.unit})
              </label>
              <input
                id="req-qty"
                type="number"
                min="1"
                max={resource.quantity}
                className="field__input"
                value={requestedQuantity}
                onChange={(e) => setRequestedQuantity(e.target.value)}
                required
              />
              <div className="preset-row">
                {[0.25, 0.5, 1].map((ratio) => {
                  const val = Math.max(1, Math.round(resource.quantity * ratio));
                  return (
                    <button
                      key={ratio}
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => setRequestedQuantity(val)}
                    >
                      {ratio === 1 ? `Full (${val})` : `${Math.round(ratio * 100)}% (${val})`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="req-msg">
                Context / Delivery Note <span className="field__hint">Optional</span>
              </label>
              <textarea
                id="req-msg"
                className="field__textarea"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share beneficiary count, intake window, or handling instructions..."
              />
            </div>

            <button
              type="submit"
              className="btn btn--primary btn--lg"
              disabled={submitting || resource.status !== 'Available'}
            >
              <Send size={16} />
              <span>{submitting ? 'Sending Request...' : 'Send Request to Donor'}</span>
            </button>
          </div>
        </form>
      </div>

      <Modal
        open={reportOpen}
        title="Report Suspicious or Unsafe Resource"
        subtitle="Reports go straight to SurplusLink Admin stewards for review."
        onClose={() => setReportOpen(false)}
      >
        <form className="form-grid" onSubmit={handleReport}>
          <div className="field">
            <label className="field__label" htmlFor="rep-reason">
              Reason
            </label>
            <select
              id="rep-reason"
              className="field__select"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="rep-desc">
              Details
            </label>
            <textarea
              id="rep-desc"
              className="field__textarea"
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
              placeholder="Explain what stewards should verify..."
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn--ghost" onClick={() => setReportOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn--danger">
              Submit Report
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
