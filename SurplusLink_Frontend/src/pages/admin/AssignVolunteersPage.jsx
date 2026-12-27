import React, { useCallback, useEffect, useState } from 'react';
import { Search, Truck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function AssignVolunteersPage() {
  const { token } = useAuth();
  const { pushToast } = useToast();

  const [requests, setRequests] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [requestIdInput, setRequestIdInput] = useState('');
  const [volunteerIdInput, setVolunteerIdInput] = useState('');
  const [donorLookupId, setDonorLookupId] = useState('');
  const [busy, setBusy] = useState(false);

  const loadInitial = useCallback(async () => {
    try {
      const [resources, volRes] = await Promise.all([
        api.getResources(token),
        api.getUsers(token, { role: 'Volunteer', isActive: 'true', isVerified: 'true', limit: 50 }),
      ]);
      setVolunteers(Array.isArray(volRes?.data) ? volRes.data : []);

      const donorIds = Array.from(
        new Set(
          (Array.isArray(resources) ? resources : [])
            .filter((r) => (r.status === 'Reserved' || r.reservedQuantity > 0) && r.donorId?._id)
            .map((r) => r.donorId._id)
        )
      );
      if (donorIds.length > 0) {
        const reqBatches = await Promise.all(donorIds.map((id) => api.getDonorRequests(id, token)));
        setRequests(reqBatches.flat());
      }
    } catch {
      // ignore if none
    }
  }, [token]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const handleLookupByDonor = async (e) => {
    e.preventDefault();
    if (!donorLookupId.trim()) return;
    try {
      const data = await api.getDonorRequests(donorLookupId.trim(), token);
      setRequests(Array.isArray(data) ? data : []);
      pushToast(`Loaded ${Array.isArray(data) ? data.length : 0} requests for donor.`, 'info');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleAssign = async (reqId, volId) => {
    if (!reqId.trim() || !volId.trim()) {
      return pushToast('Both Request ID and Verified Volunteer ID are required.', 'error');
    }
    setBusy(true);
    try {
      await api.assignVolunteer(reqId.trim(), volId.trim(), token);
      pushToast('Verified volunteer assigned to request!', 'success');
      loadInitial();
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
          <span className="eyebrow">VOLUNTEER DISPATCH BOARD</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Assign Volunteers to Accepted Requests
          </h1>
        </div>
      </div>

      <div className="split-pane" style={{ marginBottom: '1.5rem' }}>
        <div className="surface-card surface-card--elevated" style={{ padding: '1.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.75rem' }}>
            <div className="icon-medallion icon-medallion--emerald">
              <Truck size={18} />
            </div>
            <h2 style={{ fontSize: '1.18rem' }}>Assign Courier</h2>
          </div>

          <div className="form-grid">
            <div className="field">
              <label className="field__label">Accepted Request ID</label>
              <input
                className="field__input mono"
                value={requestIdInput}
                onChange={(e) => setRequestIdInput(e.target.value)}
                placeholder="Click Select on a row below"
              />
            </div>

            <div className="field">
              <label className="field__label">Verified Volunteer</label>
              {volunteers.length > 0 ? (
                <select
                  className="field__select"
                  value={volunteerIdInput}
                  onChange={(e) => setVolunteerIdInput(e.target.value)}
                >
                  <option value="">Select verified active volunteer...</option>
                  {volunteers.map((v) => (
                    <option key={v._id} value={v._id} disabled={v.isAvailable === false}>
                      {v.name} ({v.city}) — {v.isAvailable === false ? 'Offline' : 'Online'} ({v.activeAssignmentsCount || 0}/
                      {v.maxActiveDeliveries || 3})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className="field__input mono"
                  value={volunteerIdInput}
                  onChange={(e) => setVolunteerIdInput(e.target.value)}
                  placeholder="Paste verified active Volunteer ID"
                />
              )}
            </div>

            <button
              type="button"
              className="btn btn--primary"
              disabled={busy}
              onClick={() => handleAssign(requestIdInput, volunteerIdInput)}
            >
              <span>{busy ? 'Assigning...' : 'Dispatch Volunteer'}</span>
            </button>
          </div>
        </div>

        <form className="surface-card" style={{ padding: '1.4rem' }} onSubmit={handleLookupByDonor}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.75rem' }}>
            <div className="icon-medallion icon-medallion--amber">
              <Search size={18} />
            </div>
            <h2 style={{ fontSize: '1.18rem' }}>Inspect Requests by Donor ID</h2>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.9rem' }}>
            Reserved resources automatically load their Donor requests below, or search any Donor ID directly.
          </p>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <input
              className="field__input mono"
              value={donorLookupId}
              onChange={(e) => setDonorLookupId(e.target.value)}
              placeholder="Paste Donor ID"
            />
            <button type="submit" className="btn btn--outline btn--sm">
              Fetch
            </button>
          </div>
        </form>
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Resource &amp; Qty</th>
              <th>Receiver</th>
              <th>Status</th>
              <th>Assigned Volunteer</th>
              <th>Select</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                  No accepted or assigned requests discovered yet.
                </td>
              </tr>
            ) : (
              requests.map((r) => (
                <tr key={r._id}>
                  <td className="mono" style={{ fontSize: '0.76rem' }}>
                    {r._id}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.resourceId?.title || 'Resource'}</div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {r.requestedQuantity} {r.resourceId?.unit || 'units'}
                    </div>
                  </td>
                  <td>{r.receiverId?.name || 'Receiver'}</td>
                  <td>
                    <StatusBadge value={r.status} />
                  </td>
                  <td>{r.volunteerId?.name || (r.volunteerId ? String(r.volunteerId) : 'Unassigned')}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      disabled={!['Accepted', 'Volunteer Assigned'].includes(r.status)}
                      onClick={() => setRequestIdInput(r._id)}
                    >
                      Select
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
