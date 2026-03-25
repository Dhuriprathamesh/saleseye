import React from 'react';
import './ActivityFeed.css';

function timeAgo(timestamp) {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function ActivityFeed({ visits, limit = 8 }) {
  const displayed = visits.slice(0, limit);

  return (
    <div className="activity-feed card">
      <div className="feed-header">
        <h3>Recent Activity</h3>
        <span className="live-badge"><span className="live-dot"></span>Live</span>
      </div>

      {displayed.length === 0 ? (
        <div className="empty-feed">
          <span>📭</span>
          <p>No visits recorded yet</p>
        </div>
      ) : (
        <div className="feed-list">
          {displayed.map((visit, i) => (
            <div key={visit.id} className="feed-item" style={{ animationDelay: `${i * 0.06}s` }}>
              <div className={`feed-avatar ${visit.interested ? 'interested' : 'not'}`}>
                {visit.customerName.charAt(0)}
              </div>
              <div className="feed-info">
                <div className="feed-name">{visit.customerName}</div>
                <div className="feed-sub">{visit.address || 'Location not set'}</div>
                {visit.notes && <div className="feed-note">"{visit.notes}"</div>}
              </div>
              <div className="feed-right">
                <span className={`tag ${visit.interested ? 'tag-green' : 'tag-red'}`}>
                  {visit.interested ? '✓ Interested' : '✗ Not Interested'}
                </span>
                <span className="feed-time">{timeAgo(visit.timestamp)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}