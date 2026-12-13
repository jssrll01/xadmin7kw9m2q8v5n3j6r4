import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { adm } from '../xa/db.js';

const card = { background: 'rgba(127,127,127,.10)', border: '1px solid rgba(127,127,127,.25)', borderRadius: 14, padding: '14px 16px' };
const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 };
const big = { fontSize: 22, fontWeight: 700, marginTop: 4 };
const small = { fontSize: 12, opacity: 0.7 };

function Stat({ label, value, sub }) {
  return (<div style={card}><div style={small}>{label}</div><div style={big}>{value}</div>{sub ? <div style={small}>{sub}</div> : null}</div>);
}

export default function ZynquiHome({ title = 'ZYNQUI' }) {
  const [mon, setMon] = useState(null);
  const [tabs, setTabs] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const [m, t] = await Promise.all([adm('adm_monitor'), adm('adm_tables')]);
      setMon(m); setTabs(Array.isArray(t) ? t : []); setErr('');
    } catch (e) {
      const msg = e.message || 'Could not load';
      setErr(/Invalid access code|does not exist|Could not find/i.test(msg) ? msg + ' Run the ' + title + ' admin SQL in the ' + title + ' Supabase project, using the same PIN as xadmin.' : msg);
    }
    setBusy(false);
  }, []);

  useEffect(() => { load(); const id = setInterval(load, 30000); return () => clearInterval(id); }, [load]);

  const appTabs = tabs.filter((t) => !/^(adm_|admin_|audit_log$)/.test(t.name));
  const c = (mon && mon.conns) || {};

  return (
    <div style={{ padding: 16, display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div><h2 style={{ margin: 0 }}>{title}</h2><div style={small}>Database dashboard</div></div>
        <button type="button" onClick={load} disabled={busy} aria-label="Refresh" style={{ ...card, padding: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: 'inherit' }}>
          <RefreshCw size={16} /> {busy ? 'Loading' : 'Refresh'}
        </button>
      </div>
      {err ? <div style={{ ...card, borderColor: 'rgba(220,60,60,.6)' }}>{err}</div> : null}
      {mon ? (
        <div style={grid}>
          <Stat label="Database size" value={mon.size} />
          <Stat label="Connections" value={`${c.active || 0} / ${c.total || 0}`} sub={`max ${c.max || '-'}`} />
          <Stat label="Cache hit" value={mon.cache_hit == null ? '-' : mon.cache_hit + '%'} />
          <Stat label="App tables" value={appTabs.length} sub={`${tabs.length} total`} />
          <Stat label="Slow queries now" value={mon.slow || 0} />
        </div>
      ) : null}
      {mon && mon.tables && mon.tables.length ? (
        <div style={card}>
          <b>Largest tables</b>
          <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
            {mon.tables.map((t) => (
              <Link key={t.name} to={'/db/' + encodeURIComponent(t.name)} style={{ display: 'flex', justifyContent: 'space-between', color: 'inherit', textDecoration: 'none' }}>
                <span>{t.name}</span><span style={small}>{t.rows} rows · {t.size}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
      <div style={card}>
        <b>Tables</b>
        {appTabs.length === 0 ? <div style={{ ...small, marginTop: 8 }}>No app tables yet. Create them in the SQL editor, then manage rows from Control pages.</div> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 8, marginTop: 8 }}>
            {appTabs.map((t) => (
              <Link key={t.name} to={'/db/' + encodeURIComponent(t.name)} style={{ ...card, padding: '8px 10px', color: 'inherit', textDecoration: 'none' }}>
                <div>{t.name}</div><div style={small}>{(t.cols || []).length} columns</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
