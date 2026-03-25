import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import useLocationTracker from '../hooks/useLocationTracker';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import ActivityFeed from '../components/ActivityFeed';
import QRDisplay from '../components/QRDisplay';
import PerformanceRing from '../components/PerformanceRing';
import LocationCard from '../components/LocationCard';
import './SalespersonDashboard.css';

export default function SalespersonDashboard() {
  const { currentUser, getVisitsForSalesperson, getTodayVisits, refreshVisits } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'salesperson') {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  // Re-read visits from localStorage when SP tabs back to the window
  // (customer may have submitted in another tab while SP was waiting)
  useEffect(() => {
    const onFocus = () => refreshVisits();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshVisits]);

  // Location tracking: starts on mount, ticks every 60s, stops on unmount
  const { location, status, error } = useLocationTracker(
    currentUser?.id,
    currentUser?.name
  );

  if (!currentUser) return null;

  const allVisits       = getVisitsForSalesperson(currentUser.id);
  const todayVisits     = getTodayVisits(currentUser.id);
  const interested      = allVisits.filter(v => v.interested).length;
  const notInterested   = allVisits.filter(v => !v.interested).length;
  const convRate        = allVisits.length > 0 ? Math.round((interested / allVisits.length) * 100) : 0;
  const todayInterested = todayVisits.filter(v => v.interested).length;

  const now      = new Date();
  const hour     = now.getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  const dateStr  = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="sp-dashboard">

        {/* Welcome Banner */}
        <div className="welcome-banner fade-up">
          <div className="welcome-left">
            <div className="welcome-greeting">{greeting}, {currentUser.name.split(' ')[0]} 👋</div>
            <div className="welcome-sub">{dateStr} · {currentUser.city} · {currentUser.zone}</div>
            <div className="welcome-meta">
              <span className="tag tag-green">● Active</span>
              <span className="tag tag-blue">ID: {currentUser.id}</span>
              <span className="tag tag-amber">🎯 Target: 20 visits/day</span>
              {location && (
                <span className="tag tag-green" style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  📍 {location.address}
                </span>
              )}
            </div>
          </div>
          <div className="welcome-progress">
            <div className="progress-label">Today's Progress</div>
            <div className="progress-bar-wrap">
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${Math.min((todayVisits.length / 20) * 100, 100)}%` }}
                ></div>
              </div>
              <span className="progress-count">{todayVisits.length}/20</span>
            </div>
            <div className="progress-hint">
              {todayVisits.length >= 20
                ? '🎉 Target achieved!'
                : `${20 - todayVisits.length} more visits to reach today's target`}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid-4 fade-up-1">
          <StatCard icon="🏠" label="Total Visits"    value={allVisits.length}   color="blue"    delta="All time"                             deltaPositive />
          <StatCard icon="📅" label="Today's Visits"  value={todayVisits.length} color="cyan"    delta={`${todayInterested} interested today`} deltaPositive={todayInterested > 0} />
          <StatCard icon="👍" label="Interested"       value={interested}          color="emerald" delta={`${convRate}% conv. rate`}            deltaPositive={convRate >= 50} />
          <StatCard icon="👎" label="Not Interested"   value={notInterested}       color="rose" />
        </div>

        {/* Main Content */}
        <div className="sp-main-grid fade-up-2">
          <div className="sp-left">
            <ActivityFeed visits={allVisits} limit={10} />
          </div>
          <div className="sp-right">
            <LocationCard location={location} status={status} error={error} />
            <QRDisplay salesId={currentUser.id} />
            <PerformanceRing rate={convRate} />
          </div>
        </div>

      </div>
    </div>
  );
}