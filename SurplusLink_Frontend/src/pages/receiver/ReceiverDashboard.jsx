import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, MapPin, PackageCheck, Send } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { CustodyStepper } from '../../components/ui/CustodyStepper';
import { TiltCard } from '../../components/ui/TiltCard';

export function ReceiverDashboard() {
  const { user, token } = useAuth();
  const [resources, setResources] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [resList, reqList] = await Promise.all([
          api.getResources(token),
          api.getReceiverRequests(user.id, token),
        ]);
        if (active) {
          setResources(Array.isArray(resList) ? resList : []);
          setRequests(Array.isArray(reqList) ? reqList : []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user.id, token]);

  const activeReqs = requests.filter((r) =>
    ['Pending', 'Accepted', 'Volunteer Assigned', 'Picked Up'].includes(r.status)
  );
  const completedReqs = requests.filter(
    (r) => ['Delivered', 'Completed'].includes(r.status) || r.deliveryStatus === 'Delivered'
  );
  const spotlightReq = activeReqs[0];

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow eyebrow--amber">RECEIVER SUPPLY BRIEFING</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Welcome, {user.name}
          </h1>
        </div>
        <Link to="/receiver/explore" className="btn btn--primary">
          <Compass size={16} />
          <span>Explore Verified Surplus</span>
        </Link>
      </div>

      {/* Featured Active Custody Spotlight (Unique to Receiver) */}
      {spotlightReq && (
        <section
          className="surface-card surface-card--elevated"
          style={{
            padding: '1.5rem',
            marginBottom: '1.65rem',
            borderColor: 'rgba(19, 99, 69, 0.28)',
            background: 'linear-gradient(135deg, #ffffff 0%, #eef7f2 100%)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
              <img
                src={getCategoryImage(spotlightReq.resourceId?.category, spotlightReq.resourceId?.image)}
                alt={spotlightReq.resourceId?.title || 'Active delivery'}
                className="thumb-sm"
              />
              <div>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                  LIVE IN-PROGRESS ALLOCATION
                </span>
                <h2 style={{ fontSize: '1.3rem', marginTop: '0.15rem' }}>
                  {spotlightReq.resourceId?.title || 'Surplus Batch'}
                </h2>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <StatusBadge value={spotlightReq.status} />
              <Link to="/receiver/my-requests" className="btn btn--outline btn--sm">
                <span>All Requests</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
          <CustodyStepper request={spotlightReq} />
        </section>
      )}

      <div className="kpi-grid">
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              AVAILABLE VERIFIED BATCHES
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-primary)' }}>
              {resources.length}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Ready to request</div>
          </div>
          <div className="icon-medallion icon-medallion--emerald">
            <Compass size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              ACTIVE REQUESTS
            </div>
            <div className="kpi-tile__value" style={{ color: 'var(--accent-amber)' }}>
              {activeReqs.length}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Pending or in-transit</div>
          </div>
          <div className="icon-medallion icon-medallion--amber">
            <Send size={20} />
          </div>
        </div>
        <div className="kpi-tile">
          <div>
            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              COLLECTED SUPPLIES
            </div>
            <div className="kpi-tile__value">{completedReqs.length}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Delivered to your door</div>
          </div>
          <div className="icon-medallion icon-medallion--saffron">
            <PackageCheck size={20} />
          </div>
        </div>
      </div>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.35rem' }}>Recommended Verified Supplies</h2>
          <Link to="/receiver/explore" className="btn btn--ghost btn--sm">
            <span>Browse Full Marketplace</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading supplies...</p>
        ) : resources.length === 0 ? (
          <div className="empty-state">
            <PackageCheck size={24} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
            <div style={{ fontWeight: 600 }}>No verified supplies available right now</div>
          </div>
        ) : (
          <div className="resource-grid">
            {resources.slice(0, 3).map((item) => (
              <TiltCard key={item._id} className="surface-card surface-card--interactive" style={{ overflow: 'hidden' }}>
                <div className="media-zoom" style={{ height: 165, background: 'var(--bg-muted)' }}>
                  <img
                    src={getCategoryImage(item.category, item.image)}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div style={{ padding: '1.2rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge--neutral">{item.category}</span>
                    <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                      {item.quantity} {item.unit}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.15rem', marginTop: '0.65rem' }}>{item.title}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
                    <MapPin size={13} />
                    <span>{item.area}, {item.city}</span>
                  </div>
                  <Link to={`/receiver/resource/${item._id}`} className="btn btn--primary btn--sm" style={{ width: '100%', marginTop: '0.9rem' }}>
                    <span>Inspect &amp; Request</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </TiltCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
