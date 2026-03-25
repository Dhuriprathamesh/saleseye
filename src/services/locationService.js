// ─────────────────────────────────────────────────────────────
// locationService.js
//
// Storage strategy (TWO layers):
//   1. Python backend  → POST/GET http://localhost:5000/locations
//      → persists to backend/data/locations.json  ← THE REAL DB
//   2. localStorage    → fast local cache for manager panel
//      → always kept in sync after every backend write
//
// Flow per 60s tick:
//   GPS coords → Nominatim reverse geocode → address string
//   → POST to Python backend  (writes locations.json)
//   → mirror to localStorage  (so manager tab reads instantly)
// ─────────────────────────────────────────────────────────────

const BACKEND_URL = 'http://localhost:5000';
const LS_KEY      = 'saleseye_locations';   // localStorage mirror key

// ─────────────────────────────────────────────────────────────
// localStorage helpers (mirror / cache)
// ─────────────────────────────────────────────────────────────

function lsRead() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function lsWrite(spId, record) {
  const all  = lsRead();
  all[spId]  = record;
  localStorage.setItem(LS_KEY, JSON.stringify(all));
}

function lsDelete(spId) {
  const all = lsRead();
  delete all[spId];
  localStorage.setItem(LS_KEY, JSON.stringify(all));
}

// ─────────────────────────────────────────────────────────────
// Backend API helpers
// ─────────────────────────────────────────────────────────────

/**
 * POST a location record to the Python backend.
 * Writes the entry to backend/data/locations.json.
 * Returns the saved record from the server.
 */
async function backendWrite({ spId, name, address, lat, lng }) {
  const res = await fetch(`${BACKEND_URL}/locations`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ spId, name, address, lat, lng }),
  });
  if (!res.ok) throw new Error(`Backend write failed: ${res.status}`);
  return await res.json();   // { spId, name, address, lat, lng, updatedAt }
}

/**
 * GET all location records from the Python backend.
 * Returns the full locations.json object.
 */
async function backendReadAll() {
  const res = await fetch(`${BACKEND_URL}/locations`);
  if (!res.ok) throw new Error(`Backend read failed: ${res.status}`);
  return await res.json();   // { SP01: {...}, SP02: {...}, ... }
}

/**
 * DELETE a single SP's record from the backend (on logout).
 */
async function backendDelete(spId) {
  await fetch(`${BACKEND_URL}/locations/${spId}`, { method: 'DELETE' });
}

// ─────────────────────────────────────────────────────────────
// Public: read all locations (backend-first, localStorage fallback)
// ─────────────────────────────────────────────────────────────

/**
 * Called by manager's LiveTrackingPanel.
 * Tries backend first; if unavailable falls back to localStorage mirror.
 */
export async function readAllLocations() {
  try {
    const data = await backendReadAll();
    // Sync the fresh data back into localStorage so the UI is consistent
    localStorage.setItem(LS_KEY, JSON.stringify(data));
    return data;
  } catch {
    // Backend not running — return local mirror
    console.warn('[SalesEye] Backend unreachable, using localStorage cache.');
    return lsRead();
  }
}

/**
 * Synchronous version used by AppContext (for instant reads without await).
 * Always reads localStorage mirror — backend sync happens in background.
 */
export function readAllLocationsSync() {
  return lsRead();
}

// ─────────────────────────────────────────────────────────────
// Public: write location (backend + localStorage mirror)
// ─────────────────────────────────────────────────────────────

/**
 * Write an SP's location to backend (locations.json) AND localStorage mirror.
 * If backend is down, still writes localStorage so local UI works.
 */
export async function writeLocation({ spId, name, address, lat, lng }) {
  const record = { spId, name, address, lat, lng, updatedAt: new Date().toISOString() };

  // Always write localStorage mirror immediately (fast, no network)
  lsWrite(spId, record);

  // Then write to Python backend (this is what fills locations.json)
  try {
    const saved = await backendWrite({ spId, name, address, lat, lng });
    // Update mirror with server's timestamp
    lsWrite(spId, saved);
    console.log(`[SalesEye] ✅ Location saved to locations.json: ${spId} → ${address}`);
  } catch (err) {
    console.warn(`[SalesEye] ⚠️  Backend write failed (localStorage only): ${err.message}`);
  }
}

// ─────────────────────────────────────────────────────────────
// Public: clear location on logout
// ─────────────────────────────────────────────────────────────

export async function clearLocation(spId) {
  lsDelete(spId);
  try {
    await backendDelete(spId);
    console.log(`[SalesEye] Location cleared for ${spId}`);
  } catch {
    // Ignore if backend is down
  }
}

// ─────────────────────────────────────────────────────────────
// Geolocation
// ─────────────────────────────────────────────────────────────

export function getCurrentCoords() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

// ─────────────────────────────────────────────────────────────
// Reverse Geocoding — Nominatim (free, no API key)
// ─────────────────────────────────────────────────────────────

export async function reverseGeocode(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`;
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'en', 'User-Agent': 'SalesEye/2.0' },
    });
    if (!res.ok) throw new Error('Nominatim request failed');
    const data = await res.json();

    const a = data.address || {};
    const parts = [
      a.road || a.pedestrian || a.footway || '',
      a.suburb || a.neighbourhood || a.quarter || '',
      a.city || a.town || a.village || a.county || '',
      a.state || '',
    ].filter(Boolean);

    return parts.length > 0
      ? parts.join(', ')
      : data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

// ─────────────────────────────────────────────────────────────
// Combined: GPS → geocode → write to backend + localStorage
// ─────────────────────────────────────────────────────────────

/**
 * Main entry point called by useLocationTracker every 60s.
 * 1. Fetch GPS coords
 * 2. Reverse geocode → address string
 * 3. POST to Python backend → writes locations.json
 * 4. Mirror to localStorage
 * Returns the location record.
 */
export async function fetchAndStoreLocation(spId, name) {
  const { lat, lng } = await getCurrentCoords();
  const address      = await reverseGeocode(lat, lng);
  await writeLocation({ spId, name, address, lat, lng });
  return { lat, lng, address, updatedAt: new Date().toISOString() };
}