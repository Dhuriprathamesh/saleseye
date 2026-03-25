import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { readAllLocationsSync, clearLocation } from '../services/locationService';
import { readVisits } from '../services/visitService';

const AppContext = createContext();

// ── Directors ──────────────────────────────────────────────────────────────
export const DIRECTORS = [
  { id: 'DIR01', name: 'Ramesh Kapoor', title: 'Director of Sales', password: 'director123' },
];

// ── Managers ───────────────────────────────────────────────────────────────
export const MANAGERS = [
  { id: 'MGR01', name: 'Vikash Malhotra', region: 'West',  city: 'Mumbai', password: 'manager123' },
  { id: 'MGR02', name: 'Sunita Reddy',    region: 'South', city: 'Bengaluru', password: 'manager456' },
  { id: 'MGR03', name: 'Amit Joshi',      region: 'North', city: 'Delhi', password: 'manager789' },
];

// ── Salespersons (4 per manager) ───────────────────────────────────────────
export const SALESPERSONS = [
  // MGR01 team
  { id: 'SP01', managerId: 'MGR01', name: 'Arjun Sharma',  city: 'Mumbai',    zone: 'Zone A', phone: '+91 98765 43210', active: true, joinDate: '2024-01-15' },
  { id: 'SP02', managerId: 'MGR01', name: 'Priya Patel',   city: 'Pune',      zone: 'Zone B', phone: '+91 87654 32109', active: true, joinDate: '2024-02-10' },
  { id: 'SP03', managerId: 'MGR01', name: 'Rahul Verma',   city: 'Mumbai',    zone: 'Zone A', phone: '+91 76543 21098', active: true, joinDate: '2024-03-05' },
  { id: 'SP04', managerId: 'MGR01', name: 'Neha Singh',    city: 'Thane',     zone: 'Zone C', phone: '+91 65432 10987', active: true, joinDate: '2024-01-20' },
  // MGR02 team
  { id: 'SP05', managerId: 'MGR02', name: 'Kiran Kumar',   city: 'Bengaluru', zone: 'Zone D', phone: '+91 91234 56789', active: true, joinDate: '2024-02-18' },
  { id: 'SP06', managerId: 'MGR02', name: 'Divya Nair',    city: 'Chennai',   zone: 'Zone E', phone: '+91 80123 45678', active: true, joinDate: '2024-03-12' },
  { id: 'SP07', managerId: 'MGR02', name: 'Rajesh Gupta',  city: 'Hyderabad', zone: 'Zone D', phone: '+91 79012 34567', active: true, joinDate: '2024-04-01' },
  { id: 'SP08', managerId: 'MGR02', name: 'Asha Patil',    city: 'Bengaluru', zone: 'Zone E', phone: '+91 68901 23456', active: true, joinDate: '2024-01-25' },
  // MGR03 team
  { id: 'SP09', managerId: 'MGR03', name: 'Suresh Mehta',  city: 'Delhi',     zone: 'Zone F', phone: '+91 57890 12345', active: true, joinDate: '2024-03-08' },
  { id: 'SP10', managerId: 'MGR03', name: 'Pooja Sharma',  city: 'Noida',     zone: 'Zone G', phone: '+91 46789 01234', active: true, joinDate: '2024-02-22' },
  { id: 'SP11', managerId: 'MGR03', name: 'Vivek Rao',     city: 'Gurgaon',   zone: 'Zone F', phone: '+91 35678 90123', active: true, joinDate: '2024-04-15' },
  { id: 'SP12', managerId: 'MGR03', name: 'Meera Desai',   city: 'Delhi',     zone: 'Zone G', phone: '+91 24567 89012', active: true, joinDate: '2024-01-30' },
];

// ── Credentials lookup ─────────────────────────────────────────────────────
// SP password is uniform: 'sales123'
const SP_PASSWORD = 'sales123';

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [visits, setVisits] = useState(() => readVisits());

  useEffect(() => {
    const t = setInterval(() => setVisits(readVisits()), 5000);
    return () => clearInterval(t);
  }, []);

  // ── Auth ─────────────────────────────────────────────────────────────────
  const login = (role, id) => {
    if (role === 'director') {
      const dir = DIRECTORS.find(d => d.id === id);
      if (dir) setCurrentUser({ role: 'director', ...dir });
    } else if (role === 'manager') {
      const mgr = MANAGERS.find(m => m.id === id);
      if (mgr) setCurrentUser({ role: 'manager', ...mgr });
    } else {
      const sp = SALESPERSONS.find(s => s.id === id);
      if (sp) {
        setVisits(readVisits());
        setCurrentUser({ role: 'salesperson', ...sp });
      }
    }
  };

  const logout = async () => {
    if (currentUser?.role === 'salesperson') {
      await clearLocation(currentUser.id);
    }
    setCurrentUser(null);
  };

  // ── Visits ────────────────────────────────────────────────────────────────
  const getVisitsForSalesperson = useCallback((salesId) =>
    visits.filter(v => v.salesId === salesId), [visits]);

  const getTodayVisits = useCallback((salesId) => {
    const today = new Date().toDateString();
    return visits.filter(v =>
      v.salesId === salesId && new Date(v.timestamp).toDateString() === today
    );
  }, [visits]);

  // Stats for all visits (Director-level)
  const getAllStats = useCallback(() => {
    const total      = visits.length;
    const interested = visits.filter(v => v.interested).length;
    const activeSPs  = SALESPERSONS.filter(s => s.active).length;
    const convRate   = total > 0 ? Math.round((interested / total) * 100) : 0;
    return { totalVisits: total, interested, notInterested: total - interested, activeSPs, convRate };
  }, [visits]);

  // Stats scoped to a manager's team
  const getManagerStats = useCallback((managerId) => {
    const teamIds = SALESPERSONS.filter(s => s.managerId === managerId).map(s => s.id);
    const teamVisits = visits.filter(v => teamIds.includes(v.salesId));
    const total      = teamVisits.length;
    const interested = teamVisits.filter(v => v.interested).length;
    const activeSPs  = SALESPERSONS.filter(s => s.managerId === managerId && s.active).length;
    const convRate   = total > 0 ? Math.round((interested / total) * 100) : 0;
    return { totalVisits: total, interested, notInterested: total - interested, activeSPs, convRate };
  }, [visits]);

  const refreshVisits = useCallback(() => setVisits(readVisits()), []);
  const getAllSPLocations = useCallback(() => readAllLocationsSync(), []);

  return (
    <AppContext.Provider value={{
      currentUser, login, logout,
      directors: DIRECTORS,
      managers: MANAGERS,
      salespersons: SALESPERSONS,
      visits,
      refreshVisits,
      getVisitsForSalesperson,
      getTodayVisits,
      getAllStats,
      getManagerStats,
      getAllSPLocations,
      SP_PASSWORD,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);