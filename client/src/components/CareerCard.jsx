import React from 'react';
import { ArrowRight, Check, Info } from 'lucide-react';

export default function CareerCard({ career, isSelected = false, onSelect, onViewDetails }) {
  return (
    <div
      className="card card-hover flex flex-col justify-between"
      style={{
        borderColor: isSelected ? 'var(--primary)' : undefined,
        boxShadow: isSelected ? '0 0 0 2px rgba(79,70,229,0.2)' : undefined,
      }}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="badge badge-primary">{career.domain}</span>
          {isSelected && (
            <span className="badge badge-success">
              <Check size={12} /> Target Role
            </span>
          )}
        </div>

        <h3 className="card-title" style={{ fontSize: '1.1rem', marginTop: 6 }}>
          {career.career_name}
        </h3>
        <p className="text-sm text-muted mt-2" style={{ lineHeight: 1.55 }}>
          {career.description}
        </p>

        <div className="mt-4">
          <div className="text-xs font-bold text-muted mb-2" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Required Technical Skills
          </div>
          <div className="chip-list">
            {career.technical_skills.slice(0, 6).map((skill) => (
              <span key={skill} className="badge badge-neutral">
                {skill}
              </span>
            ))}
            {career.technical_skills.length > 6 && (
              <span className="badge badge-neutral">+{career.technical_skills.length - 6} more</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-5" style={{ paddingTop: 14, borderTop: '1px solid var(--border)' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onViewDetails(career)}>
          <Info size={14} /> Details
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ flex: 1 }}
          onClick={() => onSelect(career)}
        >
          Select &amp; Plan <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
