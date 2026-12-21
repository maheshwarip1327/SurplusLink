import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Box,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Layers,
  ShieldCheck,
  Shirt,
  Sparkles,
  Truck,
  Users,
  Utensils,
} from 'lucide-react';
import { HeroNetworkCanvas } from '../../components/ui/HeroNetworkCanvas';
import { Surplus3DStage } from '../../components/ui/Surplus3DStage';
import { RouteDiorama } from '../../components/ui/RouteDiorama';
import { TiltCard } from '../../components/ui/TiltCard';
import { CATEGORY_META } from '../../constants/domain';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';

const TICKER_ITEMS = [
  { tag: 'FOOD', text: '42 Kg Whole-Grain Loaves · Gopalapuram · Available' },
  { tag: 'CUSTODY', text: 'Donor Accept -> Resource Reserved -> Competing Pending Requests Auto-Closed' },
  { tag: 'BOOKS', text: '85 Illustrated Storybooks · Adyar · Delivered via Volunteer Relay' },
  { tag: 'VERIFICATION', text: 'Admin Steward Gate Validates Donor Accounts & Listings Before Public Discovery' },
  { tag: 'CLOTHES', text: '24 Monsoon Cotton Blanket Bundles · RS Puram · Picked Up' },
  { tag: 'ESSENTIALS', text: '18 Solar Lantern & Hygiene Kits · KK Nagar · Awaiting Inspection' },
];

const ROLE_SHOWCASE = {
  Donor: {
    eyebrow: 'FOR VERIFIED DONORS',
    title: 'List surplus once. Let custody rules handle the rest.',
    summary:
      'Verified bakeries, households, bookstores, and institutions publish surplus batches with exact units, area coordinates, and optional expiry dates. Accepting a request automatically reserves inventory and closes competing pending requests.',
    bullets: [
      'Publish across 6 categories and 14 measurement units',
      'Edit available listings anytime; reserved batches lock against accidental deletion',
      'Review receiver messages and accept or reject requests in one click',
    ],
    ctaLabel: 'Register as Donor',
    ledgerTitle: 'Donor Inventory Snapshot',
    rows: [
      { name: 'Whole-Grain Bakery Loaves', meta: '42 Kg · Gopalapuram', status: 'Available' },
      { name: 'Monsoon Blanket Bundles', meta: '24 Bundles · RS Puram', status: 'Reserved' },
      { name: 'Library Storybooks', meta: '85 Books · Adyar', status: 'Completed' },
    ],
  },
  Receiver: {
    eyebrow: 'FOR NGOS & COMMUNITY RECEIVERS',
    title: 'Browse only verified, active, available community supplies.',
    summary:
      'Community kitchens, shelters, and schools search verified surplus by category, district, city, or expiry urgency, request exact quantities, track pickup/delivery milestones, and flag suspicious listings.',
    bullets: [
      'Filter verified listings by category, city, and upcoming expiry',
      'Cancel pending requests freely before donor acceptance',
      'Report unsafe or inaccurate listings directly to platform stewards',
    ],
    ctaLabel: 'Register as Receiver',
    ledgerTitle: 'Receiver Pipeline Tracker',
    rows: [
      { name: 'Bakery Loaves (20 Kg)', meta: 'Awaiting Donor Decision', status: 'Pending' },
      { name: 'Blanket Bundles (24)', meta: 'Courier Picked Up', status: 'Picked Up' },
      { name: 'Storybooks (85 Books)', meta: 'Handed Over', status: 'Delivered' },
    ],
  },
  Volunteer: {
    eyebrow: 'FOR LAST-MILE VOLUNTEERS',
    title: 'Two-step verified custody from doorstep pickup to drop-off.',
    summary:
      'Verified volunteers receive assigned dispatches from admins with complete Donor and Receiver contact coordinates, then confirm Pickup and Delivery in strict sequence to complete the loop.',
    bullets: [
      'View full pickup and drop-off addresses & phone numbers per assignment',
      'Enforced custody order: delivery unlocks only after pickup confirmation',
      'Delivery completion closes both the request and the donor resource',
    ],
    ctaLabel: 'Join as Volunteer',
    ledgerTitle: 'Courier Dispatch Manifest',
    rows: [
      { name: 'RS Puram -> Besant Nagar', meta: '24 Blanket Bundles', status: 'Picked Up' },
      { name: 'Adyar -> Shelter Trust', meta: '85 Storybooks', status: 'Delivered' },
      { name: 'Gopalapuram Standby', meta: 'Awaiting Admin Dispatch', status: 'Accepted' },
    ],
  },
  Admin: {
    eyebrow: 'FOR PLATFORM STEWARDS',
    title: 'Keep every listing, account, and courier dispatch trustworthy.',
    summary:
      'Stewards verify newly registered donors and volunteers, approve or reject submitted resource batches, triage Receiver safety reports, and assign verified active volunteers to accepted requests.',
    bullets: [
      'Approve or reject resource batches before Receivers see them',
      'Verify or toggle active status on any account by User ID',
      'Dispatch verified volunteers to accepted requests & resolve safety reports',
    ],
    ctaLabel: 'Steward Sign In',
    ledgerTitle: 'Stewardship Queue',
    rows: [
      { name: 'Solar Lantern Kits (18 Boxes)', meta: 'Resource Verification', status: 'Pending' },
      { name: 'GreenLeaf Bookhouse', meta: 'Donor Account Check', status: 'Pending' },
      { name: 'Report #4001 · Lantern Expiry', meta: 'Safety Review', status: 'Reviewed' },
    ],
  },
};

export function HomePage() {
  const [selectedRole, setSelectedRole] = useState('Donor');
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    const els = document.querySelectorAll('.reveal-up');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const activeShowcase = ROLE_SHOWCASE[selectedRole];

  return (
    <div>
      {/* 1. Interactive Canvas Constellation + 3D Layered Editorial Hero */}
      <section className="hero-canvas-band">
        <HeroNetworkCanvas />
        <div className="container hero-foreground hero-editorial">
          <div>
            <span className="eyebrow">
              <span className="live-dot" aria-hidden="true" />
              <span>CIVIC SURPLUS REDISTRIBUTION NETWORK</span>
            </span>

            <h1 className="display-xl" style={{ marginTop: '1.15rem' }}>
              Neighborhood surplus,{' '}
              <span className="text-highlight">delivered with dignity.</span>
            </h1>

            <p className="lead" style={{ marginTop: '1.25rem', maxWidth: '52ch' }}>
              SurplusLink links verified donors, NGO kitchens, community shelters, and volunteer couriers into one
              accountable redistribution loop—so fresh food, books, and essentials move cleanly before going to waste.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '1.9rem' }}>
              {isAuthenticated ? (
                <Link to={getRoleHomePath(user.role)} className="btn btn--primary btn--lg">
                  <span>Open {user.role} Workspace</span>
                  <ArrowRight size={17} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn--primary btn--lg">
                    <span>Join SurplusLink Network</span>
                    <ArrowRight size={17} />
                  </Link>
                  <Link to="/login" className="btn btn--amber btn--lg">
                    <span>Sign In</span>
                  </Link>
                </>
              )}
            </div>

            <div className="hero-editorial__meta">
              <div className="hero-stat-pill">
                <div className="icon-medallion icon-medallion--emerald">
                  <Users size={19} />
                </div>
                <div>
                  <div className="hero-stat-num">4 Roles</div>
                  <div className="hero-stat-label">Unified Dispatch</div>
                </div>
              </div>

              <div className="hero-stat-pill">
                <div className="icon-medallion icon-medallion--saffron">
                  <Layers size={19} />
                </div>
                <div>
                  <div className="hero-stat-num">6 Categories</div>
                  <div className="hero-stat-label">14 Supply Units</div>
                </div>
              </div>

              <div className="hero-stat-pill">
                <div className="icon-medallion icon-medallion--amber">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <div className="hero-stat-num">2-Step Lock</div>
                  <div className="hero-stat-label">Verified Custody</div>
                </div>
              </div>
            </div>
          </div>

          <Surplus3DStage />
        </div>
      </section>

      {/* 2. Kinetic Dispatch Strip */}
      <div className="kinetic-strip" aria-label="Live platform dispatch taxonomy">
        <div className="kinetic-strip__track">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <div key={idx} className="kinetic-strip__item">
              <Sparkles size={13} style={{ color: '#f6c478' }} aria-hidden="true" />
              <strong>[{item.tag}]</strong>
              <span>{item.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Signature Interactive Curved-Route Dispatch Diorama */}
      <section className="container diorama-section reveal-up">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1.25rem' }}>
          <div style={{ maxWidth: '60ch' }}>
            <span className="eyebrow eyebrow--amber">
              <Truck size={13} />
              <span>ANATOMY OF A SURPLUS HANDOFF</span>
            </span>
            <h2 className="display-lg" style={{ marginTop: '0.65rem' }}>
              Watch how a single batch moves through verified custody.
            </h2>
          </div>
          <Link to="/about" className="btn btn--outline">
            <span>Inspect Security Rules</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <RouteDiorama />
      </section>

      {/* 4. Interactive 4-Role Command Switcher */}
      <section className="container role-stage reveal-up" style={{ paddingTop: '1.5rem' }}>
        <div style={{ maxWidth: '62ch' }}>
          <span className="eyebrow">ONE SHARED LEDGER · FOUR WORKSPACES</span>
          <h2 className="display-lg" style={{ marginTop: '0.7rem' }}>
            Every participant gets tools tailored to their handoff.
          </h2>
        </div>

        <div className="role-stage__shell">
          <div className="role-tabs" role="tablist" aria-label="Platform roles">
            {Object.keys(ROLE_SHOWCASE).map((role) => (
              <button
                key={role}
                type="button"
                role="tab"
                aria-selected={selectedRole === role}
                className={`role-tab ${selectedRole === role ? 'is-active' : ''}`}
                onClick={() => setSelectedRole(role)}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>{role}</div>
                  <div style={{ fontSize: '0.78rem', opacity: 0.8 }}>
                    {role === 'Donor' && 'Publish & approve surplus batches'}
                    {role === 'Receiver' && 'Discover & request verified stock'}
                    {role === 'Volunteer' && 'Execute pickup & delivery handoffs'}
                    {role === 'Admin' && 'Verify accounts, stock & dispatch'}
                  </div>
                </div>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="role-panel" role="tabpanel">
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.25rem' }}>
              <div>
                <span className="eyebrow">{activeShowcase.eyebrow}</span>
                <h3 className="display-md" style={{ marginTop: '0.65rem' }}>
                  {activeShowcase.title}
                </h3>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.85rem', fontSize: '0.96rem' }}>
                  {activeShowcase.summary}
                </p>

                <ul
                  style={{
                    listStyle: 'none',
                    padding: 0,
                    margin: '1.25rem 0 0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                  }}
                >
                  {activeShowcase.bullets.map((b) => (
                    <li
                      key={b}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', fontSize: '0.9rem' }}
                    >
                      <CheckCircle2
                        size={17}
                        style={{ color: 'var(--accent-primary)', flexShrink: 0, marginTop: 3 }}
                        aria-hidden="true"
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <Link to={selectedRole === 'Admin' ? '/login' : '/register'} className="btn btn--primary">
                  <span>{activeShowcase.ctaLabel}</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="role-ledger-preview">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '0.65rem',
                  borderBottom: '1px solid var(--border-hairline)',
                }}
              >
                <span className="mono" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                  {activeShowcase.ledgerTitle}
                </span>
                <span className="badge badge--verified">{selectedRole}</span>
              </div>

              {activeShowcase.rows.map((row) => (
                <div
                  key={row.name}
                  style={{
                    padding: '0.88rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{row.name}</div>
                    <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {row.meta}
                    </div>
                  </div>
                  <span
                    className={`badge ${
                      row.status === 'Completed' || row.status === 'Delivered' || row.status === 'Available'
                        ? 'badge--verified'
                        : row.status === 'Pending'
                          ? 'badge--pending'
                          : 'badge--neutral'
                    }`}
                  >
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Asymmetric Editorial Gallery Spread (All 6 Supply Categories + Real Community Photography) */}
      <section className="container gallery-spread reveal-up">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem' }}>
          <div>
            <span className="eyebrow">
              <HeartHandshake size={13} />
              <span>COMMUNITY SUPPLY GALLERY</span>
            </span>
            <h2 className="display-lg" style={{ marginTop: '0.65rem' }}>
              Six essential categories circulating across neighborhoods.
            </h2>
          </div>
          <Link to="/impact" className="btn btn--outline">
            <span>View Impact Broadsheet</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="spread-mosaic">
          <TiltCard className="spread-card spread-card--hero">
            <img
              src="/images/impact-community.jpg"
              alt="Volunteers handing over crates of food and books outside a sunlit community center"
              className="spread-card__bg"
            />
            <div className="spread-card__scrim">
              <span className="badge badge--verified" style={{ marginBottom: '0.65rem' }}>
                <Utensils size={12} />
                <span>Food &amp; Community Kitchens</span>
              </span>
              <h3 style={{ fontSize: '1.65rem', color: '#fff' }}>
                Fresh bakery surplus, seasonal produce &amp; dry rations
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.85)', marginTop: '0.4rem', maxWidth: '48ch' }}>
                {CATEGORY_META.Food.desc} Units: {CATEGORY_META.Food.unitHint}.
              </p>
            </div>
          </TiltCard>

          <TiltCard className="spread-card spread-card--tall">
            <img
              src="/images/dispatch-relay.jpg"
              alt="Volunteer courier loading kraft boxes onto a cargo bicycle"
              className="spread-card__bg"
            />
            <div className="spread-card__scrim">
              <span className="badge badge--pending" style={{ marginBottom: '0.65rem' }}>
                <Truck size={12} />
                <span>Last-Mile Relay</span>
              </span>
              <h3 style={{ fontSize: '1.48rem', color: '#fff' }}>
                Doorstep Pickup to Shelter Delivery
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'rgba(255,255,255,0.85)', marginTop: '0.35rem' }}>
                Assigned active volunteers verify both pickup and delivery milestones.
              </p>
            </div>
          </TiltCard>

          <TiltCard className="spread-card spread-card--third">
            <img src="/images/cat-clothes.jpg" alt="Folded garments and warm blankets" className="spread-card__bg" />
            <div className="spread-card__scrim">
              <span className="badge badge--pending" style={{ marginBottom: '0.5rem' }}>
                <Shirt size={12} />
                <span>Clothes</span>
              </span>
              <h3 style={{ fontSize: '1.25rem', color: '#fff' }}>Seasonal Apparel &amp; Blankets</h3>
              <p style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.84)', marginTop: '0.25rem' }}>
                {CATEGORY_META.Clothes.unitHint}
              </p>
            </div>
          </TiltCard>

          <TiltCard className="spread-card spread-card--third">
            <img src="/images/cat-books.jpg" alt="Textbooks and notebooks" className="spread-card__bg" />
            <div className="spread-card__scrim">
              <span className="badge badge--available" style={{ marginBottom: '0.5rem' }}>
                <BookOpen size={12} />
                <span>Books &amp; Education</span>
              </span>
              <h3 style={{ fontSize: '1.25rem', color: '#fff' }}>Textbooks, Notebooks &amp; Kits</h3>
              <p style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.84)', marginTop: '0.25rem' }}>
                {CATEGORY_META.Books.unitHint} · {CATEGORY_META['Educational Supplies'].unitHint}
              </p>
            </div>
          </TiltCard>

          <TiltCard className="spread-card spread-card--third">
            <img src="/images/civic-supplies.jpg" alt="Household essentials and pantry jars" className="spread-card__bg" />
            <div className="spread-card__scrim">
              <span className="badge badge--neutral" style={{ marginBottom: '0.5rem' }}>
                <Box size={12} />
                <span>Household Essentials</span>
              </span>
              <h3 style={{ fontSize: '1.25rem', color: '#fff' }}>Shelter Kits &amp; Daily Aid</h3>
              <p style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.84)', marginTop: '0.25rem' }}>
                {CATEGORY_META['Household Essentials'].unitHint}
              </p>
            </div>
          </TiltCard>
        </div>

        {/* 6. Pre-Footer Civic Callout Band */}
        <div className="prefooter-banner">
          <div>
            <span className="eyebrow eyebrow--light">
              <Compass size={13} />
              <span>START REDISTRIBUTING TODAY</span>
            </span>
            <h2 className="display-md" style={{ color: '#fff', marginTop: '0.75rem' }}>
              Have surplus before closing hour, or coordinate a neighborhood shelter?
            </h2>
            <p style={{ color: 'rgba(251, 248, 241, 0.84)', marginTop: '0.55rem', maxWidth: '50ch' }}>
              Join as a Donor, Receiver, or Volunteer in under two minutes and collaborate directly on the live
              SurplusLink community ledger.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem', justifyContent: 'flex-end' }}>
            <Link to="/register" className="btn btn--amber btn--lg">
              <span>Create Account</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              className="btn btn--outline btn--lg"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'var(--border-on-ink)' }}
            >
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
