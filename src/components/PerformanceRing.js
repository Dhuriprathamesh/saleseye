import React from 'react';
import './PerformanceRing.css';

export default function PerformanceRing({ rate, label = 'Conversion Rate' }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (rate / 100) * circumference;

  const color = rate >= 70 ? '#10b981' : rate >= 40 ? '#f59e0b' : '#f43f5e';
  const label2 = rate >= 70 ? 'Excellent 🔥' : rate >= 40 ? 'Good 👍' : 'Needs Work';

  return (
    <div className="perf-ring-wrap card">
      <h3 style={{ fontSize: 15, marginBottom: 16 }}>Performance Score</h3>
      <div className="ring-container">
        <svg width="140" height="140" viewBox="0 0 140 140">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--border)" strokeWidth="10" />
          <circle
            cx="70" cy="70" r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 70 70)"
            style={{ transition: 'stroke-dashoffset 1s ease', filter: `drop-shadow(0 0 8px ${color})` }}
          />
        </svg>
        <div className="ring-center">
          <span className="ring-value" style={{ color }}>{rate}%</span>
          <span className="ring-sub">Rate</span>
        </div>
      </div>
      <div className="perf-status" style={{ color }}>{label2}</div>
      <div className="perf-label">{label}</div>
    </div>
  );
}