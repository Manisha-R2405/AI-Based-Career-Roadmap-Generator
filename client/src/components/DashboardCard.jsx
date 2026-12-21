import React from 'react';

export default function DashboardCard({ label, value, meta, icon: Icon, tone = 'primary' }) {
  return (
    <div className="card stat-card">
      <div style={{ minWidth: 0 }}>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {meta && <div className="stat-meta">{meta}</div>}
      </div>
      {Icon && (
        <div className={`stat-icon ${tone}`}>
          <Icon size={21} />
        </div>
      )}
    </div>
  );
}
