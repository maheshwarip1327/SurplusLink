import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, PackageCheck, Truck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function VolunteerDashboard() {
  const { user, token } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getVolunteerRequests(user.id, token)
      .then((data) => {
        if (active) setAssignments(Array.isArray(data) ? data : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, token]);

  const awaitPickup = assignments.filter((a) => a.pickupStatus === 'Pending').length;
  const inTransit = assignments.filter((a) => a.pickupStatus === 'Picked Up' && a.deliveryStatus === 'Pending').length;
  const delivered = assignments.filter((a) => a.deliveryStatus === 'Delivered').length;

  return (
    <div>
      <section className="workspace-hero-banner">
        <div>
          <span className="eyebrow eyebrow--light">COURIER DISPATCH BRIEF</span>
          <h1 className="display-md" style={{ color: '#fff', marginTop: '0.55rem' }}>
            Volunteer Console · {user.name}
          </h1>
          <p style={{ color: 'var(--text-on-ink-muted)', marginTop: '0.45rem', fontSize: '0.92rem', maxWidth: '48ch' }}>
            Follow two-step pickup and drop-off custody checkpoints for every assigned neighborhood dispatch.
          </p>
          <div style={{ marginTop: '1.1rem' }}>
            <Link to="/volunteer/assigned" className="btn btn--amber btn--sm">
              <Truck size={15} />
              <span>Open Route Manifest</span>
            </Link>
          </div>
        </div>
        <div className="workspace-hero-banner__media">
          <img src="/images/dispatch-relay.jpg" alt="Volunteer courier loading surplus boxes onto a cargo bicycle" />
        </div>
      </section>

      <div className="kpi-grid">
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              AWAITING PICKUP
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-amber)' }}>
              {awaitPickup}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Collect from Donor</div>
          </div>
          <div className="icon-medallion icon-medallion--amber">
            <Clock size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              IN TRANSIT
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-primary)' }}>
              {inTransit}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Picked up, pending drop-off</div>
          </div>
          <div className="icon-medallion icon-medallion--emerald">
            <Truck size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              DELIVERED HANDOFFS
            </div>
            <div className="kpi-tile__value">{delivered}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Completed custody loops</div>
          </div>
          <div className="icon-medallion icon-medallion--saffron">
            <PackageCheck size={20} />
          </div>
        </div>
      </div>

      <section className="surface-card" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.3rem' }}>Active Courier Stops</h2>
          <Link to="/volunteer/assigned" className="btn btn--ghost btn--sm">
            <span>Full Manifest</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading assigned routes...</p>
        ) : assignments.length === 0 ? (
          <div className="empty-state">
            <PackageCheck size={24} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
            <div style={{ fontWeight: 600 }}>No assignments dispatched yet</div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Admin stewards assign verified active volunteers once a Donor accepts a request.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.8rem' }}>
            {assignments.map((req) => (
              <Link
                key={req._id}
                to={`/volunteer/request/${req._id}`}
                style={{
                  padding: '0.95rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-hairline)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <img
                    src={getCategoryImage(req.resourceId?.category, req.resourceId?.image)}
                    alt={req.resourceId?.title || 'Parcel'}
                    className="thumb-sm"
                  />
                  <div>
                    <div style={{ fontWeight: 700 }}>{req.resourceId?.title || 'Assigned Parcel'}</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Pickup: {req.donorId?.name} ({req.donorId?.city}) &rarr; Drop-off: {req.receiverId?.name} (
                      {req.receiverId?.city})
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <StatusBadge value={req.pickupStatus} />
                  <StatusBadge value={req.deliveryStatus} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
