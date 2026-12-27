import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, PackageCheck, Power, Truck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonRows } from '../../components/ui/Skeleton';

export function VolunteerDashboard() {
  const { user, token, refreshProfile } = useAuth();
  const { pushToast } = useToast();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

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

  const isAvailable = user?.isAvailable !== false;

  const toggleAvailability = async () => {
    setToggling(true);
    try {
      await api.updateVolunteerAvailability(!isAvailable, token);
      await refreshProfile();
      pushToast(`You are now ${!isAvailable ? 'Online & Available' : 'Offline'}.`, 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setToggling(false);
    }
  };

  const awaitPickup = assignments.filter((a) => a.pickupStatus === 'Pending' && ['Accepted', 'Volunteer Assigned'].includes(a.status)).length;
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
            Active Capacity: <strong>{user.activeAssignmentsCount || 0} / {user.maxActiveDeliveries || 3}</strong> deliveries · Status:{' '}
            <strong>{isAvailable ? 'Online' : 'Offline'}</strong>
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '1.1rem' }}>
            <Link to="/volunteer/assigned" className="btn btn--amber btn--sm">
              <Truck size={15} />
              <span>Open Route Manifest</span>
            </Link>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'var(--border-on-ink)' }}
              disabled={toggling}
              onClick={toggleAvailability}
            >
              <Power size={15} />
              <span>{toggling ? 'Updating...' : isAvailable ? 'Go Offline' : 'Go Online'}</span>
            </button>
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
          <SkeletonRows count={3} />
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
