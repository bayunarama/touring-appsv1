import { useLocation, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Icon } from './Icon';

const TABS = [
  { to: '/', label: 'Home', icon: 'i-home' },
  { to: '/groups', label: 'Grup', icon: 'i-users' },
  { to: '/explore', label: 'Jelajahi', icon: 'i-compass' },
  { to: '/history', label: 'Riwayat', icon: 'i-clock' },
  { to: '/profile', label: 'Profil', icon: 'i-user' },
];

export function TabBar({ active }: { active: string }) {
  const navigate = useNavigate();
  return (
    <nav className="tabbar" aria-label="Navigasi utama">
      {TABS.map((tab) => {
        const current = tab.to === '/' ? active === '/' : active.startsWith(tab.to);
        return (
          <button
            key={tab.to}
            type="button"
            className="tab"
            aria-current={current}
            onClick={() => navigate(tab.to)}
          >
            <Icon name={tab.icon} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function AppShell({ active, children }: { active: string; children: ReactNode }) {
  return (
    <div className="rm-app">
      <div className="rm-page">{children}</div>
      <TabBar active={active} />
    </div>
  );
}

export function ScreenShell({ children }: { children: ReactNode }) {
  return (
    <div className="rm-app">
      <div className="rm-page">{children}</div>
    </div>
  );
}

export function useActivePath(): string {
  return useLocation().pathname;
}
