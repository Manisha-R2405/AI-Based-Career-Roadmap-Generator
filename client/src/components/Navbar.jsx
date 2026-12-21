import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated } = useAuth();

  return (
    <header className="public-nav">
      <div className="public-nav-inner">
        <Link to="/" className="flex items-center gap-3">
          <div className="brand-mark">
            <Compass size={20} />
          </div>
          <div>
            <div className="brand-title" style={{ color: 'var(--text-primary)' }}>
              Career Roadmap AI
            </div>
            <div className="brand-sub" style={{ color: 'var(--text-muted)' }}>
              Personalised Career Guidance
            </div>
          </div>
        </Link>

        <nav className="public-nav-links">
          <a href="/#features" className="public-nav-link hide-mobile">
            Features
          </a>
          <a href="/#workflow" className="public-nav-link hide-mobile">
            How It Works
          </a>
          <a href="/#careers" className="public-nav-link hide-mobile">
            Career Roles
          </a>
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn-primary btn-sm">
              Go to Dashboard <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Log In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get Started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
