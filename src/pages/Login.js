import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { DIRECTORS, MANAGERS, SALESPERSONS } from '../context/AppContext';
import './Login.css';

export default function Login() {
  const [role, setRole]         = useState(null);
  const [dirId, setDirId]       = useState('DIR01');
  const [mgrId, setMgrId]       = useState('MGR01');
  const [spId, setSpId]         = useState('SP01');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const { login } = useApp();
  const navigate  = useNavigate();

  // Filter SP list to match selected manager
  const teamSPs = SALESPERSONS.filter(s => s.managerId === mgrId);

  // When manager changes, reset SP to first in that team
  const handleMgrChange = (id) => {
    setMgrId(id);
    const first = SALESPERSONS.find(s => s.managerId === id);
    if (first) setSpId(first.id);
  };

  const handleRoleSelect = (r) => {
    setRole(r);
    setPassword('');
    setError('');
    // Reset SP to match current manager
    if (r === 'salesperson') {
      const first = SALESPERSONS.find(s => s.managerId === mgrId);
      if (first) setSpId(first.id);
    }
  };

  const handleLogin = () => {
    setError('');
    if (!role) { setError('Please select a role'); return; }

    if (role === 'director') {
      const dir = DIRECTORS.find(d => d.id === dirId);
      if (!dir || password !== dir.password) { setError('Invalid credentials'); return; }
      login('director', dirId);
      navigate('/director');

    } else if (role === 'manager') {
      const mgr = MANAGERS.find(m => m.id === mgrId);
      if (!mgr || password !== mgr.password) { setError('Invalid credentials'); return; }
      login('manager', mgrId);
      navigate('/manager');

    } else {
      const sp = SALESPERSONS.find(s => s.id === spId);
      if (!sp || password !== 'sales123') { setError('Invalid credentials'); return; }
      login('salesperson', spId);
      navigate('/salesperson');
    }
  };

  const hints = {
    director:    `Password: ${DIRECTORS[0].password}`,
    manager:     `MGR01: manager123 · MGR02: manager456 · MGR03: manager789`,
    salesperson: 'Password: sales123 (all salespersons)',
  };

  return (
    <div className="login-page">
      <div className="login-bg-orb orb1"></div>
      <div className="login-bg-orb orb2"></div>
      <div className="login-bg-orb orb3"></div>

      <div className="login-box fade-up">
        <div className="login-logo">
          <div className="logo-dot"></div>
          <span>Sales<span style={{ color: 'var(--accent-cyan)' }}>Eye</span></span>
        </div>
        <div className="login-tagline">Real-Time Sales Intelligence Platform</div>

        {/* Role Selector — 3 tiles */}
        <div className="role-selector role-selector-3">
          {[
            { key: 'director',    icon: '🏛️', label: 'Director',    desc: 'Full org overview' },
            { key: 'manager',     icon: '👔', label: 'Manager',      desc: 'Team analytics' },
            { key: 'salesperson', icon: '🏃', label: 'Salesperson',  desc: 'Personal dashboard' },
          ].map(r => (
            <button
              key={r.key}
              className={`role-btn ${role === r.key ? 'active' : ''}`}
              onClick={() => handleRoleSelect(r.key)}
            >
              <span className="role-icon">{r.icon}</span>
              <span className="role-label">{r.label}</span>
              <span className="role-desc">{r.desc}</span>
            </button>
          ))}
        </div>

        {/* Director selector */}
        {role === 'director' && (
          <div className="login-field fade-up">
            <label>Director Account</label>
            <select value={dirId} onChange={e => setDirId(e.target.value)}>
              {DIRECTORS.map(d => (
                <option key={d.id} value={d.id}>{d.id} — {d.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Manager selector */}
        {role === 'manager' && (
          <div className="login-field fade-up">
            <label>Select Manager</label>
            <select value={mgrId} onChange={e => handleMgrChange(e.target.value)}>
              {MANAGERS.map(m => (
                <option key={m.id} value={m.id}>{m.id} — {m.name} ({m.region})</option>
              ))}
            </select>
          </div>
        )}

        {/* Salesperson selectors */}
        {role === 'salesperson' && (
          <>
            <div className="login-field fade-up">
              <label>Select Manager (Team)</label>
              <select value={mgrId} onChange={e => handleMgrChange(e.target.value)}>
                {MANAGERS.map(m => (
                  <option key={m.id} value={m.id}>{m.id} — {m.name}</option>
                ))}
              </select>
            </div>
            <div className="login-field fade-up">
              <label>Select Your ID</label>
              <select value={spId} onChange={e => setSpId(e.target.value)}>
                {teamSPs.map(sp => (
                  <option key={sp.id} value={sp.id}>{sp.id} — {sp.name} · {sp.city}</option>
                ))}
              </select>
            </div>
          </>
        )}

        {/* Password */}
        {role && (
          <div className="login-field fade-up">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
            />
            <span className="hint">{hints[role]}</span>
          </div>
        )}

        {error && <div className="login-error">{error}</div>}

        <button className="btn-primary login-submit" onClick={handleLogin} disabled={!role}>
          Sign In →
        </button>

        <div className="login-footer">
          SalesEye v3.0 · 3 Managers · 12 Salespersons · 1 Director
        </div>
      </div>
    </div>
  );
}