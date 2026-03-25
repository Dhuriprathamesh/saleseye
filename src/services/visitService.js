// ─────────────────────────────────────────────────────────────
// visitService.js
//
// Visits are stored in localStorage under key "saleseye_visits"
// so they persist across page refreshes and survive the customer
// submitting on their own device (same browser / same origin).
//
// Key: "saleseye_visits"
// Value: JSON array of visit objects
//   [{
//     id, salesId, customerName, phone, address,
//     interested, notes, timestamp
//   }, ...]
//
// IMPORTANT: localStorage is per-origin (domain+port).
// When the customer scans the QR and opens /form/SP01 on the
// SAME device/browser as the SP (or on localhost dev), the write
// lands in the same storage the SP dashboard reads from.
// In production on a real server all same-origin tabs share it.
// ─────────────────────────────────────────────────────────────

const VISITS_KEY = 'saleseye_visits';

/** Read all visits from localStorage. Returns array. */
export function readVisits() {
  try {
    const raw = localStorage.getItem(VISITS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Append a new visit and persist. Returns the saved visit. */
export function saveVisit(visitData) {
  const visits = readVisits();
  const newVisit = {
    id:           'V' + Date.now(),
    timestamp:    new Date().toISOString(),
    salesId:      visitData.salesId,
    customerName: visitData.customerName,
    phone:        visitData.phone,
    address:      visitData.address,
    interested:   visitData.interested,
    notes:        visitData.notes || '',
  };
  visits.unshift(newVisit); // newest first
  localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
  return newVisit;
}

/** Clear all visits (dev/testing helper). */
export function clearAllVisits() {
  localStorage.removeItem(VISITS_KEY);
}