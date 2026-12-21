import React from 'react';

export default function LoadingSpinner({ text = 'Loading...', fullHeight = false }) {
  return (
    <div
      className="spinner-wrap"
      style={fullHeight ? { minHeight: '60vh' } : undefined}
      role="status"
      aria-live="polite"
    >
      <div className="spinner" />
      <span className="text-sm">{text}</span>
    </div>
  );
}
