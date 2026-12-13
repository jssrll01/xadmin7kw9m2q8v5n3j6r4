// The admin PIN is never built into the app. It is checked by the server, then kept for this tab only.
import { getDbSystem } from '../supabase.js';
const KEY = 'xadmin_pin';

export function getAdminPin() {
  try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; }
}
export function setAdminPin(p) {
  try { sessionStorage.setItem(KEY, String(p)); } catch (e) { /* storage blocked */ }
}
export function clearAdminPin() {
  try { sessionStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
}
// Asks the database whether this PIN is right (wrong guesses are delayed by the server).
const SIDS = 'xadmin_sids';
function readSids() { try { return JSON.parse(sessionStorage.getItem(SIDS) || '{}') || {}; } catch (e) { return {}; } }
function writeSids(m) { try { sessionStorage.setItem(SIDS, JSON.stringify(m)); } catch (e) { /* storage blocked */ } }
export function getSid(sys) { return readSids()[sys || getDbSystem()] || ''; }
export function setSid(sid, sys) { const m = readSids(); m[sys || getDbSystem()] = String(sid); writeSids(m); }
export function allSids() { return readSids(); }
export function clearSid(sys) { if (!sys) { writeSids({}); return; } const m = readSids(); delete m[sys]; writeSids(m); }
export async function verifyPin(client, pin) {
  // New path: logs the attempt and opens a tracked session. Falls back if the security SQL is not installed.
  try {
    const r = await client.rpc('adm_pin_login', { p_code: String(pin), p_ua: String(navigator.userAgent || '').slice(0, 300) });
    if (!r.error && r.data && typeof r.data === 'object') {
      if (r.data.ok && r.data.sid) { setSid(String(r.data.sid)); }
      return r.data.ok === true;
    }
  } catch (e) { /* use the old check */ }
  const { data, error } = await client.rpc('admin_check', { code: String(pin) });
  if (error) throw error;
  return data === true;
}
