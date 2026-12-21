import React from 'react';

export default function ProgressBar({ value = 0, label, rightLabel, size = 'md', tone = 'primary' }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));

  let toneClass = tone;
  if (tone === 'auto') {
    if (pct >= 75) toneClass = 'success';
    else if (pct >= 40) toneClass = 'primary';
    else toneClass = 'warning';
  }

  return (
    <div className="progress-wrapper">
      {(label || rightLabel !== undefined) && (
        <div className="progress-header">
          <span>{label || ''}</span>
          <span>{rightLabel !== undefined ? rightLabel : `${pct}%`}</span>
        </div>
      )}
      <div className={`progress-track ${size}`}>
        <div
          className={`progress-fill ${toneClass === 'primary' ? '' : toneClass}`}
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}
