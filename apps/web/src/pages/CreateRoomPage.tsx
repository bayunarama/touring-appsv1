import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { api } from '../lib/api';
import { config } from '../lib/config';
import type { RoomDetails } from '../lib/types';

interface Suggestion {
  key: string;
  mapboxId: string;
  name: string;
  place: string;
  lng?: number;
  lat?: number;
}

interface Point {
  id: number;
  name: string;
  address: string;
  mapbox_id: string | null;
  lng: number | null;
  lat: number | null;
  suggestions: Suggestion[];
  searching?: boolean;
}

const LOCAL: Suggestion[] = [
  { key: 'local-lembang', mapboxId: 'local-lembang', name: 'Lembang', place: 'Lembang, Bandung Barat', lng: 107.6169, lat: -6.8118 },
  { key: 'local-cikole', mapboxId: 'local-cikole', name: 'Cikole', place: 'Cikole, Lembang', lng: 107.6225, lat: -6.7977 },
  { key: 'local-sariater', mapboxId: 'local-sariater', name: 'Sari Ater', place: 'Subang', lng: 107.696, lat: -6.727 },
  { key: 'local-punclut', mapboxId: 'local-punclut', name: 'Punclut', place: 'Bandung', lng: 107.598, lat: -6.865 },
  { key: 'local-ciwidey', mapboxId: 'local-ciwidey', name: 'Ciwidey', place: 'Bandung', lng: 107.443, lat: -7.078 },
];

export default function CreateRoomPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('Sunrise Run');
  const [points, setPoints] = useState<Point[]>([]);
  const [maxMembers, setMaxMembers] = useState(8);
  const [alertDistance, setAlertDistance] = useState(2);
  const [alertDelay, setAlertDelay] = useState(60);
  const [review, setReview] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const seq = useRef(1);
  const timers = useRef<Record<number, number>>({});
  const sessionRef = useRef(`rt-${Date.now().toString(36)}`);

  useEffect(() => () => {
    Object.values(timers.current).forEach((timer) => window.clearTimeout(timer));
  }, []);

  function addPoint() {
    if (points.length >= 6) {
      setError('Maksimal 6 race point');
      return;
    }
    const point: Point = { id: seq.current++, name: '', address: '', mapbox_id: null, lng: null, lat: null, suggestions: [] };
    setPoints((current) => [...current, point]);
    setError('');
  }

  function removePoint(id: number) {
    setPoints((current) => current.filter((point) => point.id !== id));
  }

  function patchPoint(id: number, patch: Partial<Point>) {
    setPoints((current) => current.map((point) => (point.id === id ? { ...point, ...patch } : point)));
  }

  async function search(id: number, query: string) {
    const term = query.trim();
    if (term.length < 2) {
      patchPoint(id, { suggestions: [], searching: false });
      return;
    }
    patchPoint(id, { searching: true });
    try {
      let list: Suggestion[] = [];
      if (config.mapboxToken) {
        const params = new URLSearchParams({
          q: term,
          access_token: config.mapboxToken,
          session_token: sessionRef.current,
          language: 'id',
          country: 'id',
          limit: '5',
          proximity: '107.61,-6.83',
          types: 'poi,address,place,locality,neighborhood,street',
        });
        const response = await fetch(`https://api.mapbox.com/search/searchbox/v1/suggest?${params}`);
        const data = await response.json();
        list = (data.suggestions || []).map((item: any) => ({
          key: item.mapbox_id,
          mapboxId: item.mapbox_id,
          name: item.name,
          place: item.place_formatted || '',
        }));
      }
      if (!list.length) {
        list = LOCAL.filter((item) => item.name.toLowerCase().includes(term.toLowerCase()));
      }
      patchPoint(id, { suggestions: list, searching: false });
    } catch {
      patchPoint(id, { suggestions: LOCAL.filter((item) => item.name.toLowerCase().includes(term.toLowerCase())), searching: false });
    }
  }

  function onInput(id: number, value: string) {
    patchPoint(id, { name: value, address: '', mapbox_id: null, lng: null, lat: null, suggestions: [] });
    window.clearTimeout(timers.current[id]);
    timers.current[id] = window.setTimeout(() => void search(id, value), 320);
  }

  async function choose(point: Point, suggestion: Suggestion) {
    setError('');
    try {
      let lng = suggestion.lng;
      let lat = suggestion.lat;
      let address = suggestion.place;
      if (lng == null || lat == null) {
        if (!config.mapboxToken) throw new Error('Token Mapbox belum diisi');
        const params = new URLSearchParams({ access_token: config.mapboxToken, session_token: sessionRef.current });
        const response = await fetch(`https://api.mapbox.com/search/searchbox/v1/retrieve/${suggestion.mapboxId}?${params}`);
        const data = await response.json();
        const feature = data.features?.[0];
        if (!feature) throw new Error('Titik tidak ditemukan');
        lng = feature.geometry.coordinates[0];
        lat = feature.geometry.coordinates[1];
        address = feature.properties?.full_address || feature.properties?.place_formatted || suggestion.place;
      }
      patchPoint(point.id, {
        name: suggestion.name,
        address,
        mapbox_id: suggestion.mapboxId.startsWith('local-') ? null : suggestion.mapboxId,
        lng: lng as number,
        lat: lat as number,
        suggestions: [],
      });
      sessionRef.current = `rt-${Date.now().toString(36)}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengambil lokasi');
    }
  }

  function openReview(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Nama room minimal 2 karakter');
      return;
    }
    const invalid = points.find((point) => !point.name.trim() || point.lng == null || point.lat == null);
    if (invalid) {
      setError('Pilih race point dari saran agar titik muncul di peta');
      return;
    }
    setReview(true);
  }

  async function submit() {
    setError('');
    setBusy(true);
    try {
      const details = await api<RoomDetails>('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          max_members: maxMembers,
          alert_distance_m: Math.round(alertDistance * 1000),
          alert_delay_s: alertDelay,
          points: points.map((point) => ({
            name: point.name,
            address: point.address,
            mapbox_id: point.mapbox_id,
            lng: point.lng,
            lat: point.lat,
          })),
        }),
      });
      navigate(`/lobby/${details.room.id}`);
    } catch (err) {
      setReview(false);
      setError(err instanceof Error ? err.message : 'Gagal membuat room');
    } finally {
      setBusy(false);
    }
  }

  const destination = points[0]?.name || 'Tanpa tujuan';
  const distanceLabel = alertDistance.toFixed(1).replace('.', ',');

  return (
    <section className="screen is-active">
      <header className="app-header">
        <button className="icon-btn" type="button" aria-label="Kembali" onClick={() => navigate(-1)}>
          <Icon name="i-back" className="ic ic-20" />
        </button>
        <div className="app-header__title">
          <h1>Buat room</h1>
          <p>Atur sebentar, lalu undang grup</p>
        </div>
      </header>
      <div className="screen__body">
        <form className="form-stack" onSubmit={openReview}>
          <div className="field">
            <label className="field__label" htmlFor="room-name">Nama room</label>
            <input id="room-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} autoComplete="off" />
          </div>

          <div className="field">
            <span className="field__label">Tujuan &amp; race point <span className="opt">opsional</span></span>
            <div className="race-points">
              {points.map((point, index) => (
                <div className="race-point" key={point.id}>
                  <span className="race-point__index">{index + 1}</span>
                  <div className="race-point__body">
                    <div className="input-wrap">
                      <Icon name="i-pin" />
                      <input
                        className="input"
                        value={point.name}
                        onChange={(e) => onInput(point.id, e.target.value)}
                        placeholder="Cari kota atau tempat"
                        autoComplete="off"
                        maxLength={80}
                        aria-label={`Race point ${index + 1}`}
                      />
                    </div>
                    {point.suggestions.length || point.searching ? (
                      <div className="suggest">
                        {point.searching ? <div className="suggest__empty">Mencari…</div> : point.suggestions.map((suggestion) => (
                          <button type="button" key={suggestion.key} onClick={() => void choose(point, suggestion)}>
                            <b>{suggestion.name}</b>
                            <small>{suggestion.place}</small>
                          </button>
                        ))}
                      </div>
                    ) : null}
                    <p className="race-point__hint">
                      {point.lng != null ? (point.address || point.name) : 'Pilih dari saran agar titik muncul di peta.'}
                    </p>
                  </div>
                  <button className="race-point__delete" type="button" aria-label={`Hapus race point ${index + 1}`} onClick={() => removePoint(point.id)}>
                    <Icon name="i-trash" className="ic ic-16" />
                  </button>
                </div>
              ))}
            </div>
            <button className="race-add" type="button" onClick={addPoint} disabled={points.length >= 6}>
              <Icon name="i-plus" />Tambah race point
            </button>
            <p className="field__hint">Titik mengikuti urutan penambahan · maksimal 6 titik</p>
          </div>

          <div className="field">
            <span className="field__label">Visibilitas</span>
            <div className="segmented" role="group" aria-label="Visibilitas room">
              <button type="button" aria-pressed="true"><Icon name="i-lock" />Privat</button>
              <button type="button" aria-pressed="false" disabled title="Belum tersedia di MVP">Komunitas</button>
            </div>
            <p className="field__hint">Room privat hanya bisa masuk lewat kode undangan</p>
          </div>

          <div className="form-row">
            <div className="form-row__body">
              <b>Maksimal anggota</b>
              <small>Termasuk kamu</small>
            </div>
            <div className="stepper">
              <button type="button" aria-label="Kurangi anggota" onClick={() => setMaxMembers((value) => Math.max(2, value - 1))}><Icon name="i-minus" className="ic ic-16" /></button>
              <output>{maxMembers}</output>
              <button type="button" aria-label="Tambah anggota" onClick={() => setMaxMembers((value) => Math.min(20, value + 1))}><Icon name="i-plus" className="ic ic-16" /></button>
            </div>
          </div>

          <details className="disclosure">
            <summary>
              <Icon name="i-warning" className="ic ic-20" />
              <span>
                <b>Deteksi rider tertinggal</b>
                <small>{distanceLabel} km · {alertDelay} detik · semua anggota</small>
              </span>
              <Icon name="i-chevron-down" className="ic ic-16" />
            </summary>
            <div className="disclosure__body">
              <div>
                <div className="slider-head">
                  <span className="field__label" style={{ margin: 0 }}>Jarak dari grup</span>
                  <output>{distanceLabel} <small>km</small></output>
                </div>
                <input type="range" min="0.5" max="5" step="0.5" value={alertDistance} onChange={(e) => setAlertDistance(Number(e.target.value))} aria-label="Jarak deteksi rider tertinggal" />
                <div className="slider-scale"><span>500 m</span><span>5 km</span></div>
                <p className="field__hint" style={{ marginTop: 6 }}>Diukur dari titik tengah grup, bukan dari satu orang</p>
              </div>
              <div>
                <div className="slider-head">
                  <span className="field__label" style={{ margin: 0 }}>Waktu konfirmasi</span>
                  <output>{alertDelay} <small>dtk</small></output>
                </div>
                <input type="range" min="30" max="180" step="15" value={alertDelay} onChange={(e) => setAlertDelay(Number(e.target.value))} aria-label="Durasi konfirmasi" />
                <div className="slider-scale"><span>30 dtk</span><span>3 mnt</span></div>
                <p className="field__hint" style={{ marginTop: 6 }}>Alert baru muncul jika jarak bertahan selama waktu ini</p>
              </div>
              <div className="form-row" style={{ paddingTop: 0 }}>
                <div className="form-row__body">
                  <b>Penerima alert</b>
                  <small>Semua anggota yang aktif</small>
                </div>
                <span className="badge badge--ok"><Icon name="i-check" />Grup</span>
              </div>
            </div>
          </details>

          <div className="notice">
            <Icon name="i-users" />
            <div><b>Semua anggota setara</b> · pengaturan bisa diubah bersama setelah room dibuat</div>
          </div>

          {error ? <p className="auth__error">{error}</p> : null}
        </form>
      </div>
      <div className="footer-dock">
        <button className="btn btn--primary" type="button" onClick={openReview}>Tinjau room</button>
      </div>

      <div className={`scrim${review ? ' is-open' : ''}`} onClick={() => setReview(false)} />
      <section className={`sheet${review ? ' is-open' : ''}`} role="dialog" aria-modal="true" aria-label="Tinjau room">
        <div className="sheet__grab" />
        <div className="sheet__head">
          <h2>Tinjau room</h2>
          <button className="icon-btn icon-btn--sm" type="button" aria-label="Tutup" onClick={() => setReview(false)}><Icon name="i-x" className="ic ic-16" /></button>
        </div>
        <div className="sheet__body">
          <div className="review-hero">
            <span className="review-hero__icon"><Icon name="i-route" className="ic ic-20" /></span>
            <div>
              <b>{name || 'Room baru'}</b>
              <small>{points.length} race point · {destination}</small>
            </div>
          </div>
          {points.length ? (
            <div className="route-chips" style={{ marginTop: 12 }}>
              {points.map((point, index) => (
                <span className="route-chip" key={point.id}><b>{index + 1}</b><span>{point.name}</span></span>
              ))}
            </div>
          ) : null}
          <dl className="kv" style={{ marginTop: 14 }}>
            <div className="kv__row"><dt>Visibilitas</dt><dd>Privat · kode undangan</dd></div>
            <div className="kv__row"><dt>Maksimal anggota</dt><dd>{maxMembers} rider</dd></div>
            <div className="kv__row"><dt>Race point</dt><dd>{points.length} titik</dd></div>
            <div className="kv__row"><dt>Deteksi tertinggal</dt><dd>{distanceLabel} km · {alertDelay} dtk</dd></div>
            <div className="kv__row"><dt>Penerima alert</dt><dd>Semua anggota</dd></div>
            <div className="kv__row"><dt>Kode undangan</dt><dd>Dibuat otomatis</dd></div>
          </dl>
          <div className="notice notice--accent" style={{ marginTop: 12 }}>
            <Icon name="i-users" />
            <div>Setelah room dibuat, semua anggota bisa memakai dan mengubah pengaturan ini</div>
          </div>
          {error ? <p className="auth__error">{error}</p> : null}
        </div>
        <div className="sheet__foot">
          <button className="btn btn--primary" type="button" onClick={() => void submit()} disabled={busy}>
            {busy ? 'Membuat…' : 'Buat room'}
          </button>
          <button className="btn btn--ghost" type="button" onClick={() => setReview(false)}>Ubah lagi</button>
        </div>
      </section>
    </section>
  );
}
