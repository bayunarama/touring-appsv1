import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatRoomCode } from '../lib/format';
import type { RoomDetails } from '../lib/types';

export default function LobbyPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { session } = useAuth();
  const [details, setDetails] = useState<RoomDetails | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!roomId) return;
    api<RoomDetails>(`/api/rooms/${roomId}`).then(setDetails).catch((err) => setError(err.message));
  }, [roomId]);

  async function share() {
    if (!details) return;
    const link = `${window.location.origin}/join?code=${details.room.code}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: details.room.name, text: `Gabung room ${details.room.name}`, url: link });
      } else {
        await navigator.clipboard.writeText(link);
        setError('Tautan room disalin');
      }
    } catch {
      /* user cancelled */
    }
  }

  async function start() {
    if (!roomId || !details) return;
    setBusy(true);
    setError('');
    try {
      if (details.room.status === 'active') {
        const ride = await api<{ id?: string }>(`/api/rooms/${roomId}/ride`);
        navigate(ride?.id ? `/map/${roomId}?ride=${ride.id}` : `/lobby/${roomId}`);
        return;
      }
      const data = await api<{ ride: { id: string } }>(`/api/rooms/${roomId}/start`, { method: 'POST' });
      navigate(`/map/${roomId}?ride=${data.ride.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memulai touring');
    } finally {
      setBusy(false);
    }
  }

  if (!details) return <div className="rm-loading">Memuat room…</div>;

  const { room, points, members } = details;
  const me = session?.user.id;
  const active = room.status === 'active';

  return (
    <section className="screen is-active">
      <header className="app-header">
        <button className="icon-btn" type="button" aria-label="Kembali" onClick={() => navigate(-1)}>
          <Icon name="i-back" className="ic ic-20" />
        </button>
        <div className="app-header__title">
          <h1>Lobby</h1>
          <p>{room.status === 'ended' ? 'Room sudah selesai' : active ? 'Touring sedang berjalan' : 'Room menunggu untuk dimulai'}</p>
        </div>
        <button className="icon-btn" type="button" aria-label="Bagikan room" onClick={() => void share()}>
          <Icon name="i-share" className="ic ic-20" />
        </button>
      </header>
      <div className="screen__body">
        {error ? <p className="rm-error">{error}</p> : null}
        <div className="room-hero">
          <div className="room-hero__glow" />
          <div className="room-hero__top">
            <div>
              <p className="room-hero__name">{room.name}</p>
              <p className="room-hero__dest"><Icon name="i-pin" /><span>{points[0]?.address || points[0]?.name || 'Tanpa tujuan'}</span></p>
            </div>
            <span className="badge badge--outline"><Icon name="i-lock" />Privat</span>
          </div>
          <div className="invite-chip">
            <div>
              <p className="invite-chip__label">Kode undangan</p>
              <p className="invite-chip__code">{formatRoomCode(room.code)}</p>
            </div>
            <div className="invite-chip__actions">
              <button className="icon-btn icon-btn--sm" type="button" aria-label="Salin kode" onClick={() => { void navigator.clipboard.writeText(formatRoomCode(room.code)); }}>
                <Icon name="i-copy" className="ic ic-16" />
              </button>
              <button className="icon-btn icon-btn--sm" type="button" aria-label="Bagikan kode" onClick={() => void share()}>
                <Icon name="i-share" className="ic ic-16" />
              </button>
            </div>
          </div>
        </div>

        <div className="section-gap">
          <div className="section-head">
            <h2>Rute &amp; race point</h2>
            <span className="badge">{points.length} titik</span>
          </div>
          <div className="card" style={{ padding: '2px 16px' }}>
            {points.length ? (
              <div className="route-list">
                {points.map((point, index) => (
                  <div className="route-list__row" key={point.id}>
                    <span className="route-list__num">{index + 1}</span>
                    <div className="route-list__body"><b>{point.name}</b><small>{point.address || 'Race point'}</small></div>
                  </div>
                ))}
              </div>
            ) : <p className="rm-empty">Tanpa tujuan — grup menentukan titik di jalan.</p>}
          </div>
        </div>

        <div className="section-gap">
          <div className="section-head">
            <h2>Anggota</h2>
            <span className="badge">{members.length} / {room.max_members}</span>
          </div>
          <div className="card" style={{ padding: '0 16px' }}>
            <div className="list">
              {members.map((member) => {
                const self = member.user_id === me;
                return (
                  <div className="list-row" key={member.user_id} style={{ cursor: 'default' }}>
                    <span className={`avatar ${self ? 'avatar--self' : ''}`}>{String(member.name || 'R').trim().charAt(0).toUpperCase()}</span>
                    <div className="list-row__body">
                      <div className="list-row__title">
                        {member.name}
                        {self ? <span className="badge badge--accent" style={{ height: 18, fontSize: 11, padding: '0 6px' }}>Kamu</span> : null}
                      </div>
                      <div className="list-row__meta">{self ? 'GPS aktif · perangkat ini' : 'GPS aktif · tersambung'}</div>
                    </div>
                    <span className="badge badge--ok"><Icon name="i-check" />Siap</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="notice" style={{ marginTop: 14 }}>
          <Icon name="i-users" />
          <div><b>Semua anggota setara</b> · siapa pun bisa memulai touring, dan perubahan pengaturan alert berlaku untuk semua</div>
        </div>
      </div>
      <div className="footer-dock">
        <button className="btn btn--primary" type="button" onClick={() => void start()} disabled={busy || room.status === 'ended'}>
          <Icon name={active ? 'i-nav' : 'i-play'} />
          {busy ? 'Memulai…' : active ? 'Buka peta grup' : 'Mulai touring'}
        </button>
        <button className="btn btn--ghost" type="button" onClick={() => navigate('/')}>Tinggalkan room</button>
      </div>
    </section>
  );
}
