import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { api } from '../lib/api';
import { formatDuration, formatKm, formatRideDate } from '../lib/format';
import type { Ride } from '../lib/types';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function monthKey(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function monthLabel(iso: string): string {
  const date = new Date(iso);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function thumb(index: number) {
  if (index % 3 === 1) {
    return <svg viewBox="0 0 52 52"><rect width="52" height="52" fill="#0e1319" /><path d="M6 10h16a7 7 0 0 1 0 14H18a6 6 0 0 0 0 12h22" fill="none" stroke="#2A313B" strokeWidth="3" /><path d="M6 40c10 0 4-12 14-15s8-9 14-11 7-6 12-7" fill="none" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" /></svg>;
  }
  if (index % 3 === 2) {
    return <svg viewBox="0 0 52 52"><rect width="52" height="52" fill="#0e1319" /><path d="M10 44c0-10 8-12 8-20S8 12 16 6" fill="none" stroke="#2A313B" strokeWidth="3" /><path d="M44 8c-6 8-2 12-6 20s-14 8-16 16" fill="none" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" /></svg>;
  }
  return <svg viewBox="0 0 52 52"><rect width="52" height="52" fill="#0e1319" /><path d="M4 44h20a6 6 0 0 0 0-12H14a5 5 0 0 1 0-10h16" fill="none" stroke="#2A313B" strokeWidth="3" /><path d="M7 45c8 0 6-10 14-13s6-8 13-10 6-6 11-8" fill="none" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" /><circle cx="7" cy="45" r="2.4" fill="#EF4444" /></svg>;
}

export default function HistoryPage() {
  const navigate = useNavigate();
  const [rides, setRides] = useState<Ride[]>([]);
  const [tab, setTab] = useState<'all' | 'group'>('all');
  const [error, setError] = useState('');

  useEffect(() => {
    api<Ride[]>('/api/rides').then(setRides).catch((err) => setError(err.message));
  }, []);

  const filtered = useMemo(
    () => (tab === 'group' ? rides.filter((ride) => Boolean(ride.room_id)) : rides),
    [rides, tab],
  );

  const groups = useMemo(() => {
    const map = new Map<string, Ride[]>();
    filtered.forEach((ride) => {
      const key = monthKey(ride.started_at);
      const list = map.get(key) || [];
      list.push(ride);
      map.set(key, list);
    });
    return [...map.values()].sort(
      (a, b) => new Date(b[0].started_at).getTime() - new Date(a[0].started_at).getTime(),
    );
  }, [filtered]);

  return (
    <section className="screen is-active">
      <header className="app-header app-header--plain">
        <div className="app-header__title">
          <h1>Riwayat</h1>
          <p>Touring pribadi dan grup</p>
        </div>
        <button className="icon-btn icon-btn--surface" type="button" aria-label="Filter" onClick={() => setTab(tab === 'all' ? 'group' : 'all')}>
          <Icon name="i-sliders" className="ic ic-20" />
        </button>
      </header>
      <div className="screen__body">
        {error ? <p className="rm-error">{error}</p> : null}

        {groups.length ? groups.map((group, groupIndex) => {
          const meters = group.reduce((sum, ride) => sum + ride.distance_m, 0);
          const seconds = group.reduce((sum, ride) => sum + ride.duration_s, 0);
          return (
            <div key={`${group[0].id}-${groupIndex}`} className={groupIndex ? 'section-gap' : undefined}>
              <div className="card">
                <div className="section-head" style={{ marginBottom: 6 }}>
                  <h2 style={{ fontSize: 13 }}>{monthLabel(group[0].started_at)}</h2>
                  <span className="caption">{group.length} touring</span>
                </div>
                <div className="stats">
                  <div className="stat"><p className="stat__label">Jarak</p><p className="stat__value">{Math.round(meters / 1000)}<small>km</small></p></div>
                  <div className="stat"><p className="stat__label">Waktu</p><p className="stat__value">{formatDuration(seconds)}</p></div>
                  <div className="stat"><p className="stat__label">Touring</p><p className="stat__value">{group.length}<small>kali</small></p></div>
                </div>
              </div>

              {groupIndex === 0 ? (
                <div className="segmented segmented--tabs" style={{ marginTop: 16 }} role="group" aria-label="Filter riwayat">
                  <button type="button" aria-pressed={tab === 'all'} onClick={() => setTab('all')}>Semua</button>
                  <button type="button" aria-pressed={tab === 'group'} onClick={() => setTab('group')}>Grup</button>
                </div>
              ) : null}

              <div style={{ marginTop: groupIndex === 0 ? 12 : 10 }}>
                {group.map((ride, index) => (
                  <button className="ride-card" key={ride.id} type="button" style={{ width: '100%', marginBottom: 8 }} onClick={() => navigate(`/summary/${ride.id}`)}>
                    <span className="thumb">{thumb(index)}</span>
                    <span className="ride-card__body">
                      <b>{ride.room_name}</b>
                      <small>{formatRideDate(ride.started_at)}</small>
                    </span>
                    <span className="ride-card__right">
                      <b>{formatKm(ride.distance_m)}</b>
                      <small>{formatDuration(ride.duration_s)}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        }) : <p className="rm-empty">{tab === 'group' ? 'Belum ada touring grup.' : 'Belum ada riwayat touring.'}</p>}

        <p className="caption" style={{ marginTop: 20, textAlign: 'center' }}>Riwayat lokasi disimpan 90 hari, lalu dihapus otomatis</p>
      </div>
    </section>
  );
}
