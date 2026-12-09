import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { EmergencyContact, UserSettings } from '../lib/types';

export default function ProfilePage() {
  const { me, refresh, signOut } = useAuth();
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    api<EmergencyContact[]>('/api/emergency-contacts').then(setContacts).catch(() => undefined);
  }, []);

  if (!me) return <div className="rm-loading">Memuat profil…</div>;

  const { profile, stats, bike } = me;
  const settings = me.settings as Partial<UserSettings>;
  const initial = (profile.name || 'R').trim().charAt(0).toUpperCase();
  const year = profile.created_at ? new Date(profile.created_at).getFullYear() : null;
  const distanceKm = settings.alert_distance_m ? (settings.alert_distance_m / 1000).toFixed(0) : '2';
  const delay = settings.alert_delay_s || 60;
  const voice = settings.voice_autojoin === false ? 'Mic tertutup' : 'Mic terbuka';

  return (
    <section className="screen is-active">
      <header className="app-header app-header--plain">
        <div className="app-header__title">
          <h1>Profil</h1>
          <p>Rider dan pengaturan touring</p>
        </div>
        <button className="icon-btn icon-btn--surface" type="button" aria-label="Pengaturan" onClick={() => navigate('/settings')}>
          <Icon name="i-sliders" className="ic ic-20" />
        </button>
      </header>
      <div className="screen__body">
        <div className="profile-head">
          <span className="avatar avatar--lg avatar--self">{initial}</span>
          <div className="profile-head__body">
            <p className="profile-head__name">{profile.name}</p>
            <p className="profile-head__meta">{[profile.city || 'Bandung', year ? `Sejak ${year}` : ''].filter(Boolean).join(' · ')}</p>
          </div>
          <button className="icon-btn icon-btn--surface" type="button" aria-label="Edit profil" onClick={() => navigate('/settings')}>
            <Icon name="i-user" className="ic ic-18" />
          </button>
        </div>

        <div className="card" style={{ marginTop: 16 }}>
          <div className="stats">
            <div className="stat"><p className="stat__label">Touring</p><p className="stat__value">{stats.tours}</p></div>
            <div className="stat"><p className="stat__label">Total</p><p className="stat__value">{Math.round(stats.distance_km).toLocaleString('id-ID')}<small>km</small></p></div>
            <div className="stat"><p className="stat__label">Jam</p><p className="stat__value">{Math.round(stats.hours)}<small>j</small></p></div>
          </div>
        </div>

        <div className="bike-card" style={{ marginTop: 12 }}>
          <span className="bike-card__icon"><Icon name="i-moto" className="ic ic-24" /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{bike?.model || 'Belum ada motor'}</b>
            <small>{bike ? [bike.year, bike.odometer_km ? `${bike.odometer_km.toLocaleString('id-ID')} km` : '', 'motor utama'].filter(Boolean).join(' · ') : 'Tambahkan motor di pengaturan'}</small>
          </div>
          <span className="badge badge--ok">Siap</span>
        </div>

        <div className="section-gap">
          <div className="section-head"><h2>Pengaturan touring</h2></div>
          <div className="menu">
            <button className="menu__item" type="button" onClick={() => navigate('/settings')}>
              <span className="menu__icon"><Icon name="i-warning" /></span>
              <span className="menu__body"><b>Deteksi rider tertinggal</b><small>{distanceKm} km · {delay} detik · semua anggota</small></span>
              <Icon name="i-chevron" />
            </button>
            <button className="menu__item" type="button" onClick={() => navigate('/settings')}>
              <span className="menu__icon"><Icon name="i-shield" /></span>
              <span className="menu__body"><b>Kontak darurat</b><small>{contacts.length ? `${contacts.length} kontak · dipakai saat SOS` : 'Belum ada kontak darurat'}</small></span>
              <Icon name="i-chevron" />
            </button>
            <button className="menu__item" type="button" onClick={() => navigate('/settings')}>
              <span className="menu__icon"><Icon name="i-lock" /></span>
              <span className="menu__body"><b>Privasi lokasi</b><small>{settings.share_location === false ? 'Berbagi dimatikan' : 'Berbagi hanya saat touring'}</small></span>
              <Icon name="i-chevron" />
            </button>
            <button className="menu__item" type="button" onClick={() => navigate('/settings')}>
              <span className="menu__icon"><Icon name="i-bell" /></span>
              <span className="menu__body"><b>Notifikasi</b><small>Suara, getar, dan banner</small></span>
              <Icon name="i-chevron" />
            </button>
            <button className="menu__item" type="button" onClick={() => navigate('/settings')}>
              <span className="menu__icon"><Icon name="i-headset" /></span>
              <span className="menu__body"><b>Voice &amp; mikrofon</b><small>{voice} · Speaker</small></span>
              <Icon name="i-chevron" />
            </button>
            <button className="menu__item" type="button" onClick={() => navigate('/settings')}>
              <span className="menu__icon"><Icon name="i-battery" /></span>
              <span className="menu__body"><b>Baterai &amp; pelacakan</b><small>Mode seimbang · ±8% per jam</small></span>
              <Icon name="i-chevron" />
            </button>
          </div>
        </div>

        <div className="section-gap">
          <div className="menu">
            <button className="menu__item" type="button" onClick={() => navigate('/settings')}>
              <span className="menu__icon"><Icon name="i-sos" /></span>
              <span className="menu__body"><b>Bantuan &amp; keselamatan</b><small>SOS bukan pengganti layanan darurat</small></span>
              <Icon name="i-chevron" />
            </button>
            <button className="menu__item menu__item--danger" type="button" onClick={async () => { await signOut(); navigate('/welcome'); }}>
              <span className="menu__icon"><Icon name="i-logout" /></span>
              <span className="menu__body"><b>Keluar</b><small>Hapus sesi akun di perangkat ini</small></span>
              <Icon name="i-chevron" />
            </button>
          </div>
        </div>
        <p className="caption" style={{ marginTop: 18, textAlign: 'center' }}>RideMate 1.0 · MVP</p>
      </div>
    </section>
  );
}
