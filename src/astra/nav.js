import { LayoutDashboard, Database, Network, Terminal, Activity, ScrollText, Search, Download, KeyRound, HardDrive } from 'lucide-react';

const HIDE = /^(adm_|admin_|audit_log$)/;

export const ASTRA_GROUPS = [
  { id: 'as-overview', label: 'Overview', items: [['/', 'Dashboard', LayoutDashboard]] },
  { id: 'as-system', label: 'Data and System', items: [
    ['/schema', 'Schema', Network], ['/sql', 'SQL editor', Terminal], ['/health', 'Health', Activity], ['/backup', 'Backup', HardDrive],
    ['/audit', 'Audit log', ScrollText], ['/audit-search', 'Audit search', Search], ['/audit-export', 'Audit export', Download],
    ['/admin-sessions', 'Admin sessions', KeyRound]] },
];

// One sidebar entry per app table, built from adm_tables at runtime.
export function buildAstraGroups(tables) {
  const app = (Array.isArray(tables) ? tables : []).filter((t) => t && t.name && !HIDE.test(t.name));
  if (!app.length) return ASTRA_GROUPS;
  const tabs = { id: 'as-tables', label: 'Tables', items: app.map((t) => ['/db/' + encodeURIComponent(t.name), t.name, Database]) };
  return [ASTRA_GROUPS[0], tabs, ASTRA_GROUPS[1]];
}
