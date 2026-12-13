import { createClient } from '@supabase/supabase-js';


// XMARKET database. The key is a public publishable key (safe in browsers).
// Env vars win when set.
const FALLBACK_URL = 'https://dmdjytkuwfudkqepkxkl.supabase.co';
const FALLBACK_KEY = 'sb_publishable_1NOK3tZHHDzr8YBlBVmCuw_VvsKOFI7';
const envUrl = import.meta.env.VITE_SUPABASE_URL;
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const useEnv = !!envUrl && !!envKey;
const xmUrl = useEnv ? envUrl : FALLBACK_URL;
const xmKey = useEnv ? envKey : FALLBACK_KEY;


export const xmSupabase = createClient(xmUrl, xmKey, { auth: { persistSession: false } });

// XENTRA database. Public publishable key (safe in browsers). Render env vars win when set.
const XE_FALLBACK_URL = 'https://xdgrtksmogwigoopqokv.supabase.co';
const XE_FALLBACK_KEY = 'sb_publishable_g2Ed-BzKchtdnZW8uqgsoA_Eilmvvtu';
export const xeSupabase = createClient(import.meta.env.VITE_XE_SUPABASE_URL || XE_FALLBACK_URL, import.meta.env.VITE_XE_SUPABASE_ANON_KEY || XE_FALLBACK_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });

// ZYNQUI database. Public publishable key (safe in browsers). Render env vars win when set.
const ZQ_FALLBACK_URL = 'https://clgoazbqgcnzcfljaphp.supabase.co';
const ZQ_FALLBACK_KEY = 'sb_publishable_gGvaeKg4v4esuiXGivHbyw_0Q1W2OtW';
export const zqSupabase = createClient(import.meta.env.VITE_ZQ_SUPABASE_URL || ZQ_FALLBACK_URL, import.meta.env.VITE_ZQ_SUPABASE_ANON_KEY || ZQ_FALLBACK_KEY, { auth: { persistSession: false } });

// ASTRA database. Public publishable key (safe in browsers). Render env vars win when set.
const AS_FALLBACK_URL = 'https://wmcppvvicrtefieuyuev.supabase.co';
const AS_FALLBACK_KEY = 'sb_publishable_Dv6nDg_4q7L_kkNAQEPR5w_8KvZXhSp';
export const asSupabase = createClient(import.meta.env.VITE_AS_SUPABASE_URL || AS_FALLBACK_URL, import.meta.env.VITE_AS_SUPABASE_ANON_KEY || AS_FALLBACK_KEY, { auth: { persistSession: false } });

let current = 'XMARKET';
export const setDbSystem = (s) => { current = s === 'XENTRA' ? 'XENTRA' : s === 'ZYNQUI' ? 'ZYNQUI' : s === 'ASTRA' ? 'ASTRA' : 'XMARKET'; };
export const getDbSystem = () => current;
export const getDb = (s) => (s === 'XENTRA' ? xeSupabase : s === 'ZYNQUI' ? zqSupabase : s === 'ASTRA' ? asSupabase : xmSupabase);

// Legacy `import { supabase }` follows the active system
export const supabase = new Proxy({}, {
  get(_, p) { const c = getDb(current); const v = c[p]; return typeof v === 'function' ? v.bind(c) : v; },
});
