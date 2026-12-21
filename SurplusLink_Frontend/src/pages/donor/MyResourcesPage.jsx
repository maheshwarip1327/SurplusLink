import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, LayoutGrid, List, MapPin, PlusCircle, Search, Trash2, X } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { TiltCard } from '../../components/ui/TiltCard';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { SkeletonCards, SkeletonRows } from '../../components/ui/Skeleton';
import { RESOURCE_CATEGORIES, RESOURCE_UNITS, getCategoryImage } from '../../constants/domain';

export function MyResourcesPage() {
  const { user, token } = useAuth();
  const { pushToast } = useToast();

  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('All');
  const [searchText, setSearchText] = useState('');
  const [viewMode, setViewMode] = useState('cards');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getDonorResources(user.id, token);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, token, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (item) => {
    setEditing(item);
    setEditForm({
      title: item.title,
      description: item.description,
      category: item.category,
      quantity: item.quantity,
      unit: item.unit,
      district: item.district,
      city: item.city,
      area: item.area,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await api.updateResource(editing._id, { ...editForm, quantity: Number(editForm.quantity) }, token);
      pushToast('Resource updated successfully.', 'success');
      setEditing(null);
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

  const filtered = items.filter((i) => {
    if (filter !== 'All' && i.status !== filter) return false;
    if (searchText.trim() && !`${i.title} ${i.area} ${i.city}`.toLowerCase().includes(searchText.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">DONOR INVENTORY LEDGER</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            My Surplus Resources
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'center' }}>
          <button
            type="button"
            className={`btn btn--sm ${viewMode === 'cards' ? 'btn--primary' : 'btn--outline'}`}
            onClick={() => setViewMode('cards')}
            aria-label="Card grid view"
          >
            <LayoutGrid size={15} />
          </button>
          <button
            type="button"
            className={`btn btn--sm ${viewMode === 'table' ? 'btn--primary' : 'btn--outline'}`}
            onClick={() => setViewMode('table')}
            aria-label="Compact table view"
          >
            <List size={15} />
          </button>
          <Link to="/donor/add-resource" className="btn btn--primary btn--sm">
            <PlusCircle size={15} />
            <span>New Listing</span>
          </Link>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.85rem', marginBottom: '1.25rem' }}>
        <div className="category-pill-bar" style={{ marginBottom: 0 }}>
          {['All', 'Available', 'Reserved', 'Completed', 'Expired'].map((tab) => {
            const count = tab === 'All' ? items.length : items.filter((i) => i.status === tab).length;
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

        <div className="input-wrap" style={{ minWidth: 230 }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="field__input"
            style={{ paddingLeft: '2.1rem', paddingRight: '2.1rem', paddingBlock: '0.52rem', fontSize: '0.86rem' }}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Filter your inventory..."
          />
          {searchText && (
            <button type="button" className="input-clear-btn" onClick={() => setSearchText('')} aria-label="Clear search">
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        viewMode === 'cards' ? <SkeletonCards count={3} /> : <SkeletonRows count={4} />
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontWeight: 600 }}>No resources match this status filter</div>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="resource-grid">
          {filtered.map((item) => (
            <TiltCard
              key={item._id}
              className="surface-card surface-card--interactive"
              style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            >
              <div className="media-zoom" style={{ height: 165, background: 'var(--bg-muted)' }}>
                <img
                  src={getCategoryImage(item.category, item.image)}
                  alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ padding: '1.2rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.9rem' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <StatusBadge value={item.verificationStatus} />
                    <StatusBadge value={item.status} />
                  </div>
                  <h2 style={{ fontSize: '1.18rem', marginTop: '0.65rem' }}>{item.title}</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                    {item.description}
                  </p>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-hairline)' }}>
                    <span className="mono" style={{ fontWeight: 600 }}>
                      {item.quantity} {item.unit}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-secondary)' }}>
                      <MapPin size={13} />
                      <span>{item.area}, {item.city}</span>
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.85rem' }}>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      style={{ flex: 1 }}
                      disabled={item.status !== 'Available'}
                      onClick={() => openEdit(item)}
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      disabled={item.status === 'Reserved'}
                      onClick={() => setDeleteTarget(item)}
                      title={item.status === 'Reserved' ? 'Reserved resources cannot be deleted' : 'Delete resource'}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </TiltCard>
          ))}
        </div>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Category &amp; Qty</th>
                <th>Location</th>
                <th>Verification</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                      <img src={getCategoryImage(item.category, item.image)} alt={item.title} className="thumb-sm" />
                      <div>
                        <div style={{ fontWeight: 600 }}>{item.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: '30ch' }}>
                          {item.description}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>{item.category}</div>
                    <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {item.quantity} {item.unit}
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
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={item.status !== 'Available'}
                        onClick={() => openEdit(item)}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={item.status === 'Reserved'}
                        onClick={() => setDeleteTarget(item)}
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
        title="Delete Resource Batch?"
        message={`Are you sure you want to permanently remove "${deleteTarget?.title || ''}"? This cannot be undone.`}
        confirmLabel="Delete Listing"
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <Modal
        open={Boolean(editing)}
        title="Edit Available Resource"
        subtitle="Only Available listings can be updated once published."
        onClose={() => setEditing(null)}
      >
        <form className="form-grid" onSubmit={handleSaveEdit}>
          <div className="field">
            <label className="field__label">Title</label>
            <input
              className="field__input"
              value={editForm.title || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label className="field__label">Description</label>
            <textarea
              className="field__textarea"
              value={editForm.description || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
              required
            />
          </div>
          <div className="form-row-3">
            <div className="field">
              <label className="field__label">Category</label>
              <select
                className="field__select"
                value={editForm.category || 'Food'}
                onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
              >
                {RESOURCE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field__label">Quantity</label>
              <input
                type="number"
                min="1"
                className="field__input"
                value={editForm.quantity || 1}
                onChange={(e) => setEditForm((p) => ({ ...p, quantity: e.target.value }))}
                required
              />
            </div>
            <div className="field">
              <label className="field__label">Unit</label>
              <select
                className="field__select"
                value={editForm.unit || 'Kg'}
                onChange={(e) => setEditForm((p) => ({ ...p, unit: e.target.value }))}
              >
                {RESOURCE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn--ghost" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary">
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
