import { useMemo, useState } from 'react';
import { useEffect } from 'react';
import { Icon } from '../components/Icon';
import { api } from '../lib/api';
import { formatDuration } from '../lib/format';
import type { RouteSummary } from '../lib/types';

function RouteArt({ tall }: { tall?: boolean }) {
  const height = tall ? 104 : 78;
  if (tall) {
    return (
      <svg viewBox="0 0 350 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="350" height="104" fill="#0d1219" />
        <g fill="none" stroke="#1b2734" strokeWidth="1.2">
          <path d="M-10 24c40-12 70 14 110 6s60-26 100-14 80 34 120 18 50-10 70-4" />
          <path d="M-10 52c40-12 70 14 110 6s60-26 100-14 80 34 120 18 50-10 70-4" />
          <path d="M-10 80c40-12 70 14 110 6s60-26 100-14 80 34 120 18 50-10 70-4" />
          <path d="M-10 108c40-12 70 14 110 6s60-26 100-14 80 34 120 18 50-10 70-4" />
        </g>
        <path d="M48 96c34 0 26-26 58-34s30-26 62-30 40-10 64-18" fill="none" stroke="#EF4444" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="48" cy="96" r="3.4" fill="#EF4444" />
        <circle cx="232" cy="14" r="3.4" fill="#EF4444" />
      </svg>
    );
  }
  return (
    <svg viewBox={`0 0 350 ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="350" height={height} fill="#0d1219" />
      <g fill="none" stroke="#1b2734" strokeWidth="1.2">
        <circle cx="60" cy="20" r="28" /><circle cx="60" cy="20" r="46" />
        <circle cx="300" cy="62" r="30" /><circle cx="300" cy="62" r="50" />
      </g>
      <path d="M40 66c30 0 24-22 54-30s52 8 76-6 40-16 62-14 34 2 54-8" fill="none" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function estimate(distanceM?: number | null): string {
  const meters = distanceM || 0;
  const seconds = (meters / 1000 / 32) * 3600;
  return formatDuration(seconds);
}

export default function ExplorePage() {
  const [routes, setRoutes] = useState<RouteSummary[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api<RouteSummary[]>('/api/routes').then(setRoutes).catch((err) => setError(err.message));
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return routes;
    return routes.filter((route) => `${route.name} ${route.region || ''}`.toLowerCase().includes(term));
  }, [routes, query]);

  return (
    <section className="screen is-active">
      <header className="app-header app-header--plain">
        <div className="app-header__title">
          <h1>Jelajahi</h1>
          <p>Rute yang sering dipakai komunitas</p>
        </div>
      </header>
      <div className="screen__body">
        <div className="input-wrap" style={{ marginBottom: 16 }}>
          <Icon name="i-search" />
          <input
            className="input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari rute atau daerah"
            aria-label="Cari rute"
          />
        </div>
        {error ? <p className="rm-error">{error}</p> : null}

        {filtered.length ? (
          <>
            <button className="route-card" type="button">
              <div className="route-card__art">
                <RouteArt tall />
                <span className="route-card__badge badge badge--accent">Populer</span>
              </div>
              <div className="route-card__body">
                <b>{filtered[0].name} <span>{((filtered[0].distance_m || 0) / 1000).toFixed(1).replace('.', ',')} km</span></b>
                <div className="route-card__meta">
                  <span><Icon name="i-clock" />{estimate(filtered[0].distance_m)}</span>
                  <span><Icon name="i-mountain" />{filtered[0].elevation_m?.toLocaleString('id-ID') || 0} m</span>
                  <span><Icon name="i-users" />{filtered[0].popularity || 0} touring</span>
                </div>
              </div>
            </button>

            {filtered.length > 1 ? (
              <div className="section-gap">
                <div className="section-head"><h2>Rute lain</h2><span className="caption">{Math.max(0, filtered.length - 1)} rute</span></div>
                {filtered.slice(1).map((route) => (
                  <button className="route-card" key={route.id} type="button" style={{ marginBottom: 10 }}>
                    <div className="route-card__art" style={{ height: 78 }}><RouteArt /></div>
                    <div className="route-card__body">
                      <b>{route.name} <span>{((route.distance_m || 0) / 1000).toFixed(1).replace('.', ',')} km</span></b>
                      <div className="route-card__meta">
                        <span><Icon name="i-clock" />{estimate(route.distance_m)}</span>
                        <span><Icon name="i-mountain" />{route.elevation_m?.toLocaleString('id-ID') || 0} m</span>
                        {route.one_way ? <span><Icon name="i-route" />1 arah</span> : null}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <p className="rm-empty">{query ? 'Rute tidak ditemukan.' : 'Belum ada rute komunitas.'}</p>
        )}

        <div className="section-gap">
          <div className="section-head"><h2>Komunitas</h2><span className="badge badge--outline">Segera hadir</span></div>
          <div className="notice">
            <Icon name="i-users" />
            <div>Temukan komunitas dan event touring terbuka · fitur ini belum termasuk dalam MVP</div>
          </div>
        </div>
      </div>
    </section>
  );
}
