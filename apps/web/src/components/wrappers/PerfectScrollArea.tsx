import { forwardRef, type ReactNode } from 'react';
import PerfectScrollbar, { type ScrollBarProps } from 'react-perfect-scrollbar';

import { cn } from '@/utils/cn';

interface PerfectScrollAreaProps {
  children: ReactNode;
  className?: string;
  options?: ScrollBarProps['options'];
}

/** Bounded scroll region themed via styles/components.css. Parent needs `min-h-0` in a flex chain. */
const PerfectScrollArea = forwardRef<PerfectScrollbar, PerfectScrollAreaProps>(
  ({ children, className, options }, ref) => (
    <PerfectScrollbar
      ref={ref}
      className={cn('perfect-scroll-area', className)}
      options={{ wheelPropagation: false, ...options }}
    >
      {children}
    </PerfectScrollbar>
  ),
);

PerfectScrollArea.displayName = 'PerfectScrollArea';

export default PerfectScrollArea;
