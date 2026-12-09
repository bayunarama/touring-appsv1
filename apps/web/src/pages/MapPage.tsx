import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import mapboxgl, { type GeoJSONSource } from 'mapbox-gl';
import { Icon } from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { config } from '../lib/config';
import { formatKm } from '../lib/format';
import { supabase } from '../lib/supabase';
import type { RoomDetails, UserSettings } from '../lib/types';

interface ActiveRide {
  id: string;
  started_at?: string;
  status?: string;
}

interface Rider {
  id: string;
  name: string;
  lng: number;
  lat: number;
  updated: number;
  self?: boolean;
}

function haversine(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a[1] * Math.PI) / 180) * Math.cos((b[1] * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

function formatClock(total: number): string {
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function age(updated: number): string {
  const seconds = Math.max(0, Math.round((Date.now() - updated) / 1000));
  if (seconds < 5) return 'sekarang';
  if (seconds < 60) return `${seconds} dtk lalu`;
  return `${Math.round(seconds / 60)} mnt lalu`;
}

function markerElement(label: string, initial: string, self = false, warn = false): HTMLDivElement {
  const el = document.createElement('div');
  el.className = `marker${self ? ' marker--self' : warn ? ' marker--warn' : ''}`;
  el.innerHTML = self
    ? '<span class="marker__pin marker__pin--nav"><svg class="ic ic-20 ic--fill"><use href="#i-nav-arrow"/></svg></span><span class="marker__label">Kamu</span>'
    : `<span class="marker__pin">${initial}</span>${warn ? '<span class="marker__flag"><svg class="ic"><use href="#i-warning"/></svg></span>' : ''}<span class="marker__label">${label}</span>`;
  return el;
}

export default function MapPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const [search] = useSearchParams();
  const rideId = search.get('ride');
  const navigate = useNavigate();
  const { session } = useAuth();

  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const mapReady = useRef(false);
  const selfMarker = useRef<mapboxgl.Marker | null>(null);
  const remoteMarkers = useRef(new Map<string, mapboxgl.Marker>());
  const watchId = useRef<number | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const distanceRef = useRef(0);
  const maxSpeedRef = useRef(0);
  const lastPos = useRef<[number, number] | null>(null);
  const routeOrigin = useRef<[number, number] | null>(null);
  const routeAt = useRef(0);
  const startedAt = useRef(Date.now());

  const [details, setDetails] = useState<RoomDetails | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [distance, setDistance] = useState(0);
  const [direct, setDirect] = useState(0);
  const [riders, setRiders] = useState<Record<string, Rider>>({});
  const [selfPos, setSelfPos] = useState<[number, number] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [alertDistance, setAlertDistance] = useState(2000);
  const [voice, setVoice] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [sosSent, setSosSent] = useState(false);

  useEffect(() => {
    if (!roomId) return;
    api<RoomDetails>(`/api/rooms/${roomId}`).then(setDetails).catch((err) => setError(err.message));
    api<UserSettings>('/api/settings')
      .then((settings) => { if (settings.alert_distance_m) setAlertDistance(settings.alert_distance_m); })
      .catch(() => undefined);
    if (rideId) {
      api<ActiveRide>(`/api/rooms/${roomId}/ride`)
        .then((ride) => {
          if (ride?.started_at) startedAt.current = new Date(ride.started_at).getTime();
        })
        .catch(() => undefined);
    }
  }, [roomId, rideId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - startedAt.current) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!details || !mapContainer.current || !config.mapboxToken) return;
    mapboxgl.accessToken = config.mapboxToken;
    const point = details.points[0];
    const center: [number, number] = point ? [point.lng, point.lat] : [107.61, -6.83];
    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center,
      zoom: 12,
      attributionControl: false,
    });
    mapRef.current = map;
    mapReady.current = false;

    map.on('load', () => {
      map.addSource('rm-route', {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [] } },
      });
      map.addLayer({
        id: 'rm-route-glow', type: 'line', source: 'rm-route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#EF4444', 'line-width': 14, 'line-opacity': 0.16, 'line-blur': 6 },
      });
      map.addLayer({
        id: 'rm-route', type: 'line', source: 'rm-route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#EF4444', 'line-width': 4, 'line-opacity': 0.95 },
      });

      details.points.forEach((racePoint, index) => {
        const el = document.createElement('div');
        el.className = 'race-marker';
        el.innerHTML = `<span class="race-marker__pin">${index + 1}</span><span class="race-marker__label">${racePoint.name}</span>`;
        new mapboxgl.Marker({ element: el }).setLngLat([racePoint.lng, racePoint.lat]).addTo(map);
      });

      mapReady.current = true;
      const start = lastPos.current || center;
      if (lastPos.current && !selfMarker.current) {
        selfMarker.current = new mapboxgl.Marker({ element: markerElement('Kamu', 'K', true) })
          .setLngLat(start)
          .addTo(map);
      }
      if (point) void drawRoute(map, start, [point.lng, point.lat]);
    });

    return () => {
      remoteMarkers.current.forEach((marker) => marker.remove());
      remoteMarkers.current.clear();
      selfMarker.current?.remove();
      selfMarker.current = null;
      mapReady.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, [details]);

  async function drawRoute(map: mapboxgl.Map, origin: [number, number], destination: [number, number]) {
    if (!config.mapboxToken) return;
    try {
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${origin[0]},${origin[1]};${destination[0]},${destination[1]}?geometries=geojson&overview=full&steps=true&access_token=${config.mapboxToken}`;
      const response = await fetch(url);
      const data = await response.json();
      const coordinates = data.routes?.[0]?.geometry?.coordinates as [number, number][] | undefined;
      if (!coordinates?.length) return;
      const source = map.getSource('rm-route') as GeoJSONSource | undefined;
      source?.setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } });
      if (haversine(origin, destination) > 3000) {
        const bounds = new mapboxgl.LngLatBounds();
        coordinates.forEach((coordinate) => bounds.extend(coordinate));
        map.fitBounds(bounds, { padding: { top: 190, bottom: 210, left: 70, right: 70 }, duration: 700 });
      }
    } catch {
      /* keep the previous route */
    }
  }

  useEffect(() => {
    if (!details || !session?.user) return;
    const user = session.user;
    const channel = supabase.channel(`ride:${details.room.code}`, {
      config: { broadcast: { self: false }, presence: { key: user.id } },
    });
    channelRef.current = channel;

    channel.on('broadcast', { event: 'position' }, (message) => {
      const payload = message.payload as { user_id: string; name: string; lng: number; lat: number; ts?: number };
      if (!payload || payload.user_id === user.id) return;
      const self = lastPos.current;
      const warn = Boolean(self && haversine(self, [payload.lng, payload.lat]) > alertDistance);
      setRiders((current) => ({
        ...current,
        [payload.user_id]: {
          id: payload.user_id,
          name: payload.name || 'Rider',
          lng: payload.lng,
          lat: payload.lat,
          updated: payload.ts || Date.now(),
        },
      }));
      if (!mapRef.current || !mapReady.current) return;
      let marker = remoteMarkers.current.get(payload.user_id);
      if (!marker) {
        marker = new mapboxgl.Marker({
          element: markerElement(payload.name || 'Rider', String(payload.name || 'R').charAt(0).toUpperCase(), false, warn),
        })
          .setLngLat([payload.lng, payload.lat])
          .addTo(mapRef.current);
        remoteMarkers.current.set(payload.user_id, marker);
      } else {
        marker.setLngLat([payload.lng, payload.lat]);
      }
    });

    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      setRiders((current) => {
        const next = { ...current };
        Object.entries(state).forEach(([key, entries]) => {
          const entry = (entries as Array<{ name?: string }>)[0];
          if (!next[key] && entry) {
            const existing = next[key];
            next[key] = existing || {
              id: key,
              name: entry.name || 'Rider',
              lng: 0,
              lat: 0,
              updated: Date.now(),
            };
          }
        });
        return next;
      });
    });

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void channel.track({ name: (user.user_metadata?.name as string) || user.email, at: Date.now() });
      }
    });

    return () => {
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [details, session, alertDistance]);

  useEffect(() => {
    if (!details || !session?.user) return;
    if (!navigator.geolocation) {
      setError('Geolocation tidak didukung browser ini');
      return;
    }
    const user = session.user;
    const point = details.points[0];
    let lastSent = 0;

    const send = (position: GeolocationPosition) => {
      const next: [number, number] = [position.coords.longitude, position.coords.latitude];
      if (lastPos.current) {
        const step = haversine(lastPos.current, next);
        if (step > 2 && step < 500) distanceRef.current += step;
      }
      lastPos.current = next;
      setSelfPos(next);
      if (position.coords.speed && position.coords.speed > 0) {
        maxSpeedRef.current = Math.max(maxSpeedRef.current, position.coords.speed * 3.6);
      }
      setDistance(distanceRef.current);
      setDirect(point ? haversine(next, [point.lng, point.lat]) : 0);
      setRiders((current) => ({
        ...current,
        [user.id]: {
          id: user.id,
          name: (user.user_metadata?.name as string) || user.email || 'Kamu',
          lng: next[0],
          lat: next[1],
          updated: Date.now(),
          self: true,
        },
      }));

      const map = mapRef.current;
      if (map && mapReady.current) {
        if (!selfMarker.current) {
          selfMarker.current = new mapboxgl.Marker({ element: markerElement('Kamu', 'K', true) })
            .setLngLat(next)
            .addTo(map);
        } else {
          selfMarker.current.setLngLat(next);
        }
        const now = Date.now();
        const shouldRoute = !routeOrigin.current || haversine(routeOrigin.current, next) > 200 || now - routeAt.current > 60000;
        if (shouldRoute && point) {
          routeOrigin.current = next;
          routeAt.current = now;
          void drawRoute(map, next, [point.lng, point.lat]);
        }
      }

      if (channelRef.current && Date.now() - lastSent > 3000) {
        lastSent = Date.now();
        void channelRef.current.send({
          type: 'broadcast',
          event: 'position',
          payload: {
            user_id: user.id,
            name: (user.user_metadata?.name as string) || user.email,
            lng: next[0],
            lat: next[1],
            ts: Date.now(),
          },
        });
      }
    };

    watchId.current = navigator.geolocation.watchPosition(send, (geoError) => {
      setError(`Lokasi tidak aktif: ${geoError.message}`);
    }, { enableHighAccuracy: true, maximumAge: 4000, timeout: 15000 });

    return () => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    };
  }, [details, session]);

  async function endRide() {
    try {
      if (rideId) {
        await api(`/api/rides/${rideId}/end`, {
          method: 'POST',
          body: JSON.stringify({
            distance_m: Math.round(distanceRef.current),
            duration_s: elapsed,
            moving_s: elapsed,
            max_speed_kmh: maxSpeedRef.current,
          }),
        });
        navigate(`/summary/${rideId}`);
        return;
      }
      navigate('/history');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengakhiri touring');
    }
  }

  function recenter() {
    if (lastPos.current && mapRef.current) {
      mapRef.current.easeTo({ center: lastPos.current, zoom: 15 });
    }
  }

  if (!details) return <div className="rm-loading">Memuat peta…</div>;

  const next = details.points[0];
  const self = selfPos;
  const riderList = Object.values(riders).filter((rider) => rider.lng || rider.lat || rider.self);
  const separated = riderList.filter((rider) => {
    if (rider.self || !self || !rider.lng || !rider.lat) return false;
    return haversine(self, [rider.lng, rider.lat]) > alertDistance;
  });
  const total = riderList.some((rider) => rider.self) ? riderList.length : riderList.length + 1;
  const eta = next && direct > 0 ? Math.max(1, Math.round((direct / 1000 / 30) * 60)) : 0;

  return (
    <section className="screen screen--map is-active">
      <div className={`map-wrap${expanded ? ' sheet-expanded' : ''}${config.mapboxToken ? ' is-mapbox' : ''}`}>
        <div className="map-canvas" ref={mapContainer} />
        <span className="map-source">{config.mapboxToken ? 'Peta live · Mapbox' : 'Peta demo'}</span>

        <div className="map-top">
          <div className="map-topcard">
            <div className="map-topcard__head">
              <button className="icon-btn" type="button" aria-label="Kembali ke home" onClick={() => navigate('/')}>
                <Icon name="i-back" className="ic ic-18" />
              </button>
              <div className="map-topcard__room">
                <b>{details.room.name}</b>
                <span>· <span>{total} rider</span></span>
                <span className="dot dot--accent dot--live" />
                <span className="timer">{formatClock(elapsed)}</span>
              </div>
              <span className="map-topcard__conn" role="status" aria-live="polite">
                <Icon name="i-signal" className="ic ic-14" />
                <span>{error ? 'Cek GPS' : 'Aman'}</span>
              </span>
            </div>
            <div className="map-topcard__nav">
              <span className="map-topcard__turn"><Icon name="i-nav" className="ic ic-20" /></span>
              <b>{next ? (direct > 0 ? formatKm(direct) : '—') : '—'}</b>
              <span className="map-topcard__turn-text">{next ? (distance > 0 ? `${formatKm(distance)} ditempuh` : 'menuju tujuan') : 'tanpa tujuan'}</span>
              <span className="map-topcard__sep" />
              <span className="map-topcard__dest">
                <b>{next?.name || 'Bebas'}</b>
                <span className="map-topcard__eta">
                  <span>±{eta || '—'} mnt</span>
                </span>
              </span>
            </div>
            {separated.length ? (
              <button className="map-topcard__alert" type="button" onClick={() => setExpanded(true)}>
                <Icon name="i-warning" className="ic" />
                <span><b>{separated[0].name} tertinggal</b> · {formatKm(haversine(self as [number, number], [separated[0].lng, separated[0].lat]))}</span>
                <Icon name="i-chevron" className="ic" />
              </button>
            ) : null}
          </div>
          {error ? <div className="notice notice--warn"><Icon name="i-warning" /><div>{error}</div></div> : null}
          {notice ? <div className="notice"><Icon name="i-check" /><div>{notice}</div></div> : null}
        </div>

        <div className="map-controls">
          <button className="icon-btn" type="button" aria-label="Ikuti posisiku" onClick={recenter}>
            <Icon name="i-crosshair" className="ic ic-18" />
          </button>
          <button className="icon-btn is-active" type="button" aria-label="Lapisan peta">
            <Icon name="i-layers" className="ic ic-18" />
          </button>
        </div>

        <div className="map-actions">
          <button className="sos-btn" type="button" onClick={() => setSosOpen(true)}>
            <Icon name="i-sos" />SOS
          </button>
        </div>

        <div className={`voice-dock${voice ? ' is-live-dock' : ''}`}>
          <button
            className={`voice-join${voice ? ' is-live' : ''}`}
            type="button"
            aria-label={voice ? 'Keluar voice' : 'Gabung voice'}
            onClick={() => setVoice((value) => !value)}
          >
            <Icon name="i-headset" className="ic ic-20" />
          </button>
          {voice ? <span className="voice-dock__count">Mic aktif</span> : null}
        </div>
      </div>

      <div className={`map-sheet${expanded ? ' is-expanded' : ''}`}>
        <button className="map-sheet__grab" type="button" aria-expanded={expanded} aria-label="Perluas daftar rider" onClick={() => setExpanded((value) => !value)}>
          <span />
        </button>
        <div className="map-sheet__head" role="button" tabIndex={0} onClick={() => setExpanded((value) => !value)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') setExpanded((value) => !value); }}>
          <h2>Rider</h2>
          <div className="map-sheet__actions">
            {separated.length ? (
              <span className="badge badge--warn"><Icon name="i-warning" />{separated.length} terpisah</span>
            ) : (
              <span className="badge badge--ok"><Icon name="i-check" />Semua dekat</span>
            )}
          </div>
        </div>
        <div className="map-next">
          <button className="map-next__focus" type="button" onClick={recenter} aria-label="Fokus ke race point">
            <span className="race-marker__pin">{next ? '1' : '·'}</span>
            <span className="map-next__body">
              <b>{next?.name || 'Tanpa tujuan'}</b>
              <small>{next ? `${direct > 0 ? formatKm(direct) : 'menunggu GPS'} · ${next.address || ''}` : 'Grup menentukan titik di jalan'}</small>
            </span>
          </button>
          <button className="map-next__end" type="button" onClick={() => void endRide()} aria-label="Akhiri touring">Akhiri</button>
        </div>
        <div className="map-sheet__list">
          {riderList.length ? riderList.map((rider) => {
            const fromSelf = self && rider.lng && rider.lat ? haversine(self, [rider.lng, rider.lat]) : 0;
            const far = !rider.self && fromSelf > alertDistance;
            return (
              <button
                className={`list-row${far ? ' list-row--alert' : ''}`}
                key={rider.id}
                type="button"
                onClick={() => {
                  if (mapRef.current && rider.lng && rider.lat) mapRef.current.easeTo({ center: [rider.lng, rider.lat], zoom: 15 });
                }}
              >
                <span className={`avatar${rider.self ? ' avatar--self' : far ? ' avatar--warn' : ''}`}>{String(rider.name || 'R').trim().charAt(0).toUpperCase()}</span>
                <span className="list-row__body">
                  <span className="list-row__title">{rider.self ? 'Kamu' : rider.name}{rider.self ? <span className="badge badge--accent" style={{ height: 18, fontSize: 11, padding: '0 5px' }}>Kamu</span> : null}</span>
                  <span className="list-row__meta">{rider.self ? 'GPS aktif · perangkat ini' : far ? 'Terpisah dari grup' : rider.lng ? 'GPS aktif · tersambung' : 'Menunggu GPS'}</span>
                </span>
                <span className="list-row__right">
                  <span className="list-row__dist">{rider.lng ? formatKm(fromSelf) : '—'}</span>
                  <span className="list-row__age">{rider.self ? 'sekarang' : age(rider.updated)}</span>
                </span>
              </button>
            );
          }) : <p className="rm-empty">Menunggu rider lain bergabung.</p>}
        </div>
      </div>

      <div className={`scrim${sosOpen ? ' is-open' : ''}`} onClick={() => { setSosOpen(false); setSosSent(false); }} />
      <section className={`sheet${sosOpen ? ' is-open' : ''}`} role="dialog" aria-modal="true" aria-label="SOS">
        <div className="sheet__grab" />
        <div className="sheet__head">
          <h2>SOS</h2>
          <button className="icon-btn icon-btn--sm" type="button" aria-label="Tutup" onClick={() => { setSosOpen(false); setSosSent(false); }}>
            <Icon name="i-x" className="ic ic-16" />
          </button>
        </div>
        <div className="sheet__body">
          <div className="sos-card" style={{ padding: 0 }}>
            <div className="sos-card__icon"><Icon name="i-sos" /></div>
            <h2>{sosSent ? 'SOS terkirim' : 'Kirim SOS ke grup?'}</h2>
            <p>{sosSent ? 'Lokasi terakhirmu sudah dibagikan ke anggota room dan kontak darurat.' : 'Lokasi terakhirmu dibagikan sekarang · tahan tombol untuk mencegah salah tekan'}</p>
            <div className="sos-targets">
              <div className="sos-target"><Icon name="i-users" /><span><b>{total} rider</b> di {details.room.name}</span></div>
              <div className="sos-target"><Icon name="i-phone" /><span><b>Kontak darurat</b> di profilmu</span></div>
              <div className="sos-target"><Icon name="i-clock" /><span>Waktu &amp; lokasi terakhir ikut terkirim</span></div>
            </div>
          </div>
          <p className="caption" style={{ marginTop: 12 }}>SOS bukan pengganti layanan darurat.</p>
        </div>
        <div className="sheet__foot">
          <button className="btn btn--primary" type="button" disabled={sosSent} onClick={() => { setSosSent(true); setNotice('SOS terkirim ke grup'); }}>
            {sosSent ? 'Terkirim' : 'Kirim SOS'}
          </button>
          <button className="btn btn--ghost" type="button" onClick={() => { setSosOpen(false); setSosSent(false); }}>Tutup</button>
        </div>
      </section>
    </section>
  );
}
