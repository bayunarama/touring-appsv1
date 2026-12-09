const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatRideDate(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  if (date.toDateString() === now.toDateString()) return `Hari ini, ${time}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${time}`;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return `${hours ? `${hours}j ` : ''}${minutes}m`;
}

export function formatKm(meters?: number | null): string {
  return `${((meters || 0) / 1000).toFixed(1).replace('.', ',')} km`;
}

export function formatRoomCode(code?: string | null): string {
  const value = String(code || '').toUpperCase();
  return value.length === 6 ? `${value.slice(0, 2)}-${value.slice(2)}` : value;
}

export function todayLabel(): string {
  const now = new Date();
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return `${days[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
}
