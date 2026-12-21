import React, { useState } from 'react';
import { ChevronDown, Clock, Mail, MapPin, Phone, Send, Sparkles } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const FAQS = [
  {
    q: 'Why can’t my new Donor account post resources immediately?',
    a: 'Every newly registered Donor starts with isVerified = false. An Admin steward verifies your account first so Receivers can trust every listed batch.',
  },
  {
    q: 'How do Admin accounts get created?',
    a: 'For security, public registration only supports Donor, Receiver, and Volunteer roles. Admin stewards are provisioned directly in the database.',
  },
  {
    q: 'Why can’t I delete a Reserved resource?',
    a: 'Once a Donor accepts a Receiver request, the resource is locked to Reserved so a Volunteer courier can complete pickup and delivery without broken commitments.',
  },
  {
    q: 'What if I see a temporary sign-in cooldown message?',
    a: 'To protect community accounts, SurplusLink limits sign-in and registration attempts to 5 tries every 5 minutes.',
  },
];

const QUICK_TOPICS = ['Donor Account Verification', 'NGO Receiver Onboarding', 'Volunteer Route Issue', 'Safety Escalation'];

export function ContactPage() {
  const { pushToast } = useToast();
  const [openFaq, setOpenFaq] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', role: 'Donor', topic: QUICK_TOPICS[0], message: '' });

  const submitInquiry = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      pushToast('Please fill in your name, email, and message.', 'error');
      return;
    }
    pushToast('Support inquiry noted! Local stewards respond within one dispatch cycle.', 'success');
    setForm({ name: '', email: '', role: 'Donor', topic: QUICK_TOPICS[0], message: '' });
  };

  return (
    <div className="container">
      {/* Warm Terracotta & Sand Editorial Header Split (Unique to Contact) */}
      <section className="contact-hero-split">
        <div className="contact-hero-banner">
          <div>
            <span className="eyebrow eyebrow--amber">
              <Sparkles size={13} />
              <span>REGIONAL STEWARD SUPPORT DESK</span>
            </span>
            <h1 className="display-lg" style={{ marginTop: '0.8rem' }}>
              Direct coordination with SurplusLink stewards.
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.75rem', maxWidth: '50ch' }}>
              Need help verifying a Donor pantry, onboarding an NGO shelter, or escalating an urgent perishable pickup?
              Select a topic below or message our coordination desk.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {QUICK_TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                className={`category-pill ${form.topic === t ? 'is-active' : ''}`}
                onClick={() => setForm((p) => ({ ...p, topic: t }))}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="contact-photo-card media-zoom">
          <img src="/images/dispatch-relay.jpg" alt="Volunteer cargo courier outside a neighborhood bakery" />
        </div>
      </section>

      <div className="split-pane" style={{ gap: '2.2rem', marginTop: '1rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="surface-card" style={{ padding: '1.5rem', display: 'grid', gap: '1.1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div className="icon-medallion icon-medallion--emerald">
                <MapPin size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>Regional Stewardship Hub</div>
                <div style={{ fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
                  Civic Redistribution Desk · Chennai &amp; Partner Districts
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div className="icon-medallion icon-medallion--saffron">
                <Mail size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>Verification &amp; Trust Desk</div>
                <div className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  stewards@surpluslink.org
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div className="icon-medallion icon-medallion--amber">
                <Clock size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>Dispatch Coordination Hours</div>
                <div className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Mon–Sat · 08:00 – 20:00 IST
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div className="icon-medallion icon-medallion--emerald">
                <Phone size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>Helpline Priority</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Urgent perishable food pickups &amp; safety escalations
                </div>
              </div>
            </div>
          </div>

          <div>
            <h2 style={{ fontSize: '1.4rem', marginBottom: '0.85rem' }}>Operational FAQ</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {FAQS.map((item, i) => (
                <div key={item.q} className="surface-card" style={{ overflow: 'hidden' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                    style={{
                      width: '100%',
                      padding: '1rem 1.15rem',
                      background: 'transparent',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      textAlign: 'left',
                      fontWeight: 600,
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={17}
                      style={{
                        transform: openFaq === i ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 200ms ease',
                        flexShrink: 0,
                      }}
                    />
                  </button>
                  {openFaq === i && (
                    <div style={{ padding: '0 1.15rem 1.05rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <form className="surface-card surface-card--elevated" style={{ padding: '2rem' }} onSubmit={submitInquiry}>
          <span className="eyebrow">DIRECT DISPATCH INQUIRY</span>
          <h2 style={{ fontSize: '1.55rem', marginTop: '0.55rem' }}>Send a Coordination Note</h2>
          <p style={{ fontSize: '0.89rem', color: 'var(--text-secondary)', marginTop: '0.35rem', marginBottom: '1.35rem' }}>
            Selected topic: <strong>{form.topic}</strong>
          </p>

          <div className="form-grid">
            <div className="field">
              <label className="field__label" htmlFor="contact-name">
                Your Name
              </label>
              <input
                id="contact-name"
                className="field__input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Ananya Krishnan"
                required
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label className="field__label" htmlFor="contact-email">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  className="field__input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@organization.org"
                  required
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="contact-role">
                  Participant Type
                </label>
                <select
                  id="contact-role"
                  className="field__select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="Donor">Donor</option>
                  <option value="Receiver">Receiver / NGO</option>
                  <option value="Volunteer">Volunteer Courier</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="contact-msg">
                Message
              </label>
              <textarea
                id="contact-msg"
                className="field__textarea"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell stewards how we can assist with onboarding or dispatch..."
                required
              />
            </div>

            <button type="submit" className="btn btn--primary btn--lg">
              <Send size={15} />
              <span>Submit Inquiry</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
