import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import './Navbar.css';

export default function Navbar() {
  const { currentUser, logout } = useApp();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();   // waits for clearLocation() to DELETE from backend
    navigate('/login');
  };

  const initials = currentUser?.name
    ? currentUser.name.split(' ').map(n => n[0]).join('').slice(0, 2)
    : '??';

  const roleLabel =
    currentUser?.role === 'director' ? 'Director of Sales' :
      currentUser?.role === 'manager' ? `Manager · ${currentUser?.id}` :
        `SP · ${currentUser?.id}`;

  return (
    <nav className="navbar">
      <div className="navbar-logo">
        <div className="logo-dot"></div>
        <span>Sales<span style={{ color: 'var(--accent-cyan)' }}>Eye</span></span>
        <span className="nav-version">v2.0</span>
      </div>

      <div className="navbar-center">
        {currentUser?.role === 'manager' ? (
          <div className="nav-pills">
            <button className="nav-pill active">Overview</button>
          </div>
        ) : (
          <div className="nav-role-badge">
            <span className="role-dot sp"></span>
            Salesperson Dashboard
          </div>
        )}
      </div>

      <div className="navbar-right">
        <div className="notif-btn">
          <span>🔔</span>
          <span className="notif-badge">3</span>
        </div>
        <div className="user-info">
          <div className="user-details">
            <span className="user-name">{currentUser?.name}</span>
            <span className="user-role">{roleLabel}</span>
          </div>
          <div className="avatar">{initials}</div>
        </div>
        <button className="logout-btn" onClick={handleLogout}>Sign Out</button>
      </div>
    </nav>
  );
}