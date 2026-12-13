import { LayoutDashboard as XI_LayoutDashboard } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, Search, LayoutDashboard, Home as HomeIcon, FolderOpen, Trash2, Settings as Cog, Database, Package, QrCode, Crown } from 'lucide-react';
import { useAdminContext } from '../context/AdminContext';
import { XMARKET_GROUPS, locate } from '../xa/shellNav.js';
import { XENTRA_GROUPS } from '../xentra/nav.js';
import { ZYNQUI_GROUPS } from '../zynqui/nav.js';
import { buildAstraGroups } from '../astra/nav.js';
import { getTables } from '../xa/db.js';
import useAutoClear from '../xa/useAutoClear.js';

const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };

export default function Sidebar() {
  const { activeSystem, setActiveSystem } = useAdminContext();
  const nav = useNavigate();
  const loc = useLocation();
  const [collapsed, setCollapsed] = useState(() => read('xs_collapsed', false));
  const [shut, setShut] = useState(() => read('xs_shut', {}));
  const [mobile, setMobile] = useState(false);
  const [q, setQ] = useState('');
  useAutoClear(q, setQ);
  const [astraTabs, setAstraTabs] = useState([]);
  useEffect(() => {
    if (activeSystem !== 'ASTRA') return undefined;
    let live = true;
    getTables(true).then((t) => { if (live) setAstraTabs(Array.isArray(t) ? t : []); }).catch(() => { if (live) setAstraTabs([]); });
    return () => { live = false; };
  }, [activeSystem, loc.pathname]);
  const astraGroups = buildAstraGroups(astraTabs);

  useEffect(() => { const h = () => setMobile((o) => !o); window.addEventListener('xs:menu', h); return () => window.removeEventListener('xs:menu', h); }, []);
  useEffect(() => { setMobile(false); }, [loc.pathname, activeSystem]);
  useEffect(() => {
    if (activeSystem !== 'XMARKET') {
      const list = activeSystem === 'XENTRA' ? XENTRA_GROUPS : activeSystem === 'ASTRA' ? astraGroups : ZYNQUI_GROUPS;
      const on = (to) => (to === '/' ? loc.pathname === '/' : loc.pathname === to || loc.pathname.startsWith(to + '/'));
      const g0 = list.find((g) => g.items.some(([to]) => on(to))) || list[0];
      if (g0) { const n = {}; list.forEach((g) => { if (g.id !== g0.id) n[g.id] = true; }); setShut(n); write('xs_shut', n); }
      return;
    }
    const here = locate(loc.pathname);
    if (here) { const n = {}; XMARKET_GROUPS.forEach((g) => { if (g.id !== here.groupId) n[g.id] = true; }); setShut(n); write('xs_shut', n); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.pathname, activeSystem]);

  const groups = activeSystem === 'XENTRA' ? XENTRA_GROUPS : activeSystem === 'ZYNQUI' ? ZYNQUI_GROUPS : activeSystem === 'ASTRA' ? astraGroups : XMARKET_GROUPS;
  const ql = q.trim().toLowerCase();
  const shown = groups.map((g) => ({ ...g, items: ql ? g.items.filter((i) => i[1].toLowerCase().includes(ql)) : g.items })).filter((g) => g.items.length);

  const toggleGroup = (id) => {
    let n;
    if (shut[id]) { n = {}; groups.forEach((g) => { if (g.id !== id) n[g.id] = true; }); }
    else { n = { ...shut, [id]: true }; }
    setShut(n); write('xs_shut', n);
  };
  const toggleCollapse = () => { const n = !collapsed; setCollapsed(n); write('xs_collapsed', n); };
  const sw = (sys) => { setActiveSystem(sys); nav('/'); };

  return (
    <>
      <div className={'xs-scrim' + (mobile ? ' show' : '')} onClick={() => setMobile(false)} />
      <aside className={'xs-side' + (collapsed ? ' col' : '') + (mobile ? ' open' : '')} aria-label="Main navigation">
        <div className="xs-brand">
          <div className="xs-logo">X</div>
          <div><b>XADMIN</b><small>{activeSystem}</small></div>
          <button type="button" className="xs-collapse" onClick={toggleCollapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
        <div className="xs-sys" role="tablist" aria-label="System">
          {['XMARKET', 'XENTRA', 'ZYNQUI', 'ASTRA'].map((s) => (
            <button key={s} type="button" role="tab" aria-selected={activeSystem === s} className={activeSystem === s ? 'on' : ''} onClick={() => sw(s)}>{s}</button>
          ))}
        </div>
        <label className="xs-find"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter menu" aria-label="Filter menu" /></label>
        <nav className="xs-nav" key={activeSystem}>
          {shown.map((g, gi) => {
            const isShut = !ql && !!shut[g.id];
            const hasOn = g.items.some(([to]) => (to === '/' ? loc.pathname === '/' : loc.pathname === to || loc.pathname.startsWith(to + '/')));
            return (
              <div key={g.id}>
                {gi > 0 && <div className="xs-gdiv" />}
                {g.label && (
                  <button type="button" className={'xs-ghead' + (isShut ? ' shut' : '')} onClick={() => toggleGroup(g.id)} aria-expanded={!isShut}>
                    {g.label}<ChevronDown size={14} />
                  </button>
                )}
                {!isShut && g.items.map(([to, label, Icon]) => (
                  <NavLink key={to} to={to} end={to === '/' || to === '/booster'} title={collapsed ? label : undefined} className={({ isActive }) => 'xs-item' + (isActive ? ' on' : '')}>
                    <Icon size={17} /><span>{label}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
          {shown.length === 0 && <div style={{ padding: 16, fontSize: 13, color: 'var(--text-dim)' }}>No menu match.</div>}
        </nav>
      </aside>
    </>
  );
}
