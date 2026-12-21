import React, { useState } from 'react';
import { CheckCircle2, MapPin, PackageCheck, ShieldCheck, Truck, Users } from 'lucide-react';

const DISPATCH_ROUTES = [
  {
    id: 'food',
    title: '42 Kg Bakery Loaves & Citrus',
    donor: 'Aarav Bakery · Gopalapuram',
    receiver: 'Nila Shelter Trust · Besant Nagar',
    courier: 'Karthik Rajan · Cargo Bike',
    progress: 3, // 1..4
    statusLabel: 'Picked Up · En Route to Shelter',
    image: '/images/cat-food.jpg',
    unitTag: 'Food · 42 Kg',
  },
  {
    id: 'books',
    title: '60 Science Textbooks & Notebooks',
    donor: 'GreenLeaf Bookhouse · T. Nagar',
    receiver: 'After-School Hub · Adyar',
    courier: 'Lakshmi V. · EV Van',
    progress: 4,
    statusLabel: 'Delivered · Custody Closed',
    image: '/images/cat-books.jpg',
    unitTag: 'Educational · 60 Notebooks',
  },
  {
    id: 'clothes',
    title: '24 Monsoon Cotton Blankets',
    donor: 'Textile Guild · RS Puram',
    receiver: 'Night Shelter · Town Hall',
    courier: 'Admin Verification Complete',
    progress: 2,
    statusLabel: 'Reserved · Awaiting Pickup',
    image: '/images/cat-clothes.jpg',
    unitTag: 'Clothes · 24 Bundles',
  },
];

const CHECKPOINTS = [
  { key: 1, label: 'Donor Listed', icon: Users },
  { key: 2, label: 'Admin Verified', icon: ShieldCheck },
  { key: 3, label: 'Courier Picked Up', icon: Truck },
  { key: 4, label: 'Delivered', icon: PackageCheck },
];

export function RouteDiorama() {
  const [selectedId, setSelectedId] = useState('food');
  const route = DISPATCH_ROUTES.find((r) => r.id === selectedId) || DISPATCH_ROUTES[0];
  const pct = ((route.progress - 1) / 3) * 100;

  return (
    <div className="diorama-shell">
      <div className="diorama-selector">
        <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
          SELECT LIVE DISPATCH SCENARIO
        </div>
        {DISPATCH_ROUTES.map((item) => {
          const active = item.id === route.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`diorama-route-btn ${active ? 'is-active' : ''}`}
            >
              <img src={item.image} alt={item.title} className="diorama-route-thumb" />
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div className="mono" style={{ fontSize: '0.69rem', opacity: active ? 0.85 : 0.7 }}>
                  {item.unitTag}
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.96rem', marginTop: '0.12rem' }}>{item.title}</div>
                <div style={{ fontSize: '0.78rem', opacity: 0.82, marginTop: '0.15rem' }}>{item.statusLabel}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="diorama-stage">
        <div className="diorama-stage__top">
          <div>
            <span className="eyebrow eyebrow--light">PHYSICAL CUSTODY TELEMETRY</span>
            <h3 style={{ color: '#fff', fontSize: '1.52rem', marginTop: '0.55rem' }}>{route.title}</h3>
          </div>
          <span className="badge badge--pending" style={{ background: 'rgba(246,196,120,0.18)', color: '#f6c478', borderColor: 'rgba(246,196,120,0.35)' }}>
            {route.statusLabel}
          </span>
        </div>

        {/* Interactive Curved Route SVG */}
        <div className="diorama-svg-wrap" aria-hidden="true">
          <svg viewBox="0 0 640 150" fill="none" style={{ width: '100%', height: '140px' }}>
            <path
              d="M 48 106 Q 190 18, 320 78 T 592 46"
              stroke="rgba(251, 248, 241, 0.22)"
              strokeWidth="3"
              strokeDasharray="7 7"
            />
            <path
              d="M 48 106 Q 190 18, 320 78 T 592 46"
              stroke="#5bd49b"
              strokeWidth="3.5"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - pct}
              style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
            {/* 4 Anchor Nodes */}
            <circle cx="48" cy="106" r="10" fill="#136345" stroke="#fbf8f1" strokeWidth="2.5" />
            <circle cx="220" cy="48" r="10" fill={route.progress >= 2 ? '#e09626' : '#194232'} stroke="#fbf8f1" strokeWidth="2.5" />
            <circle cx="420" cy="86" r="10" fill={route.progress >= 3 ? '#d46b27' : '#194232'} stroke="#fbf8f1" strokeWidth="2.5" />
            <circle cx="592" cy="46" r="11" fill={route.progress >= 4 ? '#5bd49b' : '#194232'} stroke="#fbf8f1" strokeWidth="2.5" />
          </svg>
        </div>

        {/* 4 Checkpoint Pills */}
        <div className="diorama-checkpoints">
          {CHECKPOINTS.map((cp) => {
            const Icon = cp.key <= route.progress ? CheckCircle2 : cp.icon;
            const reached = cp.key <= route.progress;
            return (
              <div key={cp.key} className={`diorama-cp ${reached ? 'is-reached' : ''}`}>
                <Icon size={15} />
                <span>{cp.label}</span>
              </div>
            );
          })}
        </div>

        <div className="diorama-endpoints">
          <div>
            <div className="mono" style={{ fontSize: '0.68rem', color: '#a9e2c3' }}>
              PICKUP ORIGIN
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', marginTop: '0.2rem' }}>
              <MapPin size={14} style={{ color: '#f6c478' }} />
              <span>{route.donor}</span>
            </div>
          </div>

          <div>
            <div className="mono" style={{ fontSize: '0.68rem', color: '#a9e2c3' }}>
              ASSIGNED COURIER
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', marginTop: '0.2rem' }}>
              <Truck size={14} style={{ color: '#8ee0b4' }} />
              <span>{route.courier}</span>
            </div>
          </div>

          <div>
            <div className="mono" style={{ fontSize: '0.68rem', color: '#a9e2c3' }}>
              COMMUNITY DROP-OFF
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', marginTop: '0.2rem' }}>
              <PackageCheck size={14} style={{ color: '#f6c478' }} />
              <span>{route.receiver}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
