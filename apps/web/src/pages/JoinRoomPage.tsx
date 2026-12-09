import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { api } from '../lib/api';
import type { RoomDetails } from '../lib/types';

export default function JoinRoomPage() {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const [chars, setChars] = useState<string[]>(Array(6).fill(''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const code = chars.join('');

  useEffect(() => {
    const preset = (search.get('code') || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
    if (preset) setChars(preset.padEnd(6, ' ').split('').map((char) => (char === ' ' ? '' : char)));
  }, [search]);

  function setAt(index: number, value: string) {
    const clean = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (!clean) {
      setChars((current) => current.map((char, i) => (i === index ? '' : char)));
      return;
    }
    setChars((current) => {
      const next = [...current];
      clean.split('').forEach((char, offset) => {
        if (index + offset < 6) next[index + offset] = char;
      });
      return next;
    });
    const target = Math.min(5, index + clean.length);
    inputs.current[target]?.focus();
  }

  function onKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !chars[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) inputs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < 5) inputs.current[index + 1]?.focus();
  }

  async function pasteLink() {
    setError('');
    try {
      const text = await navigator.clipboard.readText();
      const match = text.toUpperCase().match(/[A-Z0-9]{6}/);
      if (!match) {
        setError('Tidak ada kode 6 karakter di clipboard');
        return;
      }
      setChars(match[0].split(''));
      inputs.current[5]?.focus();
    } catch {
      setError('Clipboard tidak bisa dibaca browser ini');
    }
  }

  async function submit() {
    setError('');
    if (code.length !== 6) { setError('Kode harus 6 karakter'); return; }
    setBusy(true);
    try {
      const details = await api<RoomDetails>('/api/rooms/join', {
        method: 'POST',
        body: JSON.stringify({ code: code.toUpperCase() }),
      });
      navigate(`/lobby/${details.room.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal bergabung');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="screen is-active">
      <header className="app-header">
        <button className="icon-btn" type="button" aria-label="Kembali" onClick={() => navigate(-1)}>
          <Icon name="i-back" className="ic ic-20" />
        </button>
        <div className="app-header__title">
          <h1>Gabung room</h1>
          <p>Masukkan kode dari temanmu</p>
        </div>
      </header>
      <div className="screen__body">
        <form onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <div className="field">
            <span className="field__label">Kode undangan</span>
            <div className="code">
              {chars.map((char, index) => (
                <input
                  key={index}
                  ref={(element) => { inputs.current[index] = element; }}
                  value={char}
                  onChange={(event) => setAt(index, event.target.value)}
                  onKeyDown={(event) => onKeyDown(index, event)}
                  onPaste={(event) => {
                    event.preventDefault();
                    setAt(index, event.clipboardData.getData('text'));
                  }}
                  maxLength={1}
                  inputMode="text"
                  autoComplete="off"
                  aria-label={`Karakter kode ${index + 1}`}
                />
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 2 }}>
              <p className="field__hint">6 karakter, huruf atau angka</p>
              <button className="btn btn--sm" type="button" onClick={() => void pasteLink()} style={{ minHeight: 34, fontSize: 12, color: 'var(--accent)', padding: '0 8px' }}>
                <Icon name="i-link" className="ic ic-14" />Tempel link
              </button>
            </div>
          </div>

          <div className="notice" style={{ marginTop: 20 }}>
            <Icon name="i-lock" />
            <div>Lokasi baru dibagikan setelah kamu bergabung dan menyetujui aturan room · kamu bisa keluar kapan saja</div>
          </div>

          <div className="section-gap">
            <div className="section-head"><h2>Belum punya kode?</h2></div>
            <button className="quick" type="button" onClick={() => navigate('/create')} style={{ width: '100%' }}>
              <span className="quick__icon"><Icon name="i-plus" /></span>
              <span><b>Buat room sendiri</b><small>Lalu bagikan kodenya ke grup</small></span>
            </button>
          </div>

          {error ? <p className="auth__error">{error}</p> : null}
        </form>
      </div>
      <div className="footer-dock">
        <button className="btn btn--primary" type="button" onClick={() => void submit()} disabled={busy || code.length !== 6}>
          {busy ? 'Mencari…' : 'Gabung room'}
        </button>
      </div>
    </section>
  );
}
