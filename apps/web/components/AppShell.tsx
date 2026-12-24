import Link from 'next/link';
import { Activity, ArrowUpRight, Boxes, Braces, CircleHelp, Command, Compass, Database, Gauge, Search, Settings2, ShieldCheck, Waypoints, Waves } from 'lucide-react';

const nav = [
  { label: 'WORKSPACE', items: [{ href: '/', label: 'Search playground', icon: Search }, { href: '/websets', label: 'Websets', icon: Boxes }, { href: '/monitors', label: 'Monitors', icon: Activity }] },
  { label: 'DEVELOPER', items: [{ href: '/console', label: 'API console', icon: Braces }, { href: '/console#usage', label: 'Usage & limits', icon: Gauge }] },
];

export function AppShell({ children, active = '/' }: { children: React.ReactNode; active?: string }) {
  const title = active === '/websets' ? 'Websets' : active === '/monitors' ? 'Monitors' : active === '/console' ? 'API console' : 'Search playground';
  return <div className="app-frame">
    <aside className="sidebar">
      <Link href="/" className="brand" aria-label="NILE home"><span className="brand-mark"><Waves size={21} strokeWidth={2.3}/></span><span className="brand-word">NILE<span className="brand-dot">.</span><small>SEARCH INTELLIGENCE</small></span></Link>
      <div className="workspace-switch"><span className="workspace-avatar">S</span><span className="workspace-name">Saurabh’s workspace<small>Free workspace</small></span><Settings2 size={15} className="subtle-icon"/></div>
      {nav.map((group) => <div className="nav-group" key={group.label}><div className="nav-label">{group.label}</div>{group.items.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`nav-item ${active === href ? 'active' : ''}`}><Icon size={17} strokeWidth={1.8}/><span>{label}</span>{label === 'Search playground' && <span className="nav-live"/>}</Link>)}</div>)}
      <div className="sidebar-bottom"><div className="free-card"><div className="free-card-head"><span className="status-dot"/> DEMO MODE <span className="free-pill">$0</span></div><div className="free-card-copy">No paid APIs connected. Search stays usable on the local index.</div><div className="free-card-meter"><i/></div><div className="free-card-foot"><span>Monthly spend cap</span><b>$0.00</b></div></div><Link href="/console#docs" className="nav-item secondary"><CircleHelp size={16}/> Help & API docs <ArrowUpRight size={14}/></Link><div className="profile-row"><div className="profile-avatar">SP</div><div><b>Saurabh Pandey</b><small>Personal account</small></div><Command size={16} className="subtle-icon"/></div></div>
    </aside>
    <main className="main-area"><header className="topbar"><div className="breadcrumbs"><span>Workspace</span><span className="crumb-sep">/</span><b>{title}</b></div><div className="topbar-actions"><span className="topbar-status"><span className="status-dot"/> All systems operational</span><button className="icon-button" title="Data sources"><Database size={17}/></button><div className="topbar-avatar">SP</div></div></header><div className="page-content">{children}</div></main>
  </div>;
}
