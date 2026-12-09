import { useBackendHealth } from '@/features/system/status/hooks/useBackendHealth';
import { cn } from '@/utils/cn';
import { renderIcon } from '@/utils/icon-renderer';

/** Shows whether the web app can reach the API (status is never colour-only: icon + word). */
export default function BackendStatus() {
  const { data, isLoading, isError } = useBackendHealth();

  const state = isLoading
    ? { label: 'Memeriksa server…', icon: 'circle-notch', tone: 'text-text-secondary bg-surface-elevated' }
    : isError
      ? { label: 'Server tidak terhubung', icon: 'warning-circle', tone: 'text-danger bg-danger-soft' }
      : { label: 'Server terhubung', icon: 'check-circle', tone: 'text-success bg-success-soft' };

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-h3 font-semibold">Status sistem</h2>
        <span
          role="status"
          className={cn('inline-flex h-6 items-center gap-1 rounded-pill px-2 text-caption font-semibold', state.tone)}
        >
          {renderIcon(state.icon, 'regular', cn('text-[12px]', isLoading && 'animate-spin'))}
          {state.label}
        </span>
      </div>
      {data && (
        <dl className="mt-3 grid grid-cols-2 gap-y-1 text-body-sm">
          <dt className="text-text-secondary">API</dt>
          <dd className="text-right">{data.app}</dd>
          <dt className="text-text-secondary">Environment</dt>
          <dd className="text-right">{data.env}</dd>
          <dt className="text-text-secondary">Supabase</dt>
          <dd className="text-right">{data.supabase_configured ? 'Terkonfigurasi' : 'Belum diatur'}</dd>
        </dl>
      )}
    </section>
  );
}
