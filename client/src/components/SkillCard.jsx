import React from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

export default function SkillCard({ title, subtitle, skills = [], variant = 'existing', emptyText }) {
  const isExisting = variant === 'existing';

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title flex items-center gap-2">
            {isExisting ? (
              <CheckCircle2 size={18} color="var(--success)" />
            ) : (
              <AlertTriangle size={18} color="var(--warning)" />
            )}
            <span>{title}</span>
          </h3>
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
        <span className={`badge ${isExisting ? 'badge-success' : 'badge-warning'}`}>
          {skills.length}
        </span>
      </div>

      {skills.length === 0 ? (
        <p className="text-sm text-muted">{emptyText || 'No skills in this group.'}</p>
      ) : (
        <div className="chip-list">
          {skills.map((skill, idx) => {
            const name = typeof skill === 'string' ? skill : skill.skill_name;
            const cat = typeof skill === 'object' && skill.skill_category ? skill.skill_category : null;
            return (
              <span
                key={`${name}-${idx}`}
                className={`skill-chip ${isExisting ? 'existing' : cat === 'technical' ? 'missing-critical' : 'missing'}`}
              >
                {name}
                {cat && (
                  <span style={{ opacity: 0.7, fontSize: '0.72rem' }}>
                    ({cat})
                  </span>
                )}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
