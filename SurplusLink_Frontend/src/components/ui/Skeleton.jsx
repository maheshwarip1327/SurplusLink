import React from 'react';

export function SkeletonCards({ count = 3 }) {
  return (
    <div className="resource-grid" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton" style={{ height: 145, borderRadius: 'var(--radius-sm)' }} />
          <div className="skeleton" style={{ height: 18, width: '68%' }} />
          <div className="skeleton" style={{ height: 14, width: '92%' }} />
          <div className="skeleton" style={{ height: 34, width: '100%', borderRadius: 'var(--radius-pill)' }} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRows({ count = 4 }) {
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }} aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card" style={{ padding: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="skeleton" style={{ width: 48, height: 48, borderRadius: 'var(--radius-sm)', flexShrink: 0 }} />
            <div style={{ flex: 1, display: 'grid', gap: '0.45rem' }}>
              <div className="skeleton" style={{ height: 16, width: '55%' }} />
              <div className="skeleton" style={{ height: 12, width: '38%' }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
