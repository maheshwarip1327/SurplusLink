import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Box, Calendar, Compass, MapPin, PlusCircle, ShieldAlert, Shirt, Sparkles, Utensils } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { RESOURCE_CATEGORIES, RESOURCE_UNITS, getCategoryImage } from '../../constants/domain';
import { TiltCard } from '../../components/ui/TiltCard';
import { StatusBadge } from '../../components/ui/StatusBadge';

const CATEGORY_UNITS = {
  Food: ['Kg', 'Packets', 'Litres'],
  Clothes: ['Pieces', 'Pairs', 'Bundles'],
  Books: ['Books', 'Sets', 'Boxes'],
  'Educational Supplies': ['Notebooks', 'Packs', 'Sets'],
  'Household Essentials': ['Boxes', 'Bottles', 'Packs'],
  Others: ['Pieces', 'Boxes', 'Sets'],
};

function offsetDateIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const CATEGORY_ICONS = {
  Food: Utensils,
  Clothes: Shirt,
  Books: BookOpen,
  'Educational Supplies': Compass,
  'Household Essentials': Box,
  Others: Sparkles,
};

export function AddResourcePage() {
  const { token } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Food',
    quantity: 10,
    unit: 'Kg',
    district: '',
    city: '',
    area: '',
    expiryDate: '',
    image: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const update = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (form.title.trim().length < 3) return setErrorMsg('Title must be at least 3 characters.');
    if (Number(form.quantity) < 1) return setErrorMsg('Quantity must be at least 1.');

    setSubmitting(true);
    try {
      await api.addResource(
        {
          ...form,
          quantity: Number(form.quantity),
          expiryDate: form.expiryDate ? new Date(form.expiryDate).toISOString() : null,
        },
        token
      );
      pushToast('Surplus batch submitted! Awaiting Admin verification.', 'success');
      navigate('/donor/my-resources');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to add resource');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">PUBLISH SURPLUS STUDIO</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Create a New Resource Batch
          </h1>
        </div>
      </div>

      <div className="alert alert--info" style={{ marginBottom: '1.4rem' }}>
        <span>
          Note: Your Donor account must be verified by an Admin steward to publish resources, and new listings enter
          <code className="mono"> Pending</code> review before appearing to Receivers.
        </span>
      </div>

      <div className="split-pane">
        <form className="surface-card" style={{ padding: '1.65rem' }} onSubmit={handleSubmit}>
          {errorMsg && (
            <div className="alert alert--error" style={{ marginBottom: '1rem' }}>
              <ShieldAlert size={18} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="form-grid">
            <div className="field">
              <span className="field__label">Select Supply Category</span>
              <div className="category-pill-bar" style={{ marginBottom: 0 }}>
                {RESOURCE_CATEGORIES.map((c) => {
                  const Icon = CATEGORY_ICONS[c] || Box;
                  return (
                    <button
                      key={c}
                      type="button"
                      className={`category-pill ${form.category === c ? 'is-active' : ''}`}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          category: c,
                          unit: CATEGORY_UNITS[c]?.[0] || p.unit,
                        }))
                      }
                    >
                      <Icon size={14} />
                      <span>{c}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="res-title">
                Resource Title
              </label>
              <input
                id="res-title"
                className="field__input"
                value={form.title}
                onChange={update('title')}
                placeholder="e.g. Whole-Grain Loaves & Seasonal Citrus"
                required
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="res-desc">
                Description &amp; Packaging Notes
              </label>
              <textarea
                id="res-desc"
                className="field__textarea"
                value={form.description}
                onChange={update('description')}
                placeholder="Describe condition, dietary or size breakdown, and pickup window..."
                required
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label className="field__label" htmlFor="res-qty">
                  Quantity
                </label>
                <input
                  id="res-qty"
                  type="number"
                  min="1"
                  className="field__input"
                  value={form.quantity}
                  onChange={update('quantity')}
                  required
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="res-unit">
                  Unit
                </label>
                <select id="res-unit" className="field__select" value={form.unit} onChange={update('unit')}>
                  {RESOURCE_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <div className="preset-row">
                  {(CATEGORY_UNITS[form.category] || []).map((u) => (
                    <button
                      key={u}
                      type="button"
                      className={`btn btn--sm ${form.unit === u ? 'btn--primary' : 'btn--outline'}`}
                      style={{ padding: '0.28rem 0.65rem', fontSize: '0.73rem' }}
                      onClick={() => setForm((p) => ({ ...p, unit: u }))}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="form-row-3">
              <div className="field">
                <label className="field__label" htmlFor="res-district">
                  District
                </label>
                <input
                  id="res-district"
                  className="field__input"
                  value={form.district}
                  onChange={update('district')}
                  placeholder="Chennai"
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="res-city">
                  City
                </label>
                <input
                  id="res-city"
                  className="field__input"
                  value={form.city}
                  onChange={update('city')}
                  placeholder="Chennai"
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="res-area">
                  Area / Neighborhood
                </label>
                <input
                  id="res-area"
                  className="field__input"
                  value={form.area}
                  onChange={update('area')}
                  placeholder="Gopalapuram"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label className="field__label" htmlFor="res-exp">
                  Expiry Date <span className="field__hint">Optional</span>
                </label>
                <input
                  id="res-exp"
                  type="date"
                  className="field__input"
                  value={form.expiryDate}
                  onChange={update('expiryDate')}
                />
                <div className="preset-row">
                  {[
                    { label: 'Today', days: 0 },
                    { label: '+2 Days', days: 2 },
                    { label: '+1 Week', days: 7 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className="btn btn--outline btn--sm"
                      style={{ padding: '0.26rem 0.62rem', fontSize: '0.72rem' }}
                      onClick={() => setForm((prev) => ({ ...prev, expiryDate: offsetDateIso(p.days) }))}
                    >
                      {p.label}
                    </button>
                  ))}
                  {form.expiryDate && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      style={{ padding: '0.26rem 0.55rem', fontSize: '0.72rem' }}
                      onClick={() => setForm((prev) => ({ ...prev, expiryDate: '' }))}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="res-img">
                  Custom Image URL <span className="field__hint">Auto-matched if empty</span>
                </label>
                <input
                  id="res-img"
                  className="field__input"
                  value={form.image}
                  onChange={update('image')}
                  placeholder="Optional photo URL"
                />
              </div>
            </div>

            <button type="submit" className="btn btn--primary btn--lg" disabled={submitting}>
              <PlusCircle size={17} />
              <span>{submitting ? 'Publishing...' : 'Submit Resource for Verification'}</span>
            </button>
          </div>
        </form>

        {/* Live 3D Tilted Preview Card */}
        <div style={{ position: 'sticky', top: '92px' }}>
          <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '0.65rem' }}>
            LIVE 3D RECEIVER CARD PREVIEW
          </div>
          <TiltCard className="surface-card surface-card--elevated" style={{ overflow: 'hidden' }}>
            <div className="media-zoom" style={{ height: 210, background: 'var(--bg-muted)' }}>
              <img
                src={getCategoryImage(form.category, form.image)}
                alt="Surplus resource preview"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => {
                  e.currentTarget.src = getCategoryImage(form.category);
                }}
              />
            </div>
            <div style={{ padding: '1.35rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span className="badge badge--neutral">{form.category}</span>
                <StatusBadge value="Pending" />
              </div>
              <h3 style={{ fontSize: '1.3rem', marginTop: '0.8rem' }}>
                {form.title.trim() || 'Untitled Surplus Batch'}
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.45rem' }}>
                {form.description.trim() || 'Your packaging and quality notes will appear here for Receivers.'}
              </p>

              <div
                style={{
                  marginTop: '1.1rem',
                  paddingTop: '0.9rem',
                  borderTop: '1px solid var(--border-hairline)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  fontSize: '0.82rem',
                }}
              >
                <span className="mono" style={{ fontWeight: 600 }}>
                  {form.quantity || 0} {form.unit}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-secondary)' }}>
                  <MapPin size={14} />
                  <span>{form.area || 'Area'}, {form.city || 'City'}</span>
                </span>
                {form.expiryDate && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--accent-amber)' }}>
                    <Calendar size={14} />
                    <span>{form.expiryDate}</span>
                  </span>
                )}
              </div>
            </div>
          </TiltCard>
        </div>
      </div>
    </div>
  );
}
