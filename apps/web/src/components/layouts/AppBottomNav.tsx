import { NavLink } from 'react-router-dom';

import { APP_MENU } from '@/config/menu';
import { cn } from '@/utils/cn';
import { renderIcon } from '@/utils/icon-renderer';

export default function AppBottomNav() {
  const items = APP_MENU.filter((item) => item.show && item.enabled);

  return (
    <nav
      aria-label="Navigasi utama"
      className="shrink-0 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid h-16 grid-cols-5">
        {items.map((item) => (
          <li key={item.id}>
            <NavLink
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                cn(
                  'flex h-full min-h-12 flex-col items-center justify-center gap-1 text-caption font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-text-tertiary hover:text-text-secondary',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {renderIcon(
                    item.icon,
                    isActive ? item.additional.iconStyleActive : item.additional.iconStyle,
                    'text-[22px]',
                  )}
                  <span>{item.display}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
