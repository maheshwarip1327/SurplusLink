import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, PackageCheck, Truck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function AssignedRequestsPage() {
  const { user, token } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getVolunteerRequests(user.id, token)
      .then((data) => {
        if (active) setList(Array.isArray(data) ? data : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, token]);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">COURIER DISPATCH WAYBILLS</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Assigned Pickups &amp; Deliveries
          </h1>
        </div>
        <span className="badge badge--verified">{list.length} Dispatches</span>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading route manifest...</p>
      ) : list.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Truck size={24} />
          </div>
          <div style={{ fontWeight: 600 }}>No assigned dispatches</div>
        </div>
      ) : (
        <div className="waybill-list">
          {list.map((req) => (
            <article key={req._id} className="waybill-ticket">
              <div className="waybill-ticket__photo">
                <img
                  src={getCategoryImage(req.resourceId?.category, req.resourceId?.image)}
                  alt={req.resourceId?.title || 'Parcel'}
                />
              </div>

              <div className="waybill-ticket__body">
                <div>
                  <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    WAYBILL #{req._id.slice(-6)} · {req.requestedQuantity} {req.resourceId?.unit || 'units'}
                  </span>
                  <h2 style={{ fontSize: '1.25rem', marginTop: '0.18rem' }}>
                    {req.resourceId?.title || 'Assigned Surplus'}
                  </h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem', fontSize: '0.85rem' }}>
                  <div>
                    <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--accent-amber)', fontWeight: 600 }}>
                      PICKUP ORIGIN
                    </div>
                    <div style={{ fontWeight: 600, marginTop: '0.15rem' }}>{req.donorId?.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-secondary)' }}>
                      <MapPin size={13} />
                      <span>{req.donorId?.city} · {req.donorId?.phone}</span>
                    </div>
                  </div>

                  <div>
                    <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                      DROP-OFF DESTINATION
                    </div>
                    <div style={{ fontWeight: 600, marginTop: '0.15rem' }}>{req.receiverId?.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-secondary)' }}>
                      <PackageCheck size={13} />
                      <span>{req.receiverId?.city} · {req.receiverId?.phone}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="waybill-ticket__stub">
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <StatusBadge value={req.pickupStatus} />
                  <StatusBadge value={req.deliveryStatus} />
                </div>
                <Link to={`/volunteer/request/${req._id}`} className="btn btn--primary btn--sm">
                  <span>Open Checkpoint</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
