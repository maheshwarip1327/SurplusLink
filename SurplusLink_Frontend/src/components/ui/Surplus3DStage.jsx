import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, PackageCheck, ShieldCheck, Shirt, Sparkles, Truck, Users, Utensils } from 'lucide-react';

const BATCH_SLIDES = [
  {
    id: 'food',
    label: 'Food',
    icon: Utensils,
    image: '/images/cat-food.jpg',
    badge: '42 Kg · Expiring in 48h',
    title: 'Whole-Grain Loaves & Fresh Citrus',
    sub: 'Gopalapuram -> Nila Shelter Trust',
  },
  {
    id: 'books',
    label: 'Books',
    icon: BookOpen,
    image: '/images/cat-books.jpg',
    badge: '60 Notebooks · Verified',
    title: 'Science Textbooks & Study Kits',
    sub: 'T. Nagar -> Adyar Learning Center',
  },
  {
    id: 'clothes',
    label: 'Clothes',
    icon: Shirt,
    image: '/images/cat-clothes.jpg',
    badge: '24 Bundles · Picked Up',
    title: 'Monsoon Cotton Blankets & Knits',
    sub: 'RS Puram -> Town Night Shelter',
  },
];

const RELAY_NODES = [
  { id: 'donor', label: '01 Donor', sub: 'Batch Published', icon: Users },
  { id: 'admin', label: '02 Verified', sub: 'Steward Approved', icon: ShieldCheck },
  { id: 'volunteer', label: '03 Picked Up', sub: 'Courier En Route', icon: Truck },
  { id: 'receiver', label: '04 Delivered', sub: 'Shelter Received', icon: PackageCheck },
];

export function Surplus3DStage() {
  const stageRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 2, ry: -4 });
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeNode, setActiveNode] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return undefined;
    const id = setInterval(() => {
      setActiveNode((prev) => (prev + 1) % RELAY_NODES.length);
    }, 2400);
    return () => clearInterval(id);
  }, []);

  const handlePointer = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 8, ry: x * 10 });
  };

  const resetPointer = () => setTilt({ rx: 2, ry: -4 });
  const current = BATCH_SLIDES[activeSlide];

  return (
    <div className="stage-3d-wrap">
      <div
        ref={stageRef}
        className="stage-3d-card"
        onMouseMove={handlePointer}
        onMouseLeave={resetPointer}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Interactive Category Switcher Pill Bar Inside 3D Frame */}
        <div className="stage-3d-switcher" role="tablist" aria-label="Featured surplus previews">
          {BATCH_SLIDES.map((s, idx) => {
            const Icon = s.icon;
            const isSel = idx === activeSlide;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isSel}
                onClick={() => setActiveSlide(idx)}
                className={`stage-3d-pill ${isSel ? 'is-active' : ''}`}
              >
                <Icon size={13} />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        <div className="stage-3d-photo">
          <img src={current.image} alt={current.title} />
          <div className="stage-3d-caption">
            <div className="mono" style={{ fontSize: '0.7rem', color: '#f6c478', fontWeight: 600 }}>
              {current.badge}
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', color: '#fff', fontWeight: 600 }}>
              {current.title}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.84)' }}>{current.sub}</div>
          </div>

          <div className="stage-3d-cameo">
            <img
              src="/images/impact-community.jpg"
              alt="Volunteers handing over surplus food and books to a neighborhood coordinator"
            />
          </div>
        </div>

        {/* Floating Depth Layer 1 */}
        <div className="stage-3d-float stage-3d-float--top">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <span className="live-dot" aria-hidden="true" />
            <span className="mono" style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
              LIVE CIVIC RELAY
            </span>
          </div>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.36rem' }}>
            <Sparkles size={14} style={{ color: 'var(--accent-saffron)' }} />
            <span>Zero Double-Claims</span>
          </div>
        </div>

        {/* Interactive 4-Node Relay Strip */}
        <div className="stage-3d-relay" role="list" aria-label="4-stage redistribution loop">
          {RELAY_NODES.map((node, idx) => {
            const Icon = node.icon;
            const active = idx === activeNode;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveNode(idx)}
                className={`relay-node ${active ? 'relay-node--active' : ''}`}
                style={{ textAlign: 'left', cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, fontSize: '0.76rem' }}>
                  <Icon size={13} aria-hidden="true" style={{ color: active ? 'var(--accent-primary)' : undefined }} />
                  <span>{node.label}</span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  {node.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
