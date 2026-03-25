// ─────────────────────────────────────────────────────────────
// useLocationTracker.js
// Custom React hook for salesperson location tracking.
//
// Behaviour:
//  • Fetches location immediately on mount (login)
//  • Repeats every INTERVAL_MS (60 seconds) while app tab is open
//  • Stops completely when component unmounts (logout / tab closed)
//  • Works simultaneously for any SP logged in on any tab/browser
//  • Exposes: { location, status, error, lastUpdated }
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchAndStoreLocation } from '../services/locationService';

const INTERVAL_MS = 60 * 1000; // 60 seconds

export default function useLocationTracker(spId, spName) {
  const [location, setLocation] = useState(null);   // { lat, lng, address, updatedAt }
  const [status, setStatus] = useState('idle');     // idle | fetching | active | error
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);
  const mountedRef = useRef(true);

  const doFetch = useCallback(async () => {
    if (!mountedRef.current) return;
    setStatus('fetching');
    setError(null);
    try {
      const result = await fetchAndStoreLocation(spId, spName);
      if (!mountedRef.current) return;
      setLocation(result);
      setStatus('active');
    } catch (err) {
      if (!mountedRef.current) return;
      let msg = 'Location unavailable';
      if (err.code === 1) msg = 'Location permission denied. Please allow access in browser settings.';
      else if (err.code === 2) msg = 'Location unavailable. Check GPS signal.';
      else if (err.code === 3) msg = 'Location request timed out. Retrying...';
      setError(msg);
      setStatus('error');
    }
  }, [spId, spName]);

  useEffect(() => {
    mountedRef.current = true;

    // Immediate fetch on login
    doFetch();

    // Repeat every 60 seconds while app is open
    intervalRef.current = setInterval(doFetch, INTERVAL_MS);

    // Cleanup: stop interval when component unmounts (logout / page close)
    return () => {
      mountedRef.current = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [doFetch]);

  return { location, status, error };
}