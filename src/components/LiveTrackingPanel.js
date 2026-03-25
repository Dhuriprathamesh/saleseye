import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { readAllLocations } from '../services/locationService';
import './LiveTrackingPanel.css';

function timeAgo(isoStr) {
  if (!isoStr) return 'Unknown';
  const diff = Math.floor((Date.now() - new Date(isoStr).getTime()) / 1000);
  if (diff < 5)    return 'Just now';
  if (diff < 60)   return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

function isStale(isoStr) {
  if (!isoStr) return true;
  return (Date.now() - new Date(isoStr).getTime()) > 5 * 60 * 1000;
}

export default function LiveTrackingPanel({ team }) {
  const { salespersons: allSPs } = useApp();
  const salespersons = team || allSPs;
  const [locations, setLocations]     = useState({});
  const [selectedSP, setSelectedSP]   = useState(null);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [loading, setLoading]         = useState(false);
  const [backendUp, setBackendUp]     = useState(true);

  // ── Fetch from backend (reads locations.json) ──────────────
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      // readAllLocations() → GET http://localhost:5000/locations
      // also syncs result into localStorage mirror
      const data = await readAllLocations();
      setLocations(data);
      setBackendUp(true);
    } catch {
      setBackendUp(false);
    } finally {
      setLoading(false);
      setLastRefresh(new Date());
    }
  }, []);

  // Auto-refresh every 30s
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 30_000);
    return () => clearInterval(t);
  }, [refresh]);

  const activeSPs  = salespersons.filter(sp => locations[sp.id]);
  const offlineSPs = salespersons.filter(sp => !locations[sp.id]);

  function getMapUrl(loc) {
    if (!loc) return null;
    const { lat, lng } = loc;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.01},${lng + 0.01},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`;
  }

  const selectedLoc = selectedSP ? locations[selectedSP] : null;
  const mapUrl      = getMapUrl(selectedLoc);

  return (
    <div className="ltp-wrap">

      {/* Header */}
      <div className="ltp-header card">
        <div className="ltp-h-left">
          <div className="ltp-title">
            <span className="ltp-live-dot"></span>
            Live Field Tracking
          </div>
          <div className="ltp-sub">
            {activeSPs.length} salesperson{activeSPs.length !== 1 ? 's' : ''} active ·
            data from <code style={{ color: 'var(--accent-cyan)', fontSize: 11 }}>locations.json</code> ·
            auto-refreshes every 30s
          </div>
        </div>
        <div className="ltp-h-right">
          {/* Backend status */}
          <span className={`tag ${backendUp ? 'tag-green' : 'tag-red'}`}>
            {backendUp ? '● Backend connected' : '✕ Backend offline'}
          </span>
          {lastRefresh && (
            <span className="ltp-refresh-time">
              Synced: {lastRefresh.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}
          <button className={`btn-secondary ltp-refresh-btn ${loading ? 'loading' : ''}`} onClick={refresh} disabled={loading}>
            {loading ? '⟳ Syncing...' : '⟳ Refresh'}
          </button>
        </div>
      </div>

      {/* Backend offline warning */}
      {!backendUp && (
        <div className="ltp-backend-warn">
          <span>⚠️</span>
          <div>
            <strong>Python backend is not running.</strong> Showing localStorage cache only.
            <br />
            Start it with: <code>cd backend &amp;&amp; python db.py</code>
          </div>
        </div>
      )}

      <div className="ltp-body">
        {/* SP list */}
        <div className="ltp-list">
          {salespersons.map(sp => {
            const loc      = locations[sp.id];
            const stale    = loc ? isStale(loc.updatedAt) : true;
            const isSelected = selectedSP === sp.id;

            return (
              <div
                key={sp.id}
                className={`ltp-sp-card ${isSelected ? 'selected' : ''} ${!loc ? 'offline' : ''}`}
                onClick={() => loc && setSelectedSP(isSelected ? null : sp.id)}
              >
                <div className="ltp-sp-top">
                  <div className={`ltp-sp-dot ${!loc ? 'offline' : stale ? 'stale' : 'live'}`}></div>
                  <div className="ltp-sp-avatar">{sp.name.charAt(0)}</div>
                  <div className="ltp-sp-info">
                    <div className="ltp-sp-name">{sp.name}</div>
                    <div className="ltp-sp-id">{sp.id} · {sp.city}</div>
                  </div>
                  <span className={`tag ${!loc ? 'tag-red' : stale ? 'tag-amber' : 'tag-green'}`}>
                    {!loc ? 'Offline' : stale ? 'Stale' : '● Live'}
                  </span>
                </div>

                {loc ? (
                  <>
                    <div className="ltp-sp-addr">
                      <span>📍</span>
                      <span>{loc.address}</span>
                    </div>
                    <div className="ltp-sp-meta">
                      Updated {timeAgo(loc.updatedAt)}
                    </div>
                  </>
                ) : (
                  <div className="ltp-sp-offline-msg">App closed or not logged in</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Map panel */}
        <div className="ltp-map-panel card">
          {selectedLoc && mapUrl ? (
            <>
              <div className="ltp-map-header">
                <div>
                  <div className="ltp-map-name">{selectedLoc.name}</div>
                  <div className="ltp-map-addr">📍 {selectedLoc.address}</div>
                </div>
                <button
                  className="btn-secondary"
                  style={{ fontSize: 12, padding: '7px 14px' }}
                  onClick={() => setSelectedSP(null)}
                >
                  ✕ Close
                </button>
              </div>
              <iframe
                title={`Map for ${selectedLoc.name}`}
                src={mapUrl}
                className="ltp-map-iframe"
                frameBorder="0"
                scrolling="no"
                allowFullScreen
              />
              <div className="ltp-map-footer">
                <span>Lat: {selectedLoc.lat?.toFixed(6)}</span>
                <span>Lng: {selectedLoc.lng?.toFixed(6)}</span>
                <a
                  href={`https://www.google.com/maps?q=${selectedLoc.lat},${selectedLoc.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="ltp-gmaps-link"
                >
                  Open in Google Maps ↗
                </a>
              </div>
            </>
          ) : (
            <div className="ltp-map-empty">
              {activeSPs.length === 0 ? (
                <>
                  <div className="lme-icon">🗺️</div>
                  <div className="lme-title">No active salespersons</div>
                  <div className="lme-sub">
                    Locations appear here when a salesperson logs in and allows location access.
                    Their position is saved to <code>locations.json</code> every minute.
                  </div>
                </>
              ) : (
                <>
                  <div className="lme-icon">👆</div>
                  <div className="lme-title">Select a salesperson</div>
                  <div className="lme-sub">Click any active salesperson to view their location on the map.</div>
                  <div className="lme-active-list">
                    {activeSPs.map(sp => (
                      <button key={sp.id} className="lme-sp-btn" onClick={() => setSelectedSP(sp.id)}>
                        <span>{sp.name.charAt(0)}</span>
                        {sp.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Offline bar */}
      {offlineSPs.length > 0 && (
        <div className="ltp-offline-bar card">
          <span className="ltp-offline-label">⚫ Offline / Not tracking:</span>
          {offlineSPs.map(sp => (
            <span key={sp.id} className="tag tag-red" style={{ fontSize: 11 }}>{sp.name}</span>
          ))}
        </div>
      )}
    </div>
  );
}