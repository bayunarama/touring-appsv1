import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import env from '@/config/env';
import { ALL_MENUS } from '@/config/menu';

export function usePageTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    const menu = ALL_MENUS().find((item) => item.path === pathname);
    document.title = menu ? `${menu.seo.title} · ${env.app.name}` : env.app.name;
  }, [pathname]);
}
