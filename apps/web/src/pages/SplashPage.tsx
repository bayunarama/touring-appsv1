import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function SplashPage() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();

  if (loading) return <div className="rm-loading">Memuat RideMate…</div>;
  if (session) return <Navigate to="/" replace />;

  return (
    <div className="rm-app">
      <div className="rm-page">
        <section className="screen screen--splash is-active">
          <div className="splash">
            <div className="splash__glow" />
            <div className="splash__top">
              <img className="splash__logo" src="/assets/ridemate-logo.png" alt="RideMate" width={1536} height={1024} />
              <p className="splash__tagline">Tetap satu grup, di jalan mana pun</p>
            </div>
            <div className="splash__foot">
              <button className="btn btn--primary" type="button" onClick={() => navigate('/auth?mode=register')}>Buat akun</button>
              <button className="btn btn--ghost" type="button" onClick={() => navigate('/auth')}>Masuk</button>
              <p className="caption" style={{ textAlign: 'center', marginTop: 6 }}>Lokasi hanya dibagikan selama touring aktif</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
