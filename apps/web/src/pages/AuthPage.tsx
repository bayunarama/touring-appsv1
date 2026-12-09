import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

type Mode = 'login' | 'register';

export default function AuthPage() {
  const { session, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(() => (new URLSearchParams(window.location.search).get('mode') === 'register' ? 'register' : 'login'));
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to={mode === 'register' ? '/onboarding' : '/'} replace />;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(identifier, password);
      } else {
        if (name.trim().length < 2) throw new Error('Masukkan nama lengkap');
        if (!/^[a-zA-Z0-9._]{3,24}$/.test(username)) throw new Error('Username 3–24 karakter, tanpa spasi');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Masukkan email yang valid');
        if (password.length < 6) throw new Error('Password minimal 6 karakter');
        await signUp(name.trim(), username.trim(), email.trim(), password);
      }
      navigate(mode === 'register' ? '/onboarding' : '/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk');
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError('');
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (oauthError) setError(oauthError.message);
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError('');
    navigate(next === 'register' ? '/auth?mode=register' : '/auth', { replace: true });
  }

  async function forgot() {
    setError('');
    const target = identifier.trim();
    if (!target.includes('@')) {
      setError('Isi email dulu untuk mengirim tautan reset');
      return;
    }
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(target, {
      redirectTo: window.location.origin,
    });
    if (resetError) setError(resetError.message);
    else setError('Tautan reset password sudah dikirim ke emailmu');
  }

  return (
    <div className="rm-app">
      <div className="rm-page">
        <section className="screen screen--auth is-active">
          <div className="screen__body auth">
            {mode === 'register' ? (
              <div className="auth__back">
                <button className="icon-btn" type="button" aria-label="Kembali" onClick={() => switchMode('login')}>
                  <Icon name="i-back" className="ic ic-20" />
                </button>
              </div>
            ) : null}
            <div className="auth__brand auth__brand--row">
              <img className="auth__mark" src="/assets/ridemate-mark.png" alt="" />
              <img className="auth__word" src="/assets/ridemate-word.png" alt="RideMate" />
            </div>

            <div className="auth__head">
              <h1>{mode === 'login' ? 'Masuk' : 'Buat akun'}</h1>
              <p>{mode === 'login' ? 'Lanjutkan ke grup touringmu' : 'Satu akun untuk semua touring'}</p>
            </div>

            <button className="btn btn--google" type="button" onClick={google}>
              <Icon name="i-google" />
              {mode === 'login' ? 'Lanjutkan dengan Google' : 'Daftar dengan Google'}
            </button>

            <div className="auth__divider">
              <span>{mode === 'login' ? 'atau pakai username' : 'atau isi data'}</span>
            </div>

            <form className="form-stack" onSubmit={submit}>
              {mode === 'register' ? (
                <div className="field">
                  <label className="field__label" htmlFor="name">Nama lengkap</label>
                  <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Bagus Pratama" autoComplete="name" />
                </div>
              ) : null}

              {mode === 'register' ? (
                <div className="field">
                  <label className="field__label" htmlFor="username">Username</label>
                  <div className="input-wrap">
                    <Icon name="i-user" />
                    <input id="username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="baguspratama" autoComplete="username" />
                  </div>
                </div>
              ) : (
                <div className="field">
                  <label className="field__label" htmlFor="identifier">Username</label>
                  <div className="input-wrap">
                    <Icon name="i-user" />
                    <input id="identifier" className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="baguspratama" autoComplete="username" />
                  </div>
                </div>
              )}

              {mode === 'register' ? (
                <div className="field">
                  <label className="field__label" htmlFor="email">Email</label>
                  <div className="input-wrap">
                    <Icon name="i-mail" />
                    <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kamu@email.com" autoComplete="email" />
                  </div>
                </div>
              ) : null}

              <div className="field">
                <label className="field__label" htmlFor="password">Password</label>
                <div className="input-wrap input-wrap--pass">
                  <Icon name="i-lock" />
                  <input
                    id="password"
                    className="input"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                  <button
                    className="input-eye"
                    type="button"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    <Icon name={showPassword ? 'i-eye-off' : 'i-eye'} />
                  </button>
                </div>
                {mode === 'register' ? <p className="field__hint">Gunakan minimal 6 karakter</p> : null}
              </div>

              {error ? <p className="auth__error">{error}</p> : null}

              <button className="btn btn--primary" type="submit" disabled={busy}>
                {busy ? 'Menghubungkan…' : mode === 'login' ? 'Masuk' : 'Daftar'}
              </button>
            </form>

            {mode === 'login' ? (
              <div className="auth__links">
                <button type="button" className="link-quiet" onClick={() => void forgot()}>Lupa password?</button>
              </div>
            ) : null}

            <p className="auth__alt">
              {mode === 'login' ? 'Belum punya akun? ' : 'Sudah punya akun? '}
              <button className="link-accent" type="button" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
                {mode === 'login' ? 'Daftar' : 'Masuk'}
              </button>
            </p>
            <p className="caption auth__note">
              {mode === 'login' ? 'Sesi aman di perangkat ini · lokasi hanya dibagikan saat touring aktif' : 'Dengan mendaftar kamu setuju aturan grup dan kebijakan privasi'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
