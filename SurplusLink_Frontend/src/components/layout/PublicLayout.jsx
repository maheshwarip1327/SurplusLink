import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Box,
  Clock,
  Compass,
  Globe,
  HeartHandshake,
  Home,
  Leaf,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  PhoneCall,
  Share2,
  ShieldCheck,
  Shirt,
  Truck,
  UserPlus,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();

  return (
    <div>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand-mark" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark__emblem" aria-hidden="true">
              <Leaf size={19} />
            </span>
            <span>SurplusLink</span>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
              Home
            </NavLink>
            <NavLink to="/about" className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
              Architecture
            </NavLink>
            <NavLink to="/impact" className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
              Impact Ledger
            </NavLink>
            <NavLink to="/contact" className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
              Contact Desk
            </NavLink>
          </nav>

          <div className="nav-actions nav-actions--desktop">
            {isAuthenticated ? (
              <Link to={getRoleHomePath(user.role)} className="btn btn--primary btn--sm">
                <span>{user.role} Console</span>
                <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn--ghost btn--sm">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn--primary btn--sm">
                  Join Network
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <div className="mobile-drawer">
            <NavLink to="/" end className="nav-link" onClick={() => setMenuOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/about" className="nav-link" onClick={() => setMenuOpen(false)}>
              Architecture
            </NavLink>
            <NavLink to="/impact" className="nav-link" onClick={() => setMenuOpen(false)}>
              Impact Ledger
            </NavLink>
            <NavLink to="/contact" className="nav-link" onClick={() => setMenuOpen(false)}>
              Contact Desk
            </NavLink>
            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.5rem' }}>
              {isAuthenticated ? (
                <Link
                  to={getRoleHomePath(user.role)}
                  className="btn btn--primary btn--sm"
                  onClick={() => setMenuOpen(false)}
                >
                  Open {user.role} Console
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn--outline btn--sm" onClick={() => setMenuOpen(false)}>
                    Sign In
                  </Link>
                  <Link to="/register" className="btn btn--primary btn--sm" onClick={() => setMenuOpen(false)}>
                    Join Network
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="brand-mark" style={{ color: '#fff', marginBottom: '0.95rem' }}>
                <span className="brand-mark__emblem">
                  <Leaf size={19} />
                </span>
                <span>SurplusLink</span>
              </div>
              <p style={{ color: 'var(--text-on-ink-muted)', fontSize: '0.92rem', maxWidth: '35ch' }}>
                Smart community surplus redistribution connecting verified donors, NGO receivers, volunteer couriers,
                and civic stewards.
              </p>

              <div style={{ display: 'grid', gap: '0.45rem', marginTop: '1.15rem', fontSize: '0.84rem', color: 'var(--text-on-ink-muted)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MapPin size={14} style={{ color: '#f6c478' }} />
                  <span>Civic Redistribution Hub · Chennai &amp; Partner Districts</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Mail size={14} style={{ color: '#8ee0b4' }} />
                  <span className="mono">stewards@surpluslink.org</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Clock size={14} style={{ color: '#f6c478' }} />
                  <span>Mon–Sat · 08:00 – 20:00 IST</span>
                </div>
              </div>

              <div className="footer-social-row" aria-label="Community channels">
                <Link to="/impact" className="footer-social-btn" aria-label="Impact telemetry" title="Impact Ledger">
                  <Globe size={16} />
                </Link>
                <Link to="/contact" className="footer-social-btn" aria-label="Contact support" title="Contact Support">
                  <MessageCircle size={16} />
                </Link>
                <Link to="/about" className="footer-social-btn" aria-label="Trust architecture" title="Trust & Security">
                  <Share2 size={16} />
                </Link>
                <a href="mailto:stewards@surpluslink.org" className="footer-social-btn" aria-label="Email stewards" title="Email Stewards">
                  <Mail size={16} />
                </a>
              </div>
            </div>

            <div>
              <div className="footer-heading">Platform</div>
              <ul className="footer-list">
                <li>
                  <Link to="/" className="footer-link-icon">
                    <Home size={14} />
                    <span>Overview</span>
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="footer-link-icon">
                    <ShieldCheck size={14} />
                    <span>Trust &amp; Verification</span>
                  </Link>
                </li>
                <li>
                  <Link to="/impact" className="footer-link-icon">
                    <BarChart3 size={14} />
                    <span>Impact Ledger</span>
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="footer-link-icon">
                    <PhoneCall size={14} />
                    <span>Contact Desk</span>
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <div className="footer-heading">Participants</div>
              <ul className="footer-list">
                <li>
                  <Link to="/register" className="footer-link-icon">
                    <Users size={14} />
                    <span>Register as Donor</span>
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="footer-link-icon">
                    <HeartHandshake size={14} />
                    <span>Register as Receiver</span>
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="footer-link-icon">
                    <Truck size={14} />
                    <span>Join as Volunteer</span>
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="footer-link-icon">
                    <Lock size={14} />
                    <span>Member &amp; Admin Sign In</span>
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="footer-link-icon">
                    <UserPlus size={14} />
                    <span>Create New Account</span>
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <div className="footer-heading">Supply Taxonomy</div>
              <ul className="footer-list">
                <li className="footer-link-icon">
                  <Utensils size={14} style={{ color: '#8ee0b4' }} />
                  <span>Food &amp; Perishables</span>
                </li>
                <li className="footer-link-icon">
                  <Shirt size={14} style={{ color: '#f6c478' }} />
                  <span>Clothes &amp; Blankets</span>
                </li>
                <li className="footer-link-icon">
                  <BookOpen size={14} style={{ color: '#8ee0b4' }} />
                  <span>Books &amp; Study Kits</span>
                </li>
                <li className="footer-link-icon">
                  <Compass size={14} style={{ color: '#f6c478' }} />
                  <span>Educational Supplies</span>
                </li>
                <li className="footer-link-icon">
                  <Box size={14} style={{ color: '#8ee0b4' }} />
                  <span>Household Essentials</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <ShieldCheck size={15} style={{ color: '#8ee0b4' }} />
              <span>SurplusLink Community Redistribution Network</span>
            </span>
            <span className="mono">4 Roles · 6 Supply Categories · 2-Step Verified Custody</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
