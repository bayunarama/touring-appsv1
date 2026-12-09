import { Outlet } from 'react-router-dom';

import AppBottomNav from '@/components/layouts/AppBottomNav';
import PerfectScrollArea from '@/components/wrappers/PerfectScrollArea';
import { usePageTitle } from '@/hooks/usePageTitle';

/** Mobile shell: scrollable main column above a fixed-height bottom tab bar (no overlap). */
export default function AppLayout() {
  usePageTitle();

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-background">
      <div className="relative min-h-0 flex-1">
        <PerfectScrollArea className="h-full max-h-full">
          <main className="px-5 pb-6 pt-[max(env(safe-area-inset-top),16px)]">
            <Outlet />
          </main>
        </PerfectScrollArea>
      </div>
      <AppBottomNav />
    </div>
  );
}
