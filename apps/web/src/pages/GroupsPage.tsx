import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { api } from '../lib/api';
import { formatDuration, formatKm, formatRideDate, formatRoomCode } from '../lib/format';
import type { Ride, Room, RoomDetails } from '../lib/types';

export default function GroupsPage() {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [details, setDetails] = useState<Record<string, RoomDetails>>({});
  const [tab, setTab] = useState<'active' | 'ended'>('active');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api<Room[]>('/api/rooms'), api<Ride[]>('/api/rides')])
      .then(([nextRooms, nextRides]) => {
        setRooms(nextRooms);
        setRides(nextRides);
        const open = nextRooms.filter((room) => room.status !== 'ended');
        void Promise.all(
          open.map((room) =>
            api<RoomDetails>(`/api/rooms/${room.id}`)
              .then((data) => [room.id, data] as const)
              .catch(() => null),
          ),
        ).then((entries) => {
          const map: Record<string, RoomDetails> = {};
          entries.forEach((entry) => { if (entry) map[entry[0]] = entry[1]; });
          setDetails(map);
        });
      })
      .catch((err) => setError(err.message));
  }, []);

  const active = rooms.filter((room) => room.status !== 'ended');
  const ended = rooms.filter((room) => room.status === 'ended');
  const visible = tab === 'active' ? active : ended;

  function rideFor(roomId: string): Ride | undefined {
    return rides.find((ride) => ride.room_id === roomId);
  }

  return (
    <section className="screen is-active">
      <header className="app-header app-header--plain">
        <div className="app-header__title">
          <h1>Grup &amp; room</h1>
          <p>Room aktif dan riwayat</p>
        </div>
        <button className="icon-btn icon-btn--surface" type="button" aria-label="Buat room" onClick={() => navigate('/create')}>
          <Icon name="i-plus" className="ic ic-20" />
        </button>
      </header>
      <div className="screen__body">
        {error ? <p className="rm-error">{error}</p> : null}

        <div className="segmented segmented--tabs" role="group" aria-label="Filter room">
          <button type="button" aria-pressed={tab === 'active'} onClick={() => setTab('active')}>Aktif</button>
          <button type="button" aria-pressed={tab === 'ended'} onClick={() => setTab('ended')}>Selesai</button>
        </div>

        {tab === 'active' ? (
          visible.length ? visible.map((room) => {
            const roomDetails = details[room.id];
            const members = roomDetails?.members ?? [];
            return (
              <div className="card card--flush" key={room.id}>
                <div style={{ padding: '16px 16px 0' }}>
                  <div className="room-hero__top">
                    <div>
                      <p className="room-hero__name" style={{ fontSize: 20 }}>{room.name}</p>
                      <p className="room-hero__dest">
                        <Icon name="i-pin" />
                        {roomDetails?.points[0]?.address || roomDetails?.points[0]?.name || `Kode ${formatRoomCode(room.code)}`}
                      </p>
                    </div>
                    <span className={room.status === 'active' ? 'badge badge--accent' : 'badge badge--outline'}>
                      {room.status === 'active' ? <><span className="dot dot--accent dot--live" />Live</> : 'Menunggu'}
                    </span>
                  </div>
                </div>
                <div style={{ padding: '14px 16px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div className="avatar-stack">
                    {members.length ? members.slice(0, 5).map((member) => (
                      <span className="avatar avatar--sm" key={member.user_id}>{String(member.name || 'R').trim().charAt(0).toUpperCase()}</span>
                    )) : (
                      <span className="caption">{room.max_members} rider maks</span>
                    )}
                  </div>
                  <button className="btn btn--sm btn--quiet" type="button" onClick={() => navigate(`/lobby/${room.id}`)}>
                    Buka room<Icon name="i-chevron" className="ic ic-14" />
                  </button>
                </div>
              </div>
            );
          }) : (
            <div className="notice">
              <Icon name="i-users" />
              <div><b>Belum ada room aktif</b> · buat room baru untuk mulai touring</div>
            </div>
          )
        ) : (
          visible.length ? visible.map((room) => {
            const ride = rideFor(room.id);
            return (
              <button className="ride-card" key={room.id} type="button" style={{ width: '100%', marginBottom: 8 }} onClick={() => navigate(ride ? `/summary/${ride.id}` : '/history')}>
                <span className="thumb">
                  <svg viewBox="0 0 52 52"><rect width="52" height="52" fill="#0e1319" /><path d="M4 40h20a6 6 0 0 0 0-12H14a5 5 0 0 1 0-10h16" fill="none" stroke="#2A313B" strokeWidth="3" /><path d="M7 42c8 0 6-10 14-13s6-8 13-10 6-6 11-8" fill="none" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" /></svg>
                </span>
                <span className="ride-card__body">
                  <b>{room.name}</b>
                  <small>{room.ended_at ? formatRideDate(room.ended_at) : 'Selesai'} · {formatRoomCode(room.code)}</small>
                </span>
                <span className="ride-card__right">
                  <b>{formatKm(ride?.distance_m ?? 0)}</b>
                  <small>{formatDuration(ride?.duration_s ?? 0)}</small>
                </span>
              </button>
            );
          }) : (
            <div className="notice">
              <Icon name="i-clock" />
              <div><b>Belum ada room selesai</b> · riwayat touring akan muncul di sini</div>
            </div>
          )
        )}
      </div>
    </section>
  );
}
