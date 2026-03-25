import React from 'react';
import './LocationCard.css';

function timeAgo(isoStr) {
  if (!isoStr) return '';
  const diff = Math.floor((Date.now() - new Date(isoStr).getTime()) / 1000);
  if (diff < 5)  return 'Just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export default function LocationCard({ location, status, error }) {
  return (
    <div className="loc-card card">
      <div className="lc-header">
        <div className="lc-left">
          <div className={`lc-pulse-dot ${status === 'active' ? 'green' : status === 'fetching' ? 'blue' : status === 'error' ? 'red' : 'grey'}`}></div>
          <div>
            <div className="lc-title">Location Tracking</div>
            <div className="lc-subtitle">
              {status === 'idle'     && 'Initialising...'}
              {status === 'fetching' && 'Fetching location...'}
              {status === 'active'   && 'GPS Active · Updates every 1 min'}
              {status === 'error'    && 'Location Error'}
            </div>
          </div>
        </div>
        <span className={`tag ${
          status === 'active'   ? 'tag-green' :
          status === 'fetching' ? 'tag-blue'  :
          status === 'error'    ? 'tag-red'   : 'tag-amber'
        }`}>
          {status === 'active'   ? '● Live'      :
           status === 'fetching' ? '⟳ Updating' :
           status === 'error'    ? '✕ Error'    : '◌ Idle'}
        </span>
      </div>

      {error && (
        <div className="lc-error">
          <span>⚠️</span> {error}
        </div>
      )}

      {location && !error && (
        <>
          <div className="lc-address">
            <span className="lc-pin">📍</span>
            <span>{location.address}</span>
          </div>
          <div className="lc-meta">
            <span>Last updated: {timeAgo(location.updatedAt)}</span>
            <span className="lc-coords">{location.lat?.toFixed(5)}, {location.lng?.toFixed(5)}</span>
          </div>
        </>
      )}

      {!location && status !== 'error' && (
        <div className="lc-empty">
          <div className="lc-skeleton"></div>
          <div className="lc-skeleton short"></div>
        </div>
      )}

      <div className="lc-note">
        Location stored locally · Visible to your manager · Updates stop when you close the app
      </div>
    </div>
  );
}