import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Target } from 'lucide-react';
import ProgressBar from './ProgressBar';
import RoadmapTask from './RoadmapTask';

export default function RoadmapPhase({ phase, defaultExpanded = false, onToggleTask, updatingTaskId }) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const completed = phase.completed_tasks ?? phase.tasks.filter((t) => t.is_completed).length;
  const total = phase.total_tasks ?? phase.tasks.length;
  const pct = total > 0 ? Math.round((completed / total) * 1000) / 10 : 0;
  const allDone = total > 0 && completed === total;

  return (
    <div className={`phase-card ${expanded ? 'expanded' : ''}`}>
      <button
        type="button"
        className="phase-header"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3" style={{ minWidth: 0, flex: 1 }}>
          <div className={`phase-index ${allDone ? 'done' : ''}`}>{phase.phase_order}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="flex items-center flex-wrap gap-2">
              <span className="font-bold" style={{ fontSize: '0.98rem', color: 'var(--text-primary)' }}>
                {phase.phase_title}
              </span>
              <span className="badge badge-primary">
                <Clock size={12} /> {phase.estimated_duration}
              </span>
              {allDone && <span className="badge badge-success">Completed</span>}
            </div>
            <div className="mt-2" style={{ maxWidth: 320 }}>
              <ProgressBar
                value={pct}
                size="sm"
                tone={allDone ? 'success' : 'primary'}
                rightLabel={`${completed}/${total} tasks (${pct}%)`}
              />
            </div>
          </div>
        </div>
        <div style={{ color: 'var(--text-muted)' }}>
          {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </button>

      {expanded && (
        <div className="phase-body">
          {phase.description && (
            <p className="text-sm mt-3" style={{ color: 'var(--text-secondary)' }}>
              {phase.description}
            </p>
          )}

          {phase.objectives && phase.objectives.length > 0 && (
            <div className="mt-3">
              <div className="text-xs font-bold text-muted flex items-center gap-2" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <Target size={13} /> Learning Objectives
              </div>
              <ul className="text-sm" style={{ margin: '6px 0 0', paddingLeft: 20, color: 'var(--text-secondary)' }}>
                {phase.objectives.map((obj, idx) => (
                  <li key={idx} style={{ marginBottom: 3 }}>
                    {obj}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {phase.recommended_skills && phase.recommended_skills.length > 0 && (
            <div className="mt-3">
              <div className="text-xs font-bold text-muted mb-2" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Recommended Focus Skills
              </div>
              <div className="chip-list">
                {phase.recommended_skills.map((skill, idx) => (
                  <span key={idx} className="badge badge-info">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4">
            <div className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Actionable Tasks
            </div>
            {phase.tasks.map((task) => (
              <RoadmapTask
                key={task.id}
                task={task}
                onToggle={onToggleTask}
                disabled={updatingTaskId === task.id}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
