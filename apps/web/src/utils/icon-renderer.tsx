import { cn } from '@/utils/cn';

export type IconWeight = 'regular' | 'fill';

/** Renders a Phosphor Web icon from its kebab-case slug, e.g. renderIcon('house'). */
export function renderIcon(name: string, weight: IconWeight = 'regular', className?: string) {
  const weightClass = weight === 'fill' ? 'ph-fill' : 'ph';
  return <i aria-hidden="true" className={cn(weightClass, `ph-${name}`, className)} />;
}
