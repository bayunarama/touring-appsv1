import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';

export default function OnboardingPage() {
  const navigate = useNavigate();

  return (
    <div className="rm-app">
      <div className="rm-page">
        <section className="screen is-active">
          <div className="screen__body">
            <div className="onboard-top">
              <img className="onboard-logo" src="/assets/ridemate-logo.png" alt="RideMate" width={1536} height={1024} />
            </div>
            <div className="onboard-hero">
              <h1>Touring bareng, tanpa ada yang <em>tertinggal</em></h1>
              <p>RideMate menjaga grup tetap terlihat satu sama lain selama perjalanan</p>
            </div>
            <div className="value-list">
              <div className="value">
                <span className="value__icon"><Icon name="i-users" /></span>
                <div><b>Tetap satu grup</b><small>Lihat posisi semua rider dalam satu peta grup</small></div>
              </div>
              <div className="value">
                <span className="value__icon"><Icon name="i-link" /></span>
                <div><b>Tetap terhubung</b><small>Buat room, bagikan kode, mulai berangkat bersama</small></div>
              </div>
              <div className="value">
                <span className="value__icon"><Icon name="i-warning" /></span>
                <div><b>Tetap waspada</b><small>Dapat info saat ada rider yang mulai tertinggal</small></div>
              </div>
            </div>

            <div className="onboard-map" role="img" aria-label="Peta grup dengan lima rider">
              <svg viewBox="0 0 350 148" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <rect width="350" height="148" fill="#0c1015" />
                <g stroke="#161d26" strokeWidth="3" strokeLinecap="round">
                  <path d="M-10 34 L360 12" /><path d="M-10 96 L360 72" /><path d="M-10 132 L360 116" />
                  <path d="M70 -10 L84 160" /><path d="M210 -10 L222 160" /><path d="M300 -10 L314 160" />
                </g>
                <g stroke="#1d252f" strokeWidth="8" strokeLinecap="round" fill="none">
                  <path d="M-20 61 C 70 78, 140 50, 210 64 S 310 92, 370 70" />
                  <path d="M128 -10 C 132 58, 182 86, 196 160" />
                </g>
                <g fill="#10151c">
                  <rect x="24" y="78" width="42" height="26" rx="3" />
                  <rect x="160" y="24" width="34" height="24" rx="3" />
                  <rect x="242" y="96" width="40" height="26" rx="3" />
                </g>
                <path d="M34 138 C 66 120 78 92 106 84 S 152 88 172 68 S 214 32 242 30 S 292 40 318 22" stroke="#EF4444" strokeWidth="12" fill="none" opacity=".14" strokeLinecap="round" />
                <path d="M34 138 C 66 120 78 92 106 84 S 152 88 172 68 S 214 32 242 30 S 292 40 318 22" stroke="#EF4444" strokeWidth="3" fill="none" strokeLinecap="round" />
                <circle cx="34" cy="138" r="3.5" fill="#EF4444" stroke="#0c1015" strokeWidth="2" />
                <circle cx="318" cy="22" r="4" fill="#EF4444" stroke="#0c1015" strokeWidth="2" />
                <circle cx="106" cy="84" r="7" fill="#202630" stroke="#3A424E" strokeWidth="1.5" />
                <circle cx="172" cy="68" r="7" fill="#202630" stroke="#3A424E" strokeWidth="1.5" />
                <circle cx="242" cy="30" r="7" fill="#EF4444" stroke="#0c1015" strokeWidth="2" />
                <circle cx="292" cy="41" r="6" fill="#202630" stroke="#3A424E" strokeWidth="1.5" />
              </svg>
              <span className="onboard-map__chip"><span className="dot dot--accent dot--live" />Peta grup · 5 rider</span>
            </div>
          </div>
          <div className="footer-dock">
            <button className="btn btn--primary" type="button" onClick={() => navigate('/permissions')}>Mulai</button>
            <button className="btn btn--ghost" type="button" onClick={() => navigate('/join')}>Sudah punya kode? Gabung</button>
          </div>
        </section>
      </div>
    </div>
  );
}
