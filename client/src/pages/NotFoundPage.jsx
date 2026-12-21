import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function NotFoundPage() {
  return (
    <div>
      <Navbar />
      <div className="auth-page">
        <div className="card" style={{ textAlign: 'center', maxWidth: 460, padding: '44px 32px' }}>
          <div className="empty-state-icon">
            <Compass size={28} />
          </div>
          <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--primary)', marginBottom: 6 }}>
            404
          </h1>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 8 }}>Page Not Found</h2>
          <p className="text-sm text-muted mb-4">
            The page you are looking for doesn’t exist or may have been moved.
          </p>
          <div className="flex flex-wrap gap-2" style={{ justifyContent: 'center' }}>
            <Link to="/" className="btn btn-secondary btn-sm">
              <ArrowLeft size={14} /> Home
            </Link>
            <Link to="/dashboard" className="btn btn-primary btn-sm">
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
