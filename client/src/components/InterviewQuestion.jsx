import React from 'react';
import { Lightbulb } from 'lucide-react';

const DIFFICULTY_BADGE = {
  Easy: 'badge-success',
  Medium: 'badge-warning',
  Hard: 'badge-danger',
};

export default function InterviewQuestion({ question, index, value, onChange }) {
  const words = String(value || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="card mb-4">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
        <div className="flex items-center flex-wrap gap-2">
          <span className="badge badge-primary">Q{index + 1}</span>
          <span className="badge badge-info">{question.category}</span>
          <span className={`badge ${DIFFICULTY_BADGE[question.difficulty] || 'badge-neutral'}`}>
            {question.difficulty}
          </span>
        </div>
        <span className="text-xs text-muted">
          {question.expected_concepts_count} key concepts checked • {words} word{words !== 1 ? 's' : ''}
        </span>
      </div>

      <h3 style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 10 }}>
        {question.question}
      </h3>

      {question.sample_tip && (
        <div
          className="flex items-center gap-2 text-xs mb-3"
          style={{
            background: 'var(--primary-soft)',
            color: '#3730a3',
            padding: '8px 11px',
            borderRadius: 'var(--radius-sm)',
          }}
        >
          <Lightbulb size={14} style={{ flexShrink: 0 }} />
          <span>Tip: {question.sample_tip}</span>
        </div>
      )}

      <textarea
        className="form-control"
        rows={4}
        placeholder="Write a clear, structured answer (2–4 sentences with reasoning or an example)..."
        value={value}
        onChange={(e) => onChange(question.id, e.target.value)}
      />
    </div>
  );
}
