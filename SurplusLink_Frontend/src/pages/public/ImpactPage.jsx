import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BarChart3, CheckCircle2, Layers, PackageCheck, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DEMO_RESOURCES } from '../../services/demoStoreData';
import { CATEGORY_META, RESOURCE_CATEGORIES } from '../../constants/domain';

export function ImpactPage() {
  const { isAuthenticated, token } = useAuth();
  const [resources, setResources] = useState(DEMO_RESOURCES);
  const [dataOrigin, setDataOrigin] = useState('Community Highlights');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isAuthenticated) {
        setResources(DEMO_RESOURCES);
        setDataOrigin('Community Snapshot (Sign in to view your live ledger)');
        return;
      }
      try {
        const list = await api.getResources(token);
        if (active && Array.isArray(list)) {
          setResources(list);
          setDataOrigin('Live Community Ledger');
        }
      } catch {
        if (active) {
          setResources([]);
          setDataOrigin('Live Community Ledger');
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [isAuthenticated, token]);

  const totalUnits = resources.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);
  const verifiedCount = resources.filter((r) => r.verificationStatus === 'Verified').length;
  const availableCount = resources.filter((r) => r.status === 'Available').length;
  const completedCount = resources.filter((r) => r.status === 'Completed').length;

  const categoryCounts = RESOURCE_CATEGORIES.map((cat) => {
    const items = resources.filter((r) => r.category === cat);
    const qty = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
    return { cat, count: items.length, qty, accent: CATEGORY_META[cat]?.accent || '#136345' };
  });
  const maxQty = Math.max(1, ...categoryCounts.map((c) => c.qty));

  const statusBreakdown = [
    { label: 'Available', count: availableCount, color: '#136345' },
    { label: 'Reserved', count: resources.filter((r) => r.status === 'Reserved').length, color: '#D46B27' },
    { label: 'Completed', count: completedCount, color: '#1E885F' },
    { label: 'Expired', count: resources.filter((r) => r.status === 'Expired').length, color: '#B84237' },
  ];

  // SVG Donut ring geometry
  const totalStatus = Math.max(1, statusBreakdown.reduce((s, i) => s + i.count, 0));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offsetAccum = 0;

  return (
    <div className="container">
      {/* Broadsheet Masthead */}
      <section className="impact-masthead">
        <div>
          <span className="eyebrow">DATA BROADSHEET · REDISTRIBUTION TELEMETRY</span>
          <h1 className="display-lg" style={{ marginTop: '0.65rem' }}>
            Community Impact &amp; Category Ledger
          </h1>
          <p className="lead" style={{ marginTop: '0.7rem' }}>
            Tracking surplus volume across all 6 platform categories, verification throughput, and custody states.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.65rem' }}>
          <span className="badge badge--verified">{dataOrigin}</span>
          <Link to="/register" className="btn btn--primary btn--sm">
            <span>Contribute to the Ledger</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>

      {/* Editorial KPI Strip with Icon Medallions */}
      <section className="impact-kpi-strip" aria-label="Impact summary numbers">
        <div className="impact-kpi-cell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              TOTAL UNITS
            </span>
            <Layers size={16} style={{ color: 'var(--accent-saffron)' }} />
          </div>
          <div className="display-md" style={{ marginTop: '0.4rem' }}>
            {totalUnits}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Across {resources.length} batches</div>
        </div>

        <div className="impact-kpi-cell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              VERIFIED BATCHES
            </span>
            <ShieldCheck size={16} style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div className="display-md" style={{ marginTop: '0.4rem', color: 'var(--accent-primary)' }}>
            {verifiedCount}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Passed steward check</div>
        </div>

        <div className="impact-kpi-cell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              ACTIVE AVAILABLE
            </span>
            <CheckCircle2 size={16} style={{ color: 'var(--accent-primary-bright)' }} />
          </div>
          <div className="display-md" style={{ marginTop: '0.4rem' }}>
            {availableCount}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Open for requests</div>
        </div>

        <div className="impact-kpi-cell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              DELIVERED HANDOFFS
            </span>
            <PackageCheck size={16} style={{ color: 'var(--accent-amber)' }} />
          </div>
          <div className="display-md" style={{ marginTop: '0.4rem', color: 'var(--accent-amber)' }}>
            {completedCount}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Confirmed by couriers</div>
        </div>
      </section>

      {/* Visualization Grid */}
      <section className="impact-chart-grid">
        <div className="surface-card" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.4rem' }}>
            <div>
              <h2 style={{ fontSize: '1.35rem' }}>Volume by Supply Category</h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Total reported units distributed across SurplusLink’s 6 supply categories
              </p>
            </div>
            <div className="icon-medallion icon-medallion--emerald">
              <BarChart3 size={20} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.05rem' }}>
            {categoryCounts.map((row) => {
              const pct = Math.round((row.qty / maxQty) * 100);
              return (
                <div key={row.cat}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '0.35rem' }}>
                    <span style={{ fontWeight: 600 }}>{row.cat}</span>
                    <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {row.qty} units ({row.count} batches)
                    </span>
                  </div>
                  <div
                    style={{
                      height: 12,
                      borderRadius: 'var(--radius-pill)',
                      background: 'var(--bg-muted)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(pct, row.qty > 0 ? 6 : 0)}%`,
                        height: '100%',
                        background: row.accent,
                        borderRadius: 'var(--radius-pill)',
                        transition: 'width 500ms var(--ease-out-expo)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SVG Ring Chart + Status Breakdown */}
        <div className="surface-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.35rem' }}>Batch Lifecycle Distribution</h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Resource state breakdown across custody checkpoints
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', padding: '0.5rem 0' }}>
            <svg width="150" height="150" viewBox="0 0 150 150" aria-label="Resource lifecycle ring chart">
              <circle cx="75" cy="75" r={radius} fill="none" stroke="var(--bg-muted)" strokeWidth="18" />
              {statusBreakdown.map((seg) => {
                const segLen = (seg.count / totalStatus) * circumference;
                const dashOffset = -offsetAccum;
                offsetAccum += segLen;
                if (seg.count === 0) return null;
                return (
                  <circle
                    key={seg.label}
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="18"
                    strokeDasharray={`${segLen} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    transform="rotate(-90 75 75)"
                  />
                );
              })}
              <text x="75" y="71" textAnchor="middle" fontFamily="var(--font-display)" fontSize="22" fontWeight="700" fill="var(--text-primary)">
                {resources.length}
              </text>
              <text x="75" y="89" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="10" fill="var(--text-muted)">
                BATCHES
              </text>
            </svg>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {statusBreakdown.map((item) => (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: item.color }} />
                  <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.label}</span>
                </div>
                <span className="mono" style={{ fontWeight: 600 }}>
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Field Dispatch Photo Story Band */}
      <section className="community-spotlight" style={{ marginTop: '2.4rem' }}>
        <div className="community-spotlight__media media-zoom">
          <img src="/images/impact-community.jpg" alt="Volunteers delivering fresh food and books" />
        </div>
        <div className="community-spotlight__body">
          <span className="eyebrow eyebrow--amber">GROUND VERIFICATION</span>
          <h2 className="display-md">Measured by verified deliveries, not promises.</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
            Every completed bar on this broadsheet corresponds to a batch where a verified Donor, an accepting Receiver,
            and an assigned Volunteer courier each signed off on physical custody.
          </p>
          <div>
            <Link to="/register" className="btn btn--primary btn--sm">
              <span>Join the Redistribution Loop</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
