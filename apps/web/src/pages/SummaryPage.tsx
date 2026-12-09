import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { api } from '../lib/api';
import { formatDuration, formatKm, formatRideDate } from '../lib/format';
import type { Ride, RoomDetails } from '../lib/types';

export default function SummaryPage() {
  const { rideId } = useParams<{ rideId: string }>();
  const navigate = useNavigate();
  const [ride, setRide] = useState<Ride | null>(null);
  const [points, setPoints] = useState<RoomDetails['points']>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Ride[]>('/api/rides')
      .then((rides) => {
        const found = rides.find((item) => item.id === rideId) || null;
        setRide(found);
        if (found?.room_id) {
          api<RoomDetails>(`/api/rooms/${found.room_id}`)
            .then((details) => setPoints(details.points))
            .catch(() => undefined);
        }
      })
      .catch((err) => setError(err.message));
  }, [rideId]);

  async function share() {
    if (!ride) return;
    const text = `${ride.room_name} · ${formatKm(ride.distance_m)} · ${formatDuration(ride.duration_s)}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Ringkasan touring', text });
      else await navigator.clipboard.writeText(text);
    } catch {
      /* cancelled */
    }
  }

  if (!ride) return <div className="rm-loading">{error || 'Memuat ringkasan…'}</div>;

  const moving = ride.moving_s || ride.duration_s;
  const stopped = Math.max(0, ride.duration_s - moving);
  const avg = ride.avg_speed_kmh || (ride.duration_s ? (ride.distance_m / 1000) / (ride.duration_s / 3600) : 0);

  return (
    <section className="screen is-active">
      <header className="app-header">
        <button className="icon-btn" type="button" aria-label="Kembali" onClick={() => navigate(-1)}>
          <Icon name="i-back" className="ic ic-20" />
        </button>
        <div className="app-header__title">
          <h1>Touring selesai</h1>
          <p>{formatRideDate(ride.started_at)} · {ride.room_name}</p>
        </div>
        <button className="icon-btn" type="button" aria-label="Bagikan ringkasan" onClick={() => void share()}>
          <Icon name="i-share" className="ic ic-20" />
        </button>
      </header>
      <div className="screen__body">
        <div className="summary-route">
          <div className="map-canvas map-canvas--summary" aria-hidden="true" />
          <div className="map-fallback">
            <svg viewBox="0 0 390 172" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <rect width="390" height="172" fill="#0c1015" />
              <g stroke="#1d252f" strokeWidth="7" fill="none" strokeLinecap="round">
                <path d="M-10 40 C 80 60, 140 30, 220 46 S 330 76, 400 52" />
                <path d="M-10 132 C 90 120, 160 146, 250 126 S 350 100, 400 112" />
                <path d="M96 -10 C 102 50, 150 90, 164 180" />
              </g>
              <g stroke="#161d26" strokeWidth="2.5">
                <path d="M-10 86 L400 74" />
                <path d="M40 -10 L52 180" />
                <path d="M300 -10 L318 180" />
                <path d="M250 0 L262 172" />
              </g>
              <path d="M38 150 C 70 128 84 98 116 88 S 166 92 188 74 S 236 34 268 32 S 316 44 344 26" stroke="#EF4444" strokeWidth="12" fill="none" opacity=".14" strokeLinecap="round" />
              <path d="M38 150 C 70 128 84 98 116 88 S 166 92 188 74 S 236 34 268 32 S 316 44 344 26" stroke="#EF4444" strokeWidth="3.2" fill="none" strokeLinecap="round" />
              <circle cx="38" cy="150" r="4" fill="#EF4444" stroke="#0c1015" strokeWidth="2" />
              <circle cx="344" cy="26" r="4.5" fill="#EF4444" stroke="#0c1015" strokeWidth="2" />
            </svg>
          </div>
          <span className="summary-route__tag"><Icon name="i-route" />Rute tercatat</span>
          <div className="summary-route__stats">
            <div className="summary-route__stat"><dt>Jarak</dt><dd>{formatKm(ride.distance_m)}</dd></div>
            <div className="summary-route__stat"><dt>Waktu</dt><dd>{formatDuration(ride.duration_s)}</dd></div>
            <div className="summary-route__stat"><dt>Touring</dt><dd>1 sesi</dd></div>
          </div>
        </div>

        <div className="section-gap">
          <div className="section-head"><h2>Statistik</h2></div>
          <dl className="metric-grid">
            <div className="metric"><dt>Jarak total</dt><dd>{((ride.distance_m || 0) / 1000).toFixed(1).replace('.', ',')}<small>km</small></dd></div>
            <div className="metric"><dt>Durasi</dt><dd>{formatDuration(ride.duration_s)}</dd></div>
            <div className="metric"><dt>Waktu bergerak</dt><dd>{formatDuration(moving)}</dd></div>
            <div className="metric"><dt>Rata-rata</dt><dd>{Math.round(avg)}<small>km/j</small></dd></div>
            <div className="metric"><dt>Kecepatan maks</dt><dd>{ride.max_speed_kmh ? Math.round(ride.max_speed_kmh) : '—'}<small>{ride.max_speed_kmh ? 'km/j' : ''}</small></dd></div>
            <div className="metric"><dt>Berhenti</dt><dd>{formatDuration(stopped)}</dd></div>
          </dl>
        </div>

        <div className="section-gap">
          <div className="section-head"><h2>Grup</h2></div>
          <div className="card">
            <div className="group-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <span className="avatar avatar--self">R</span>
                <div style={{ minWidth: 0 }}>
                  <b style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>{ride.room_name}</b>
                  <small style={{ display: 'block', fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>Ringkasan tersimpan di riwayat</small>
                </div>
              </div>
              <div className="group-row__body" style={{ textAlign: 'right' }}>
                <b>{formatKm(ride.distance_m)}</b>
                <small>{formatDuration(ride.duration_s)}</small>
              </div>
            </div>
          </div>
        </div>

        {points.length ? (
          <div className="section-gap">
            <div className="section-head">
              <h2>Race point</h2>
              <span className="badge">{points.length} titik</span>
            </div>
            <div className="route-chips">
              {points.map((point, index) => (
                <span className="route-chip" key={point.id}><b>{index + 1}</b><span>{point.name}</span></span>
              ))}
            </div>
          </div>
        ) : null}

        <div className="section-gap">
          <div className="section-head"><h2>Kejadian</h2></div>
          <div className="card" style={{ padding: '4px 16px' }}>
            <div className="list">
              <div className="list-row" style={{ cursor: 'default' }}>
                <span className="avatar avatar--sm avatar--self">R</span>
                <div className="list-row__body">
                  <div className="list-row__title">Touring tersimpan</div>
                  <div className="list-row__meta">Rute dan statistik sudah masuk ke riwayat</div>
                </div>
                <span className="badge badge--ok">Selesai</span>
              </div>
            </div>
          </div>
        </div>

        <div className="notice" style={{ marginTop: 14 }}>
          <Icon name="i-clock" />
          <div>Riwayat lokasi disimpan 90 hari, lalu dihapus otomatis</div>
        </div>
      </div>
      <div className="footer-dock">
        <button className="btn btn--primary" type="button" onClick={() => void share()}>
          <Icon name="i-share" />Bagikan ringkasan
        </button>
        <button className="btn btn--ghost" type="button" onClick={() => navigate('/')}>Selesai</button>
      </div>
    </section>
  );
}
