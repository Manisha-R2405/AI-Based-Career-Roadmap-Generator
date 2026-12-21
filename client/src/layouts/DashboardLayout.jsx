import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Sparkles } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const ROUTE_TITLES = [
  { prefix: '/dashboard', title: 'Dashboard' },
  { prefix: '/profile/setup', title: 'Profile Setup' },
  { prefix: '/profile', title: 'Edit Profile' },
  { prefix: '/careers', title: 'Career Selection' },
  { prefix: '/skill-gap', title: 'Skill-Gap Analysis' },
  { prefix: '/roadmap/generate', title: 'Generate Roadmap' },
  { prefix: '/roadmaps/', title: 'Roadmap Details' },
  { prefix: '/tasks', title: 'Task Management' },
  { prefix: '/interview/results', title: 'Interview Results' },
  { prefix: '/interview', title: 'Interview Preparation' },
  { prefix: '/history', title: 'Roadmap History' },
];

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  const currentMeta = ROUTE_TITLES.find((r) => pathname.startsWith(r.prefix));
  const title = currentMeta?.title || 'AI-Based Career Roadmap Generator';

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="topbar-title">{title}</div>
          </div>

          <div className="topbar-right">
            <Link to="/roadmap/generate" className="btn btn-primary btn-sm">
              <Sparkles size={15} /> New Roadmap
            </Link>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
