import React from 'react';

export default function StatCard({ icon, label, value, color = 'blue', delta, deltaPositive }) {
  return (
    <div className={`stat-card ${color} fade-up`}>
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {delta && (
        <div className="stat-delta" style={{ color: deltaPositive ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
          <span>{deltaPositive ? '↑' : '↓'}</span>
          <span>{delta}</span>
        </div>
      )}
    </div>
  );
}