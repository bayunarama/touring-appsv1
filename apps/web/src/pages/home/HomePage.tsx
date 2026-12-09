import { BackendStatus } from '@/features/system/status';

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-body-sm text-text-secondary">Selamat datang di</p>
        <h1 className="font-display text-h1 font-semibold">RideTogether</h1>
      </header>
      <BackendStatus />
    </div>
  );
}
