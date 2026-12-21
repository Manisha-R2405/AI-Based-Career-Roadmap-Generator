import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  LayoutDashboard,
  UserCircle,
  Briefcase,
  Target,
  Sparkles,
  CheckSquare,
  MessageSquareText,
  History,
  LogOut,
  X,
  Award,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/profile', label: 'My Profile', icon: UserCircle },
    ],
  },
  {
    label: 'Career Planning',
    items: [
      { to: '/careers', label: 'Career Selection', icon: Briefcase },
      { to: '/skill-gap', label: 'Skill-Gap Analysis', icon: Target },
      { to: '/roadmap/generate', label: 'Generate Roadmap', icon: Sparkles },
      { to: '/tasks', label: 'Task Tracker', icon: CheckSquare },
      { to: '/history', label: 'Roadmap History', icon: History },
    ],
  },
  {
    label: 'Preparation',
    items: [
      { to: '/interview', label: 'Interview Prep', icon: MessageSquareText },
      { to: '/interview/results', label: 'Interview Results', icon: Award },
    ],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <div className={`sidebar-backdrop ${isOpen ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Main Navigation">
        <div className="sidebar-brand" style={{ justifyContent: 'space-between' }}>
          <div className="flex items-center gap-3" style={{ minWidth: 0 }}>
            <div className="brand-mark">
              <Compass size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="brand-title">Career Roadmap</div>
              <div className="brand-sub">CodeBind Internship</div>
            </div>
          </div>
          {isOpen && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              style={{
                background: 'none',
                border: 'none',
                color: '#cbd5e1',
                cursor: 'pointer',
                display: 'inline-flex',
              }}
            >
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="sidebar-section-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/interview'}
                    onClick={onClose}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar">{initials}</div>
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{user?.name || 'User'}</div>
              <div className="sidebar-user-email">{user?.email || ''}</div>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm btn-block" onClick={handleLogout}>
            <LogOut size={15} /> Log Out
          </button>
        </div>
      </aside>
    </>
  );
}
