import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';

export default function PermissionsPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<'idle' | 'asking' | 'granted' | 'denied'>('idle');

  function request() {
    if (!navigator.geolocation) {
      setState('denied');
      return;
    }
    setState('asking');
    navigator.geolocation.getCurrentPosition(
      () => { setState('granted'); window.setTimeout(() => navigate('/'), 600); },
      () => setState('denied'),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  return (
    <section className="screen is-active">
      <header className="app-header">
        <button className="icon-btn" type="button" aria-label="Kembali" onClick={() => navigate(-1)}>
          <Icon name="i-back" className="ic ic-20" />
        </button>
        <div className="app-header__title"><h1>Sebelum berangkat</h1></div>
      </header>
      <div className="screen__body">
        <div className="perm-art" aria-hidden="true">
          <svg viewBox="0 0 300 250">
            <circle cx="150" cy="118" r="104" fill="none" stroke="rgba(239,68,68,0.08)" />
            <circle cx="150" cy="118" r="72" fill="none" stroke="rgba(239,68,68,0.14)" strokeDasharray="4 7" />
            <circle cx="150" cy="118" r="40" fill="rgba(239,68,68,0.10)" stroke="rgba(239,68,68,0.35)" />
            <circle cx="60" cy="170" r="4" fill="#2A313B" />
            <circle cx="238" cy="74" r="4" fill="#2A313B" />
            <circle cx="222" cy="190" r="3" fill="#2A313B" />
            <path d="M150 92c-14 0-25 11-25 25 0 18 25 41 25 41s25-23 25-41c0-14-11-25-25-25Z" fill="#EF4444" />
            <circle cx="150" cy="117" r="9" fill="#170406" />
            <circle cx="150" cy="118" r="56" fill="none" stroke="rgba(239,68,68,0.22)" strokeDasharray="2 6" />
          </svg>
        </div>
        <h1 className="h1" style={{ fontSize: 24, lineHeight: '30px', letterSpacing: '-0.025em' }}>Izinkan lokasi saat touring</h1>
        <p className="sub" style={{ marginTop: 8, fontSize: 14, lineHeight: '20px' }}>Tanpa lokasi, grup tidak bisa melihat posisimu di peta. Kamu tetap bisa bergabung tanpa berbagi lokasi.</p>
        <div className="perm-bullets">
          <div className="perm-bullet">
            <span className="perm-bullet__icon"><Icon name="i-users" /></span>
            <div><b>Hanya anggota room</b><small>Posisimu hanya terlihat oleh rider di room yang sama</small></div>
          </div>
          <div className="perm-bullet">
            <span className="perm-bullet__icon"><Icon name="i-stop" /></span>
            <div><b>Berhenti otomatis</b><small>Berbagi lokasi berhenti saat touring berakhir atau kamu keluar</small></div>
          </div>
          <div className="perm-bullet">
            <span className="perm-bullet__icon"><Icon name="i-battery" /></span>
            <div><b>Tetap hemat baterai</b><small>Update lokasi diatur berdasarkan gerak, akurasi, dan jaringan</small></div>
          </div>
        </div>
        <div className="notice notice--accent" style={{ marginTop: 20 }}>
          <Icon name="i-shield" />
          <div>Kami tidak melacak lokasi di luar sesi touring · riwayat rute bisa dihapus kapan saja</div>
        </div>
        {state === 'denied' ? <p className="rm-error">Izin lokasi ditolak · kamu tetap bisa memakai RideMate tanpa berbagi posisi.</p> : null}
      </div>
      <div className="footer-dock">
        <button className="btn btn--primary" type="button" onClick={request} disabled={state === 'asking' || state === 'granted'}>
          {state === 'asking' ? 'Meminta izin…' : state === 'granted' ? 'Lokasi aktif' : 'Izinkan lokasi'}
        </button>
        <button className="btn btn--ghost" type="button" onClick={() => navigate('/')}>Nanti saja</button>
      </div>
    </section>
  );
}
