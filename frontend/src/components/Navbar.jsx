import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isLanding = location.pathname === '/';

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  const links = isAuthenticated
    ? [
        { to: '/', label: 'Start', end: true },
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/plan', label: 'Training' },
        { to: '/log', label: 'Quick Log' },
        { to: '/insights', label: 'Insights' },
        { to: '/profile', label: 'Profile' },
      ]
    : [
        { to: '/', label: 'Start', end: true },
        { to: '/#cycle', label: 'Cycle', anchor: true },
        { to: '/#approach', label: 'Approach', anchor: true },
        { to: '/login', label: 'Sign In' },
      ];

  const renderLink = (item, onClick) => {
    if (item.anchor) {
      return (
        <a key={item.label} href={item.to} className="nav-link" onClick={onClick}>
          {item.label}
        </a>
      );
    }
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        onClick={onClick}
      >
        {item.label}
      </NavLink>
    );
  };

  return (
    <>
      <div className="top-accent-bar" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      <header className={`site-nav ${isLanding ? 'transparent' : ''}`}>
        <div className="container nav-inner">
          <Link to="/" onClick={() => setOpen(false)} aria-label="FitPulse AI Home">
            <BrandMark />
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            {links.map((item) => renderLink(item))}
          </nav>

          <div className="nav-actions">
            {isAuthenticated ? (
              <>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    color: '#a1a1aa',
                    textTransform: 'uppercase',
                  }}
                >
                  {user?.name?.split(' ')[0]}
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  <LogOut size={14} />
                  Exit
                </button>
              </>
            ) : (
              <Link to="/register" className="btn btn-primary btn-sm">
                Start Free
              </Link>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <div className={`mobile-drawer ${open ? 'open' : ''}`}>
        {links.map((item) => renderLink(item, () => setOpen(false)))}
        <div style={{ marginTop: 16 }}>
          {isAuthenticated ? (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={handleLogout}
            >
              <LogOut size={16} />
              Sign Out
            </button>
          ) : (
            <Link
              to="/register"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => setOpen(false)}
            >
              Start Free
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
