import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, MessageCircle, LayoutGrid, Star, Menu } from 'lucide-react';
import { useAdminContext } from '../context/AdminContext';

const TABS = [['XMARKET', 'Market', Store], ['XENTRA', 'Xentra', MessageCircle], ['ZYNQUI', 'Zynqui', LayoutGrid], ['ASTRA', 'Astra', Star]];

export default function BottomTabs() {
  const { activeSystem, setActiveSystem } = useAdminContext();
  const nav = useNavigate();
  return (
    <nav className="xb-tabs" aria-label="Systems">
      {TABS.map(([sys, label, Icon]) => (
        <button key={sys} type="button" className={'xb-tab' + (activeSystem === sys ? ' on' : '')} aria-current={activeSystem === sys ? 'page' : undefined} onClick={() => { setActiveSystem(sys); nav('/'); }}>
          <Icon size={20} /><span>{label}</span>
        </button>
      ))}
      <button type="button" className="xb-tab" onClick={() => window.dispatchEvent(new Event('xs:menu'))} aria-label="Open menu">
        <Menu size={20} /><span>Menu</span>
      </button>
    </nav>
  );
}
