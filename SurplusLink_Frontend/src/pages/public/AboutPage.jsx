import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, PackageCheck, ShieldCheck, Timer, Truck, Users } from 'lucide-react';
import { TiltCard } from '../../components/ui/TiltCard';

const CUSTODY_STATES = [
  {
    id: 'Available',
    step: '01 · PUBLISHED & VERIFIED',
    desc: 'Admin steward approves the resource batch. Receivers can discover and request units.',
  },
  {
    id: 'Reserved',
    step: '02 · DONOR ACCEPTED',
    desc: 'Accepting a request locks edits/deletion and auto-rejects competing pending requests.',
  },
  {
    id: 'Picked Up',
    step: '03 · COURIER IN TRANSIT',
    desc: 'Admin-assigned verified Volunteer confirms physical pickup from the Donor location.',
  },
  {
    id: 'Completed',
    step: '04 · DELIVERED & CLOSED',
    desc: 'Volunteer confirms Receiver drop-off, closing both the request and resource cleanly.',
  },
];

const PERMISSION_MATRIX = [
  { role: 'Donor', action: 'Publish Surplus Batch', gate: 'Requires Admin-verified Donor account; enters Pending review.' },
  { role: 'Donor', action: 'Accept / Reject Request', gate: 'Accepting locks resource to Reserved & rejects competing Pending requests.' },
  { role: 'Receiver', action: 'Explore & Request Stock', gate: 'Sees only Verified + Available listings; max 1 active request per batch.' },
  { role: 'Receiver', action: 'Report Suspicious Batch', gate: 'Flags listing directly to Admin steward safety queue.' },
  { role: 'Volunteer', action: 'Pickup -> Delivery Custody', gate: 'Delivery confirmation unlocks strictly after Pickup confirmation.' },
  { role: 'Admin', action: 'Verify, Dispatch & Audit', gate: 'Approves accounts/listings, assigns active Volunteers, resolves reports.' },
];

export function AboutPage() {
  const [activeState, setActiveState] = useState(0);
  const currentState = CUSTODY_STATES[activeState];

  return (
    <div className="container">
      {/* Swiss Editorial Split Masthead (Unique to About) */}
      <section className="about-masthead">
        <div>
          <span className="eyebrow">ARCHITECTURE MONOGRAPH · TRUST MODEL</span>
          <h1 className="display-xl" style={{ marginTop: '0.9rem' }}>
            Accountability built into{' '}
            <span className="text-highlight">every single handoff.</span>
          </h1>
          <p className="lead" style={{ marginTop: '1.1rem', maxWidth: '52ch' }}>
            SurplusLink replaces fragile spreadsheets and group chats with explicit custody states enforced at every
            step—preventing double-claims, unverified listings, and lost deliveries.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem', marginTop: '1.5rem' }}>
            <Link to="/register" className="btn btn--primary">
              <span>Join SurplusLink</span>
              <ArrowRight size={15} />
            </Link>
            <Link to="/impact" className="btn btn--outline">
              <span>Inspect Impact Ledger</span>
            </Link>
          </div>
        </div>

        <div className="about-photo-stack">
          <TiltCard className="about-photo-main">
            <img src="/images/hero-pantry.jpg" alt="Volunteers organizing surplus crates at a community pantry hub" />
          </TiltCard>
          <div className="about-state-card">
            <div>
              <div className="mono" style={{ fontSize: '0.7rem', color: '#f6c478' }}>
                {currentState.step}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginTop: '0.15rem' }}>
                State: {currentState.id}
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-on-ink-muted)', marginTop: '0.25rem' }}>
                {currentState.desc}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0 }}>
              {CUSTODY_STATES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveState(idx)}
                  aria-label={`Inspect ${s.id} state`}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    border: '1px solid var(--border-on-ink)',
                    background: idx === activeState ? 'var(--accent-saffron)' : 'rgba(255,255,255,0.08)',
                    color: idx === activeState ? '#0d261c' : '#fff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                  }}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="editorial-layout" style={{ paddingTop: '2.5rem' }}>
        <aside className="sticky-index" aria-label="Architecture sections">
          <div className="mono" style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
            ARCHITECTURE INDEX
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <a href="#mission" className="sticky-index__link">
              <span>01 · Why SurplusLink Exists</span>
            </a>
            <a href="#verification" className="sticky-index__link">
              <span>02 · Dual Verification Gate</span>
            </a>
            <a href="#custody" className="sticky-index__link">
              <span>03 · Reservation &amp; Custody Lock</span>
            </a>
            <a href="#matrix" className="sticky-index__link">
              <span>04 · Role Permission Matrix</span>
            </a>
            <a href="#security" className="sticky-index__link">
              <span>05 · Security &amp; Rate Limits</span>
            </a>
          </nav>
        </aside>

        <article style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          <section id="mission" className="surface-card" style={{ padding: '1.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div className="icon-medallion icon-medallion--emerald">
                <Users size={20} />
              </div>
              <div>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  CHAPTER 01
                </span>
                <h2 style={{ fontSize: '1.5rem' }}>Why SurplusLink Exists</h2>
              </div>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.9rem' }}>
              Neighborhood surplus often fails to reach shelters and local NGOs because coordination breaks down at the
              last mile: quantities are unclear, expiration windows pass unnoticed, or multiple organizations claim the
              same batch simultaneously. SurplusLink structures every handoff into four explicit roles—Donor, Receiver,
              Volunteer, and Admin.
            </p>
          </section>

          <section id="verification" className="surface-card" style={{ padding: '1.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div className="icon-medallion icon-medallion--saffron">
                <ShieldCheck size={20} />
              </div>
              <div>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  CHAPTER 02
                </span>
                <h2 style={{ fontSize: '1.5rem' }}>Dual Verification Gate</h2>
              </div>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.9rem' }}>
              Public registration accepts only <code className="mono">Donor</code>, <code className="mono">Receiver</code>,
              and <code className="mono">Volunteer</code> accounts—client-supplied verification flags are stripped on
              signup. Donors must be verified by an Admin before posting surplus, and every newly posted resource
              defaults to <code className="mono">Pending</code> until an Admin marks it <code className="mono">Verified</code>.
            </p>
          </section>

          <section id="custody" className="surface-card" style={{ padding: '1.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div className="icon-medallion icon-medallion--amber">
                <Lock size={20} />
              </div>
              <div>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  CHAPTER 03
                </span>
                <h2 style={{ fontSize: '1.5rem' }}>Reservation &amp; Custody Lock</h2>
              </div>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.9rem', marginBottom: '1.15rem' }}>
              Once a Donor accepts a Receiver’s request, the platform immediately flips the resource status from{' '}
              <code className="mono">Available</code> to <code className="mono">Reserved</code>, blocks deletion or edits,
              and auto-rejects competing <code className="mono">Pending</code> requests on that batch.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.6rem' }}>
              {[
                { label: '1. Available', icon: CheckCircle2 },
                { label: '2. Reserved', icon: Lock },
                { label: '3. Picked Up', icon: Truck },
                { label: '4. Completed', icon: PackageCheck },
              ].map((st) => {
                const Icon = st.icon;
                return (
                  <div
                    key={st.label}
                    style={{
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-hairline)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      fontWeight: 600,
                      fontSize: '0.84rem',
                    }}
                  >
                    <Icon size={15} style={{ color: 'var(--accent-primary)' }} />
                    <span>{st.label}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section id="matrix" className="surface-card" style={{ padding: '1.85rem' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>04 · Role Capability Matrix</h2>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Operation</th>
                    <th>Platform Rule</th>
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_MATRIX.map((row, idx) => (
                    <tr key={idx}>
                      <td>
                        <span className="badge badge--neutral">{row.role}</span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{row.action}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{row.gate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="security" className="surface-card" style={{ padding: '1.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div className="icon-medallion icon-medallion--emerald">
                <Timer size={20} />
              </div>
              <div>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  CHAPTER 05
                </span>
                <h2 style={{ fontSize: '1.5rem' }}>Security &amp; Account Protection</h2>
              </div>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.9rem' }}>
              Passwords are encrypted at rest, member sessions are validated against active accounts on every request,
              sign-in attempts are rate-protected against abuse, and Admin steward accounts are never exposed to public
              signup.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
