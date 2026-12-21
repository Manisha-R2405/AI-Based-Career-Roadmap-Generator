import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';

export default function RoadmapTask({ task, onToggle, disabled = false, phaseLabel }) {
  const completed = Boolean(task.is_completed);

  return (
    <div className={`task-row ${completed ? 'completed' : ''}`}>
      <button
        type="button"
        className="task-toggle"
        disabled={disabled}
        onClick={() => onToggle(task)}
        aria-label={completed ? `Mark "${task.task_title}" as pending` : `Mark "${task.task_title}" as completed`}
        title={completed ? 'Click to mark pending' : 'Click to mark completed'}
      >
        {completed ? <CheckCircle2 size={21} /> : <Circle size={21} />}
      </button>

      <div className="task-content">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="task-title">{task.task_title}</span>
          <div className="flex items-center gap-2">
            {phaseLabel && <span className="badge badge-neutral">{phaseLabel}</span>}
            <span className={`badge ${completed ? 'badge-success' : 'badge-neutral'}`}>
              {completed ? 'Completed' : 'Pending'}
            </span>
          </div>
        </div>
        {task.task_description && <p className="task-desc">{task.task_description}</p>}
      </div>
    </div>
  );
}
