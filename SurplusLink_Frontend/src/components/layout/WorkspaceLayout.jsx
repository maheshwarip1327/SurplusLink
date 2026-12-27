import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ClipboardCheck,
  Compass,
  Flag,
  History,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Send,
  ShieldCheck,
  Truck,
  UserCheck,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { getSocket } from '../../services/socket';

const ROLE_NAVS = {
  Donor: [
    { to: '/donor/dashboard', label: 'Donor Overview', icon: LayoutDashboard },
    { to: '/donor/add-resource', label: 'Publish Surplus', icon: PlusCircle },
    { to: '/donor/my-resources', label: 'My Inventory', icon: Package },
    { to: '/donor/received-requests', label: 'Incoming Requests', icon: ClipboardCheck },
    { to: '/donor/history', label: 'Donation History', icon: History },
  ],
  Receiver: [
    { to: '/receiver/dashboard', label: 'Receiver Overview', icon: LayoutDashboard },
    { to: '/receiver/explore', label: 'Explore Surplus', icon: Compass },
    { to: '/receiver/my-requests', label: 'My Requests', icon: Send },
    { to: '/receiver/received', label: 'Collected Archive', icon: Package },
  ],
  Volunteer: [
    { to: '/volunteer/dashboard', label: 'Courier Brief', icon: LayoutDashboard },
    { to: '/volunteer/assigned', label: 'Route Manifest', icon: Truck },
  ],
  Admin: [
    { to: '/admin/dashboard', label: 'Steward Overview', icon: LayoutDashboard },
    { to: '/admin/verify-resources', label: 'Verify Resources', icon: ShieldCheck },
    { to: '/admin/manage-users', label: 'Verify & Manage Users', icon: UserCheck },
    { to: '/admin/assign-volunteers', label: 'Assign Volunteers', icon: Truck },
    { to: '/admin/manage-reports', label: 'Safety Reports', icon: Flag },
  ],
};

export function WorkspaceLayout() {
  const { user, token, logout } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    api
      .getNotifications(token, { limit: 1 })
      .then((res) => {
        if (active && typeof res?.unreadCount === 'number') {
          setUnreadCount(res.unreadCount);
        }
      })
      .catch(() => {});

    const sock = getSocket(token);
    if (!sock) return undefined;
    const onNew = (notif) => {
      setUnreadCount((c) => c + 1);
      if (notif?.title) {
        pushToast(`${notif.title}: ${notif.message || ''}`, 'info');
      }
    };
    sock.on('notification:new', onNew);
    return () => {
      active = false;
      sock.off('notification:new', onNew);
    };
  }, [token, location.pathname, pushToast]);

  const navItems = ROLE_NAVS[user?.role] || [];
  const mobileDockItems = navItems.slice(0, 3);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="workspace-shell">
      <aside className={`workspace-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.6rem' }}>
            <Link to="/" className="brand-mark" style={{ color: '#fff' }}>
              <span className="brand-mark__emblem" style={{ background: 'var(--accent-primary)' }}>
                <Leaf size={18} />
              </span>
              <span>SurplusLink</span>
            </Link>
            <button
              type="button"
              className="btn btn--ghost btn--sm workspace-mobile-toggle"
              style={{ color: '#fff', padding: '0.35rem' }}
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          <div
            style={{
              padding: '0.78rem 0.9rem',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(246, 243, 236, 0.06)',
              border: '1px solid var(--border-on-ink)',
              marginBottom: '1.25rem',
            }}
          >
            <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--accent-primary-soft)', fontWeight: 600 }}>
              {user?.role?.toUpperCase()} CONSOLE
            </div>
            <div style={{ fontWeight: 600, fontSize: '0.92rem', marginTop: '0.2rem', wordBreak: 'break-word' }}>
              {user?.name}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-on-ink-muted)', wordBreak: 'break-all' }}>
              {user?.email}
            </div>
          </div>

          <nav className="sidebar-nav" aria-label={`${user?.role} workspace navigation`}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            <div style={{ height: 1, background: 'var(--border-on-ink)', margin: '0.65rem 0' }} />

            <NavLink
              to="/notifications"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}
            >
              <Bell size={17} aria-hidden="true" />
              <span>Activity Alerts</span>
            </NavLink>
            <NavLink
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}
            >
              <UserCircle size={17} aria-hidden="true" />
              <span>My Profile</span>
            </NavLink>
          </nav>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <Link to="/impact" className="sidebar-link" style={{ fontSize: '0.84rem' }}>
            <span>Public Impact Ledger</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="sidebar-link"
            style={{ background: 'transparent', border: 'none', textAlign: 'left', color: '#f2b8b1' }}
          >
            <LogOut size={17} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn--outline btn--sm workspace-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={17} />
            </button>
            <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              SURPLUSLINK · {user?.role?.toUpperCase()} WORKSPACE
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span className="badge badge--verified">
              <span className="live-dot" />
              <span>Active</span>
            </span>
            <Link to="/notifications" className="btn btn--ghost btn--sm" aria-label="Activity alerts" style={{ position: 'relative' }}>
              <Bell size={16} />
              {unreadCount > 0 && (
                <span
                  className="badge badge--pending"
                  style={{ padding: '0.08rem 0.38rem', fontSize: '0.68rem', marginLeft: '0.15rem' }}
                >
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link to="/profile" className="btn btn--ghost btn--sm">
              <UserCircle size={16} />
              <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                {user?.name}
              </span>
            </Link>
          </div>
        </header>

        <div className="workspace-content page-enter" key={location.pathname}>
          <Outlet />
        </div>

        {/* Sticky Mobile Bottom Dock for Thumb-Friendly Role Navigation */}
        <nav className="mobile-bottom-dock" aria-label="Quick mobile navigation">
          {mobileDockItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `mobile-dock-item ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label.split(' ')[0]}</span>
              </NavLink>
            );
          })}
          <NavLink
            to="/profile"
            className={({ isActive }) => `mobile-dock-item ${isActive ? 'is-active' : ''}`}
          >
            <UserCircle size={18} />
            <span>Profile</span>
          </NavLink>
        </nav>
      </div>
    </div>
  );
}
