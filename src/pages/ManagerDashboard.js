import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SALESPERSONS } from '../context/AppContext';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import TeamTable from '../components/TeamTable';
import LiveTrackingPanel from '../components/LiveTrackingPanel';
import './ManagerDashboard.css';

function timeAgo(timestamp) {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function ManagerDashboard() {
  const { currentUser, visits, getManagerStats } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'manager') {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  if (!currentUser) return null;

  // ── Filter to this manager's team only ──────────────────────────────────
  const myTeam    = SALESPERSONS.filter(s => s.managerId === currentUser.id);
  const myTeamIds = myTeam.map(s => s.id);
  const myVisits  = visits.filter(v => myTeamIds.includes(v.salesId));

  const stats    = getManagerStats(currentUser.id);
  const now      = new Date();
  const dateStr  = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const todayVisits = myVisits.filter(v =>
    new Date(v.timestamp).toDateString() === new Date().toDateString()
  );

  // SP performance ranking (own team)
  const spStats = myTeam.map(sp => {
    const spV        = myVisits.filter(v => v.salesId === sp.id);
    const interested = spV.filter(v => v.interested).length;
    const rate       = spV.length > 0 ? Math.round((interested / spV.length) * 100) : 0;
    return { ...sp, totalVisits: spV.length, interested, rate };
  }).sort((a, b) => b.rate - a.rate);

  // Per-city breakdown
  const cityMap = {};
  myTeam.forEach(sp => {
    if (!cityMap[sp.city]) cityMap[sp.city] = { city: sp.city, sps: 0, visits: 0, interested: 0 };
    cityMap[sp.city].sps++;
    const spV = myVisits.filter(v => v.salesId === sp.id);
    cityMap[sp.city].visits     += spV.length;
    cityMap[sp.city].interested += spV.filter(v => v.interested).length;
  });
  const cities = Object.values(cityMap);

  const TABS = [
    { id: 'overview',  label: 'Overview',     icon: '📊' },
    { id: 'tracking',  label: 'Live Tracking', icon: '📡' },
    { id: 'team',      label: 'Team',          icon: '👥' },
    { id: 'cities',    label: 'Cities',        icon: '🗺️' },
  ];

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="mgr-dashboard">

        {/* Header */}
        <div className="mgr-header fade-up">
          <div className="mgr-header-left">
            <div className="mgr-title">Manager Dashboard — {currentUser.name}</div>
            <div className="mgr-sub">
              {dateStr} · {currentUser.region} Region · {myTeam.filter(s => s.active).length} active salespersons
            </div>
          </div>
          <div className="mgr-header-right">
            <div className="header-stat">
              <span className="hs-val">{todayVisits.length}</span>
              <span className="hs-lbl">Visits Today</span>
            </div>
            <div className="header-divider"></div>
            <div className="header-stat">
              <span className="hs-val" style={{ color: 'var(--accent-emerald)' }}>{stats.convRate}%</span>
              <span className="hs-lbl">Conv. Rate</span>
            </div>
            <div className="header-divider"></div>
            <div className="header-stat">
              <span className="hs-val" style={{ color: 'var(--accent-cyan)' }}>{stats.activeSPs}</span>
              <span className="hs-lbl">Active SPs</span>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid-4 fade-up-1">
          <StatCard icon="🏘️" label="Total Visits"         value={stats.totalVisits}     color="blue"    delta="All time"                                        deltaPositive />
          <StatCard icon="📍" label="Visits Today"          value={todayVisits.length}    color="cyan"    delta="Last 24 hours"                                    deltaPositive />
          <StatCard icon="🧑‍💼" label="Active Salespersons" value={stats.activeSPs}       color="violet"  delta={`${myTeam.length} total`}                        deltaPositive />
          <StatCard icon="📈" label="Conversion Rate"       value={`${stats.convRate}%`}  color="emerald" delta={stats.convRate >= 50 ? 'Above target' : 'Below target'} deltaPositive={stats.convRate >= 50} />
        </div>

        {/* Tabs */}
        <div className="mgr-tabs fade-up-2">
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`mgr-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon} {tab.label}
              {tab.id === 'tracking' && <span className="tab-live-badge">LIVE</span>}
            </button>
          ))}
        </div>

        {/* ── Tab: Overview — Activity split by salesperson ── */}
        {activeTab === 'overview' && (
          <div className="mgr-overview fade-up-3">
            <div className="mgr-main-grid">

              {/* Activity Feed — 4 salesperson columns */}
              <div className="sp-activity-grid">
                {myTeam.map((sp) => {
                  const spVisits = myVisits
                    .filter(v => v.salesId === sp.id)
                    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                    .slice(0, 5);
                  const spInterested = spVisits.filter(v => v.interested).length;
                  return (
                    <div key={sp.id} className="sp-activity-col card" style={{ padding: 0 }}>
                      <div className="sp-col-header">
                        <div className="sp-col-avatar">{sp.name.charAt(0)}</div>
                        <div className="sp-col-info">
                          <div className="sp-col-name">{sp.name}</div>
                          <div className="sp-col-meta">{sp.id} · {sp.city}</div>
                        </div>
                        <div className="sp-col-badge">
                          <span className="tag tag-blue">{spVisits.length} visits</span>
                        </div>
                      </div>
                      <div className="sp-col-visits">
                        {spVisits.length === 0 ? (
                          <div className="sp-col-empty">📭 No visits yet</div>
                        ) : (
                          spVisits.map(v => (
                            <div key={v.id} className="sp-visit-row">
                              <div className={`sp-visit-dot ${v.interested ? 'interested' : 'not'}`}></div>
                              <div className="sp-visit-info">
                                <div className="sp-visit-name">{v.customerName}</div>
                                <div className="sp-visit-addr">{v.address || 'N/A'}</div>
                              </div>
                              <div className="sp-visit-right">
                                <span className={`tag ${v.interested ? 'tag-green' : 'tag-red'}`} style={{ fontSize: 10, padding: '2px 8px' }}>
                                  {v.interested ? '✓' : '✗'}
                                </span>
                                <span className="sp-visit-time">{timeAgo(v.timestamp)}</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="sp-col-footer">
                        <span style={{ color: 'var(--accent-emerald)', fontSize: 12 }}>✓ {spInterested} interested</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                          {spVisits.length > 0 ? `${Math.round((spInterested / spVisits.length) * 100)}% rate` : '—'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Side panel */}
              <div className="mgr-side">
                {/* Top Performers */}
                <div className="top-performers card" style={{ padding: 0 }}>
                  <div className="tp-header">
                    <h3>Top Performers</h3>
                    <span className="tag tag-amber">🏆 Ranked</span>
                  </div>
                  <div className="tp-list">
                    {spStats.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                        No visit data yet
                      </div>
                    ) : (
                      spStats.map((sp, i) => (
                        <div key={sp.id} className="tp-item">
                          <div className="tp-rank" style={{
                            color: i === 0 ? '#f59e0b' : i === 1 ? '#94a3b8' : i === 2 ? '#b45309' : 'var(--text-muted)'
                          }}>
                            {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                          </div>
                          <div className="sp-avatar" style={{ width: 34, height: 34, borderRadius: 8, background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-violet))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                            {sp.name.charAt(0)}
                          </div>
                          <div className="tp-info">
                            <div className="tp-name">{sp.name}</div>
                            <div className="tp-meta">{sp.totalVisits} visits · {sp.city}</div>
                          </div>
                          <div className="tp-rate" style={{
                            color: sp.rate >= 70 ? 'var(--accent-emerald)' : sp.rate >= 40 ? 'var(--accent-amber)' : 'var(--accent-rose)'
                          }}>
                            {sp.rate}%
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Interest Breakdown */}
                <div className="interest-breakdown card">
                  <h3 style={{ fontSize: 15, marginBottom: 20 }}>Interest Breakdown</h3>
                  {stats.totalVisits === 0 ? (
                    <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13, padding: '16px 0' }}>
                      No visits recorded yet
                    </div>
                  ) : (
                    <>
                      <div className="ib-bar-wrap">
                        <div className="ib-bar">
                          <div className="ib-fill interested" style={{ width: `${(stats.interested / stats.totalVisits) * 100}%` }}></div>
                          <div className="ib-fill not-interested" style={{ width: `${(stats.notInterested / stats.totalVisits) * 100}%` }}></div>
                        </div>
                      </div>
                      <div className="ib-legend">
                        <div className="ib-item">
                          <div className="ib-dot" style={{ background: 'var(--accent-emerald)' }}></div>
                          <span>Interested</span>
                          <strong>{stats.interested}</strong>
                        </div>
                        <div className="ib-item">
                          <div className="ib-dot" style={{ background: 'var(--accent-rose)' }}></div>
                          <span>Not Interested</span>
                          <strong>{stats.notInterested}</strong>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab: Live Tracking ── */}
        {activeTab === 'tracking' && (
          <div className="fade-up-3">
            <LiveTrackingPanel team={myTeam} />
          </div>
        )}

        {/* ── Tab: Team ── */}
        {activeTab === 'team' && (
          <div className="fade-up-3">
            <TeamTable salespersons={myTeam} visits={myVisits} />
          </div>
        )}

        {/* ── Tab: Cities ── */}
        {activeTab === 'cities' && (
          <div className="cities-grid fade-up-3">
            {cities.length === 0 ? (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 48, color: 'var(--text-muted)', fontSize: 14 }}>
                City breakdown will appear once visits are submitted.
              </div>
            ) : (
              cities.map((city, i) => {
                const rate = city.visits > 0 ? Math.round((city.interested / city.visits) * 100) : 0;
                return (
                  <div key={city.city} className="city-card card" style={{ animationDelay: `${i * 0.08}s` }}>
                    <div className="city-icon">🏙️</div>
                    <div className="city-name">{city.city}</div>
                    <div className="city-stats">
                      <div className="city-stat"><span className="cs-val">{city.sps}</span><span className="cs-lbl">SPs</span></div>
                      <div className="city-stat"><span className="cs-val">{city.visits}</span><span className="cs-lbl">Visits</span></div>
                      <div className="city-stat">
                        <span className="cs-val" style={{ color: rate >= 50 ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}>{rate}%</span>
                        <span className="cs-lbl">Conv.</span>
                      </div>
                    </div>
                    <div className="city-bar">
                      <div className="city-bar-fill" style={{
                        width: `${rate}%`,
                        background: rate >= 70 ? 'var(--accent-emerald)' : rate >= 40 ? 'var(--accent-amber)' : 'var(--accent-rose)'
                      }}></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

      </div>
    </div>
  );
}