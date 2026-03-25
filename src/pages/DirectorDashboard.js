import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { MANAGERS, SALESPERSONS } from '../context/AppContext';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import './DirectorDashboard.css';

export default function DirectorDashboard() {
  const { currentUser, visits, getAllStats, getManagerStats } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'director') {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  if (!currentUser) return null;

  const overall   = getAllStats();
  const now       = new Date();
  const dateStr   = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const todayAll  = visits.filter(v =>
    new Date(v.timestamp).toDateString() === now.toDateString()
  );

  // Per-manager breakdown
  const mgrData = MANAGERS.map(mgr => {
    const team     = SALESPERSONS.filter(s => s.managerId === mgr.id);
    const teamIds  = team.map(s => s.id);
    const mgrV     = visits.filter(v => teamIds.includes(v.salesId));
    const todayV   = mgrV.filter(v => new Date(v.timestamp).toDateString() === now.toDateString());
    const intr     = mgrV.filter(v => v.interested).length;
    const rate     = mgrV.length > 0 ? Math.round((intr / mgrV.length) * 100) : 0;

    // Top SP in this team
    const spRanked = team.map(sp => {
      const spV = mgrV.filter(v => v.salesId === sp.id);
      const si  = spV.filter(v => v.interested).length;
      return { ...sp, visits: spV.length, rate: spV.length > 0 ? Math.round((si / spV.length) * 100) : 0 };
    }).sort((a, b) => b.rate - a.rate);

    return { ...mgr, team, mgrV, todayV, intr, rate, spRanked };
  });

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="dir-dashboard">

        {/* Header */}
        <div className="dir-header fade-up">
          <div className="dir-header-left">
            <div className="dir-badge">Director of Sales</div>
            <div className="dir-title">Organisation Command Centre</div>
            <div className="dir-sub">{dateStr} · Welcome, {currentUser.name}</div>
          </div>
          <div className="mgr-header-right">
            <div className="header-stat">
              <span className="hs-val">{todayAll.length}</span>
              <span className="hs-lbl">Visits Today</span>
            </div>
            <div className="header-divider"></div>
            <div className="header-stat">
              <span className="hs-val" style={{ color: 'var(--accent-emerald)' }}>{overall.convRate}%</span>
              <span className="hs-lbl">Overall Conv.</span>
            </div>
            <div className="header-divider"></div>
            <div className="header-stat">
              <span className="hs-val" style={{ color: 'var(--accent-cyan)' }}>{MANAGERS.length}</span>
              <span className="hs-lbl">Managers</span>
            </div>
          </div>
        </div>

        {/* Org stats */}
        <div className="stats-grid-4 fade-up-1">
          <StatCard icon="🏢" label="Total Managers"       value={MANAGERS.length}       color="violet"  delta="All regions"     deltaPositive />
          <StatCard icon="👥" label="Total Salespersons"   value={SALESPERSONS.length}   color="blue"    delta="Across all teams" deltaPositive />
          <StatCard icon="📍" label="Total Visits"         value={overall.totalVisits}   color="cyan"    delta="All time"         deltaPositive />
          <StatCard icon="📈" label="Overall Conv. Rate"   value={`${overall.convRate}%`} color="emerald" delta={overall.convRate >= 50 ? 'Above target' : 'Below target'} deltaPositive={overall.convRate >= 50} />
        </div>

        {/* Per-manager cards */}
        <div className="dir-section-title fade-up-2">Manager Performance</div>
        <div className="dir-mgr-grid fade-up-2">
          {mgrData.map((mgr, idx) => (
            <div key={mgr.id} className="dir-mgr-card card">
              <div className="dir-mgr-top">
                <div className="dir-mgr-avatar">{mgr.name.charAt(0)}</div>
                <div className="dir-mgr-info">
                  <div className="dir-mgr-name">{mgr.name}</div>
                  <div className="dir-mgr-meta">{mgr.id} · {mgr.region} Region · {mgr.city}</div>
                </div>
                <div className="dir-mgr-rate" style={{
                  color: mgr.rate >= 60 ? 'var(--accent-emerald)' : mgr.rate >= 35 ? 'var(--accent-amber)' : 'var(--accent-rose)'
                }}>
                  {mgr.rate}%
                </div>
              </div>

              <div className="dir-mgr-stats">
                <div className="dir-mstat">
                  <span className="dir-mstat-val">{mgr.mgrV.length}</span>
                  <span className="dir-mstat-lbl">Total Visits</span>
                </div>
                <div className="dir-mstat">
                  <span className="dir-mstat-val" style={{ color: 'var(--accent-cyan)' }}>{mgr.todayV.length}</span>
                  <span className="dir-mstat-lbl">Today</span>
                </div>
                <div className="dir-mstat">
                  <span className="dir-mstat-val" style={{ color: 'var(--accent-emerald)' }}>{mgr.intr}</span>
                  <span className="dir-mstat-lbl">Interested</span>
                </div>
                <div className="dir-mstat">
                  <span className="dir-mstat-val">{mgr.team.length}</span>
                  <span className="dir-mstat-lbl">Team Size</span>
                </div>
              </div>

              {/* Conv bar */}
              <div className="dir-conv-bar-wrap">
                <div className="dir-conv-bar">
                  <div className="dir-conv-fill" style={{
                    width: `${mgr.rate}%`,
                    background: mgr.rate >= 60 ? 'var(--accent-emerald)' : mgr.rate >= 35 ? 'var(--accent-amber)' : 'var(--accent-rose)'
                  }}></div>
                </div>
                <span className="dir-conv-label">{mgr.rate}% conversion</span>
              </div>

              {/* Team list */}
              <div className="dir-team-list">
                {mgr.spRanked.map((sp, i) => (
                  <div key={sp.id} className="dir-sp-row">
                    <span className="dir-sp-rank">
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                    </span>
                    <span className="dir-sp-name">{sp.name}</span>
                    <span className="dir-sp-city">{sp.city}</span>
                    <span className="dir-sp-visits">{sp.visits}v</span>
                    <span className="dir-sp-rate" style={{
                      color: sp.rate >= 60 ? 'var(--accent-emerald)' : sp.rate >= 35 ? 'var(--accent-amber)' : 'var(--accent-rose)'
                    }}>{sp.rate}%</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
