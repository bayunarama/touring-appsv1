import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { api } from '../lib/api';
import { config } from '../lib/config';
import type { EmergencyContact, UserSettings } from '../lib/types';

const DEFAULTS: UserSettings = {
  alert_distance_m: 2000,
  alert_delay_s: 60,
  notify_sound: true,
  notify_vibrate: true,
  notify_banner: true,
  share_location: true,
  save_history: true,
  voice_autojoin: true,
  noise_suppression: true,
};

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return buffer;
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [push, setPush] = useState<'idle' | 'active' | 'busy' | 'denied'>('idle');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api<UserSettings>('/api/settings'),
      api<EmergencyContact[]>('/api/emergency-contacts'),
    ])
      .then(([nextSettings, nextContacts]) => {
        setSettings({ ...DEFAULTS, ...nextSettings });
        setContacts(nextContacts);
      })
      .catch((err) => setError(err.message));

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration('/sw.js').then((registration) => {
        if (!registration) return;
        registration.pushManager.getSubscription().then((subscription) => {
          if (subscription) setPush('active');
        });
      }).catch(() => undefined);
    }
  }, []);

  async function update(patch: Partial<UserSettings>) {
    setSettings((current) => (current ? { ...current, ...patch } : current));
    try {
      const next = await api<UserSettings>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setSettings({ ...DEFAULTS, ...next });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan');
    }
  }

  async function enablePush() {
    setNotice('');
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setNotice('Browser ini tidak mendukung notifikasi push');
      return;
    }
    if (!config.vapidPublicKey) {
      setNotice('Kunci push belum dikonfigurasi');
      return;
    }
    setPush('busy');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setPush('denied');
        setNotice('Izin notifikasi ditolak');
        return;
      }
      const registration = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription = existing || await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(config.vapidPublicKey),
      });
      await api('/api/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      setPush('active');
      setNotice('Notifikasi browser aktif di perangkat ini');
    } catch (err) {
      setPush('idle');
      setNotice(err instanceof Error ? err.message : 'Gagal mengaktifkan notifikasi');
    }
  }

  if (!settings) return <div className="rm-loading">Memuat pengaturan…</div>;

  return (
    <section className="screen is-active">
      <header className="app-header">
        <button className="icon-btn" type="button" aria-label="Kembali" onClick={() => navigate(-1)}>
          <Icon name="i-back" className="ic ic-20" />
        </button>
        <div className="app-header__title">
          <h1>Pengaturan</h1>
          <p>Berlaku untuk room yang kamu ikuti</p>
        </div>
      </header>
      <div className="screen__body">
        {error ? <p className="rm-error">{error}</p> : null}
        {notice ? <div className="notice" style={{ marginBottom: 12 }}><Icon name="i-bell" /><div>{notice}</div></div> : null}

        <div className="setting-group" style={{ marginTop: 4 }}>
          <p className="setting-group__title">Deteksi rider tertinggal</p>
          <div className="card">
            <div className="setting-row setting-row--stack">
              <div className="setting-row__body"><b>Jarak dari grup</b><small>Diukur dari titik tengah grup</small></div>
              <output className="mono" style={{ fontSize: 13 }}>{(settings.alert_distance_m / 1000).toFixed(1).replace('.', ',')} km</output>
            </div>
            <div className="setting-row setting-row--stack">
              <div className="setting-row__body"><b>Waktu konfirmasi</b><small>Kondisi harus bertahan sebelum alert</small></div>
              <output className="mono" style={{ fontSize: 13 }}>{settings.alert_delay_s} dtk</output>
            </div>
            <div className="setting-row">
              <div className="setting-row__body"><b>Penerima alert</b><small>Semua anggota room yang aktif</small></div>
              <span className="badge badge--ok">Grup</span>
            </div>
          </div>
        </div>

        <div className="setting-group">
          <p className="setting-group__title">Notifikasi</p>
          <div className="card">
            {([
              ['notify_sound', 'Suara', 'Untuk alert dan SOS'],
              ['notify_vibrate', 'Getaran', 'Pola berbeda untuk alert kritis'],
              ['notify_banner', 'Banner dalam aplikasi', 'Tampil saat peta sedang terbuka'],
            ] as const).map(([key, title, hint]) => (
              <div className="setting-row" key={key}>
                <div className="setting-row__body"><b>{title}</b><small>{hint}</small></div>
                <label className="switch">
                  <input type="checkbox" checked={Boolean(settings[key])} onChange={(e) => void update({ [key]: e.target.checked })} aria-label={title} />
                  <span />
                </label>
              </div>
            ))}
            <div className="setting-row">
              <div className="setting-row__body">
                <b>Notifikasi browser</b>
                <small>{push === 'active' ? 'Aktif di perangkat ini' : 'Aktifkan untuk menerima alert saat app tertutup'}</small>
              </div>
              <button className="btn btn--sm btn--quiet" type="button" onClick={enablePush} disabled={push === 'busy' || push === 'active'} style={{ minHeight: 34, fontSize: 12 }}>
                {push === 'active' ? 'Aktif' : push === 'busy' ? 'Meminta…' : 'Aktifkan'}
              </button>
            </div>
          </div>
        </div>

        <div className="setting-group">
          <p className="setting-group__title">Lokasi &amp; privasi</p>
          <div className="card">
            {([
              ['share_location', 'Berbagi lokasi saat touring', 'Berhenti otomatis saat sesi selesai'],
              ['save_history', 'Simpan riwayat rute', 'Disimpan 90 hari'],
            ] as const).map(([key, title, hint]) => (
              <div className="setting-row" key={key}>
                <div className="setting-row__body"><b>{title}</b><small>{hint}</small></div>
                <label className="switch">
                  <input type="checkbox" checked={Boolean(settings[key])} onChange={(e) => void update({ [key]: e.target.checked })} aria-label={title} />
                  <span />
                </label>
              </div>
            ))}
            <div className="setting-row">
              <button className="btn btn--sm" type="button" onClick={() => setNotice('Riwayat lokasi 90 hari akan dihapus dari perangkat setelah sesi berakhir')} style={{ minHeight: 34, padding: 0, color: 'var(--danger)', fontSize: 12 }}>
                <Icon name="i-trash" className="ic ic-14" />Hapus data lokasi
              </button>
            </div>
          </div>
        </div>

        <div className="setting-group">
          <p className="setting-group__title">Kontak darurat</p>
          <div className="card">
            {contacts.length ? contacts.map((contact, index) => (
              <div className="setting-row" key={contact.id}>
                <span className="menu__icon"><Icon name="i-phone" /></span>
                <div className="setting-row__body"><b>{contact.name}</b><small>{contact.phone}</small></div>
                {index === 0 ? <span className="badge">Utama</span> : (
                  <button className="btn btn--sm" type="button" onClick={() => setNotice('Ubah kontak darurat segera hadir')} style={{ minHeight: 32, fontSize: 12, padding: '0 8px' }}>Ubah</button>
                )}
              </div>
            )) : null}
            <div className="setting-row">
              <button className="btn btn--sm" type="button" onClick={() => setNotice('Tambah kontak darurat segera hadir')} style={{ minHeight: 34, padding: 0, color: 'var(--accent)', fontSize: 12 }}>
                <Icon name="i-plus" className="ic ic-14" />Tambah kontak
              </button>
            </div>
          </div>
        </div>

        <div className="setting-group">
          <p className="setting-group__title">Voice</p>
          <div className="card">
            <div className="setting-row">
              <span className="menu__icon"><Icon name="i-headset" /></span>
              <div className="setting-row__body"><b>Pengaturan voice</b><small>Mic terbuka · Speaker</small></div>
              <button className="btn btn--sm btn--quiet" type="button" onClick={() => setNotice('Pengaturan voice lanjutan segera hadir')} style={{ minHeight: 34, fontSize: 12 }}>Buka</button>
            </div>
            <div className="setting-row">
              <div className="setting-row__body"><b>Gabung otomatis</b><small>Gabung voice otomatis</small></div>
              <label className="switch">
                <input type="checkbox" checked={Boolean(settings.voice_autojoin)} onChange={(e) => void update({ voice_autojoin: e.target.checked })} aria-label="Gabung otomatis" />
                <span />
              </label>
            </div>
            <div className="setting-row">
              <div className="setting-row__body"><b>Redam suara</b><small>Kurangi suara angin</small></div>
              <label className="switch">
                <input type="checkbox" checked={Boolean(settings.noise_suppression)} onChange={(e) => void update({ noise_suppression: e.target.checked })} aria-label="Redam suara" />
                <span />
              </label>
            </div>
          </div>
        </div>

        <div className="setting-group">
          <p className="setting-group__title">Baterai</p>
          <div className="notice">
            <Icon name="i-battery" />
            <div>Tracking memakai GPS dan data. Pada pengujian internal, 1 jam touring memakai ±8% baterai di mode seimbang.</div>
          </div>
        </div>

        <div className="notice notice--warn" style={{ marginTop: 14 }}>
          <Icon name="i-warning" />
          <div><b>SOS bukan layanan darurat.</b> Aplikasi hanya mengirim lokasi terakhir ke anggota room dan kontak darurat.</div>
        </div>
      </div>
    </section>
  );
}
