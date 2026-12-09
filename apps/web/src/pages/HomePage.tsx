import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDuration, formatKm, formatRideDate, todayLabel } from '../lib/format';
import type { HomeResponse, Room } from '../lib/types';

interface ActiveRide {
  id: string;
  room_id: string;
  started_at?: string;
  status?: string;
}

function clock(total: number): string {
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export default function HomePage() {
  const { me } = useAuth();
  const navigate = useNavigate();
  const [home, setHome] = useState<HomeResponse | null>(null);
  const [active, setActive] = useState<{ room: Room; ride: ActiveRide | null } | null>(null);
  const [error, setError] = useState('');
  const [geo, setGeo] = useState<'unknown' | 'granted' | 'prompt' | 'denied'>('unknown');
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    api<HomeResponse>('/api/home').then(setHome).catch((err) => setError(err.message));
    api<Room[]>('/api/rooms')
      .then(async (rooms) => {
        const room = rooms.find((item) => item.status === 'active');
        if (!room) return;
        const ride = await api<ActiveRide>(`/api/rooms/${room.id}/ride`).catch(() => null);
        setActive({ room, ride: ride && ride.id ? ride : null });
      })
      .catch(() => undefined);

    if (!navigator.geolocation) {
      setGeo('denied');
      return;
    }
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((status) => {
          setGeo(status.state as typeof geo);
          status.onchange = () => setGeo(status.state as typeof geo);
        })
        .catch(() => setGeo('prompt'));
    } else {
      setGeo('prompt');
    }
  }, []);

  useEffect(() => {
    if (!active?.ride?.started_at) return;
    const started = new Date(active.ride.started_at).getTime();
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - started) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  const month = home?.month;
  const initial = (me?.profile.name || 'R').trim().charAt(0).toUpperCase();
  const name = me?.profile.name || 'Rider';

  function enableLocation() {
    navigate('/permissions');
  }

  return (
    <section className="screen is-active">
      <div className="screen__body">
        <header className="home-head">
          <div>
            <p className="home-head__date">{todayLabel()} · Bandung</p>
            <h1>Touring hari ini</h1>
          </div>
          <div className="home-head__actions">
            <button className="icon-btn" type="button" aria-label="Notifikasi" style={{ position: 'relative' }}>
              <Icon name="i-bell" className="ic ic-20" />
              <span className="dot dot--accent" style={{ position: 'absolute', top: 12, right: 12, boxShadow: '0 0 0 2px var(--bg)' }} />
            </button>
            <button className="avatar avatar--sm avatar--self" type="button" aria-label="Profil" onClick={() => navigate('/profile')}>
              {initial}
            </button>
          </div>
        </header>

        {error ? <p className="rm-error">{error}</p> : null}

        {geo === 'denied' || geo === 'prompt' ? (
          <div className="perm-banner">
            <Icon name="i-warning" />
            <div className="perm-banner__body">
              <b>Lokasi belum aktif</b>
              Aktifkan agar grup bisa melihat posisimu
            </div>
            <button type="button" onClick={enableLocation}>Aktifkan</button>
          </div>
        ) : null}

        {active ? (
          <button
            className="ride-live"
            type="button"
            onClick={() => navigate(active.ride ? `/map/${active.room.id}?ride=${active.ride.id}` : `/lobby/${active.room.id}`)}
          >
            <span className="ride-live__top">
              <span className="ride-live__live"><span className="dot dot--accent dot--live" />Touring aktif</span>
              <span className="ride-live__time">{clock(elapsed)}</span>
            </span>
            <span className="ride-live__title">
              <b>{active.room.name}</b>
              <span>Lokasi grup dibagikan langsung</span>
            </span>
            <span className="ride-live__foot">
              <span className="ride-live__members">
                <span className="avatar avatar--sm avatar--self">{initial}</span>
                <span style={{ marginLeft: 6 }}>Lokasi aktif</span>
              </span>
              <span className="btn btn--sm btn--quiet">Buka peta</span>
            </span>
          </button>
        ) : null}

        <button className="cta-ride" type="button" onClick={() => navigate('/create')} style={active ? undefined : { marginTop: 16 }}>
          <span className="cta-ride__watermark">
            <svg viewBox="0 0 120 120" fill="none" stroke="#170406" strokeWidth="7" strokeLinecap="round">
              <path d="M18 96c26 0 16-30 36-38s14-24 34-28" />
              <circle cx="18" cy="96" r="7" fill="#170406" stroke="none" />
              <circle cx="88" cy="30" r="7" fill="#170406" stroke="none" />
            </svg>
          </span>
          <span className="cta-ride__go"><Icon name="i-arrow-up-right" className="ic ic-20" /></span>
          <span className="cta-ride__kicker"><Icon name="i-route" />Touring baru</span>
          <span className="cta-ride__title">Mulai touring</span>
          <span className="cta-ride__sub">Buat room, undang grup, berangkat bareng</span>
        </button>

        <div className="quick-actions">
          <button className="quick" type="button" onClick={() => navigate('/create')}>
            <span className="quick__icon"><Icon name="i-plus" /></span>
            <span><b>Buat room</b><small>Atur grup &amp; deteksi</small></span>
          </button>
          <button className="quick" type="button" onClick={() => navigate('/join')}>
            <span className="quick__icon"><Icon name="i-link" /></span>
            <span><b>Gabung room</b><small>Pakai kode undangan</small></span>
          </button>
        </div>

        <div className="section-gap">
          <div className="section-head">
            <h2>Bulan ini</h2>
            <button type="button" onClick={() => navigate('/history')}>Lihat riwayat</button>
          </div>
          <div className="card">
            <div className="stats">
              <div className="stat">
                <p className="stat__label">Touring</p>
                <p className="stat__value">{month?.tours ?? 0}<small>kali</small></p>
              </div>
              <div className="stat">
                <p className="stat__label">Jarak</p>
                <p className="stat__value">{Math.round(month?.distance_km ?? 0)}<small>km</small></p>
              </div>
              <div className="stat">
                <p className="stat__label">Waktu</p>
                <p className="stat__value">
                  {Math.floor((month?.seconds ?? 0) / 3600) ? <>{Math.floor((month?.seconds ?? 0) / 3600)}<small>j</small> </> : null}
                  {Math.floor(((month?.seconds ?? 0) % 3600) / 60)}<small>m</small>
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="section-gap">
          <div className="section-head">
            <h2>Touring terakhir</h2>
            <button type="button" onClick={() => navigate('/history')}>Semua</button>
          </div>
          {home?.recent?.length ? home.recent.slice(0, 3).map((ride) => (
            <button className="ride-card" key={ride.id} type="button" onClick={() => navigate(`/summary/${ride.id}`)}>
              <span className="thumb">
                <svg viewBox="0 0 52 52"><rect width="52" height="52" fill="#0e1319" /><path d="M4 44h20a6 6 0 0 0 0-12H14a5 5 0 0 1 0-10h16" fill="none" stroke="#2A313B" strokeWidth="3" /><path d="M7 45c8 0 6-10 14-13s6-8 13-10 6-6 11-8" fill="none" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" /><circle cx="7" cy="45" r="2.4" fill="#EF4444" /></svg>
              </span>
              <span className="ride-card__body">
                <b>{ride.room_name}</b>
                <small>{formatRideDate(ride.started_at)}</small>
              </span>
              <span className="ride-card__right">
                <b>{formatKm(ride.distance_m)}</b>
                <small>{formatDuration(ride.duration_s)}</small>
              </span>
            </button>
          )) : <p className="rm-empty">Belum ada touring. Mulai room pertamamu.</p>}
        </div>

        <p className="caption" style={{ marginTop: 18, textAlign: 'center' }}>Halo {name.split(' ')[0]} · tetap satu grup di jalan</p>
      </div>
    </section>
  );
}
