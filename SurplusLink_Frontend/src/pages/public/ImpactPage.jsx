import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BarChart3, CheckCircle2, Layers, PackageCheck, ShieldCheck, Users } from 'lucide-react';
import { api } from '../../services/api';
import { CATEGORY_META } from '../../constants/domain';

export function ImpactPage() {
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg('');
      try {
        const data = await api.getPublicImpact();
        if (active) setImpact(data);
      } catch (err) {
        if (active) setErrorMsg(err.message || 'Unable to load live community metrics right now.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const summary = impact?.summary || {
    totalResources: 0,
    verifiedResources: 0,
    availableResources: 0,
    reservedResources: 0,
    completedResources: 0,
    expiredResources: 0,
    totalUnitsDonated: 0,
    totalUnitsAvailable: 0,
    totalUnitsReserved: 0,
    totalUnitsDelivered: 0,
    totalUnitsExpired: 0,
    completedDeliveries: 0,
    activeDonors: 0,
    activeReceivers: 0,
    activeVolunteers: 0,
    pendingRequests: 0,
    activeRequests: 0,
  };

  const categoryCounts = (impact?.categoryBreakdown || []).map((row) => ({
    cat: row.category,
    count: row.count,
    qty: row.qty,
    accent: CATEGORY_META[row.category]?.accent || '#136345',
  }));
  const maxQty = Math.max(1, ...categoryCounts.map((c) => c.qty));

  const statusColors = {
    Available: '#136345',
    Reserved: '#D46B27',
    Completed: '#1E885F',
    Expired: '#B84237',
  };
  const statusBreakdown = (impact?.statusBreakdown || []).map((row) => ({
    label: row.label,
    count: row.count,
    color: statusColors[row.label] || '#136345',
  }));

  const monthlyImpact = impact?.monthlyImpact || [];
  const maxMonthlyUnits = Math.max(
    1,
    ...monthlyImpact.map((m) => Math.max(m.unitsListed || 0, m.unitsDelivered || 0))
  );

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
          <span className="eyebrow">LIVE PLATFORM LEDGER · REDISTRIBUTION TELEMETRY</span>
          <h1 className="display-lg" style={{ marginTop: '0.65rem' }}>
            Community Impact &amp; Category Ledger
          </h1>
          <p className="lead" style={{ marginTop: '0.7rem' }}>
            Real-time surplus volume across all categories, clearly separating completed deliveries from available, reserved, and expired batches.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.65rem' }}>
          <span className="badge badge--verified">
            {loading ? 'Syncing Live Ledger...' : errorMsg ? 'Ledger Unavailable' : 'Live Database Metrics'}
          </span>
          <Link to="/register" className="btn btn--primary btn--sm">
            <span>Contribute to the Ledger</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>

      {errorMsg && (
        <div
          className="surface-card"
          style={{
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            borderColor: 'rgba(184, 66, 55, 0.3)',
            color: 'var(--accent-clay)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Editorial KPI Strip */}
      <section className="impact-kpi-strip" aria-label="Impact summary numbers">
        <div className="impact-kpi-cell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              TOTAL UNITS DONATED
            </span>
            <Layers size={16} style={{ color: 'var(--accent-saffron)' }} />
          </div>
          <div className="display-md" style={{ marginTop: '0.4rem' }}>
            {loading ? '—' : summary.totalUnitsDonated}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Across {summary.totalResources} listings ({summary.verifiedResources} verified)
          </div>
        </div>

        <div className="impact-kpi-cell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              DELIVERED UNITS
            </span>
            <PackageCheck size={16} style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div className="display-md" style={{ marginTop: '0.4rem', color: 'var(--accent-primary)' }}>
            {loading ? '—' : summary.totalUnitsDelivered}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {summary.completedDeliveries} completed handoffs
          </div>
        </div>

        <div className="impact-kpi-cell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              AVAILABLE / RESERVED
            </span>
            <CheckCircle2 size={16} style={{ color: 'var(--accent-primary-bright)' }} />
          </div>
          <div className="display-md" style={{ marginTop: '0.4rem' }}>
            {loading ? '—' : `${summary.totalUnitsAvailable} / ${summary.totalUnitsReserved}`}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {summary.activeRequests} active requests ({summary.pendingRequests} pending)
          </div>
        </div>

        <div className="impact-kpi-cell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              COMMUNITY PARTICIPANTS
            </span>
            <Users size={16} style={{ color: 'var(--accent-amber)' }} />
          </div>
          <div className="display-md" style={{ marginTop: '0.4rem', color: 'var(--accent-amber)' }}>
            {loading ? '—' : summary.activeDonors + summary.activeReceivers + summary.activeVolunteers}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {summary.activeDonors} donors · {summary.activeReceivers} receivers · {summary.activeVolunteers} volunteers
          </div>
        </div>
      </section>

      {/* Visualization Grid */}
      <section className="impact-chart-grid">
        <div className="surface-card" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.4rem' }}>
            <div>
              <h2 style={{ fontSize: '1.35rem' }}>Volume by Supply Category</h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Total listed units distributed across SurplusLink’s 6 supply categories
              </p>
            </div>
            <div className="icon-medallion icon-medallion--emerald">
              <BarChart3 size={20} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.05rem' }}>
            {categoryCounts.map((row) => {
              const pct = Math.max(row.qty > 0 ? 6 : 0, Math.round((row.qty / maxQty) * 100));
              return (
                <div key={row.cat}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.86rem',
                      marginBottom: '0.35rem',
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{row.cat}</span>
                    <span className="mono" style={{ color: 'var(--text-muted)' }}>
                      {row.qty} units · {row.count} listings
                    </span>
                  </div>
                  <div
                    style={{
                      height: 10,
                      borderRadius: '999px',
                      background: 'var(--bg-muted)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: row.accent,
                        transition: 'width 450ms ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="surface-card" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.15rem' }}>
            <div>
              <h2 style={{ fontSize: '1.35rem' }}>Custody Lifecycle Split</h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                {summary.expiredResources} expired ({summary.totalUnitsExpired} units) tracked separately from deliveries
              </p>
            </div>
            <div className="icon-medallion icon-medallion--amber">
              <ShieldCheck size={20} />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.75rem 0' }}>
            <svg width="144" height="144" viewBox="0 0 144 144" aria-label="Resource status distribution">
              <circle cx="72" cy="72" r={radius} fill="none" stroke="var(--bg-muted)" strokeWidth="16" />
              {statusBreakdown.map((seg) => {
                const segLength = (seg.count / totalStatus) * circumference;
                const dashOffset = -offsetAccum;
                offsetAccum += segLength;
                return (
                  <circle
                    key={seg.label}
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="16"
                    strokeDasharray={`${segLength} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    transform="rotate(-90 72 72)"
                  />
                );
              })}
              <text x="72" y="68" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--text-primary)">
                {summary.totalResources}
              </text>
              <text x="72" y="86" textAnchor="middle" fontSize="11" fill="var(--text-muted)">
                listings
              </text>
            </svg>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.65rem', marginTop: '0.5rem' }}>
            {statusBreakdown.map((seg) => (
              <div
                key={seg.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.55rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-canvas)',
                  fontSize: '0.83rem',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: seg.color }} />
                  {seg.label}
                </span>
                <span className="mono" style={{ fontWeight: 600 }}>
                  {seg.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Monthly Impact Trend */}
      {monthlyImpact.length > 0 && (
        <section className="surface-card" style={{ padding: '1.75rem', marginTop: '1.5rem', marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1.2rem' }}>
            <div>
              <h2 style={{ fontSize: '1.35rem' }}>Monthly Activity (Last 12 Months)</h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Comparing units listed by donors vs. units confirmed delivered by volunteers
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--accent-saffron)' }} />
                Listed
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--accent-primary)' }} />
                Delivered
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${monthlyImpact.length}, minmax(34px, 1fr))`,
              gap: '0.5rem',
              alignItems: 'end',
              height: 150,
              overflowX: 'auto',
              paddingBottom: '0.35rem',
            }}
          >
            {monthlyImpact.map((m) => {
              const listedH = Math.max(m.unitsListed > 0 ? 8 : 2, Math.round((m.unitsListed / maxMonthlyUnits) * 110));
              const deliveredH = Math.max(m.unitsDelivered > 0 ? 8 : 2, Math.round((m.unitsDelivered / maxMonthlyUnits) * 110));
              return (
                <div key={m.month} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', alignItems: 'end', gap: 3, height: 115 }}>
                    <div
                      title={`${m.label}: ${m.unitsListed} listed`}
                      style={{ width: 10, height: listedH, borderRadius: '3px 3px 0 0', background: 'var(--accent-saffron)' }}
                    />
                    <div
                      title={`${m.label}: ${m.unitsDelivered} delivered`}
                      style={{ width: 10, height: deliveredH, borderRadius: '3px 3px 0 0', background: 'var(--accent-primary)' }}
                    />
                  </div>
                  <span className="mono" style={{ fontSize: '0.67rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {m.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
