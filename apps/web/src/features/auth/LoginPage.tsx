import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@pokeroledex/i18n';
import { PixelButton, PixelWindow, Spinner, useToast } from '@pokeroledex/ui';
import { useAuth } from './AuthProvider';

type Mode = 'login' | 'signup';

const inputStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  marginTop: 4,
  padding: '10px 12px',
  border: '3px solid var(--color-ink)',
  background: '#fff',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  outline: 'none',
};

export function LoginPage() {
  const { t } = useTranslation('auth');
  const { t: tc } = useTranslation('common');
  const navigate = useNavigate();
  const { user, loading, configured, signInWithPassword, signUp, signInWithGoogle } = useAuth();
  const toast = useToast();

  const [started, setStarted] = useState(false);
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate('/hub', { replace: true });
  }, [user, loading, navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'signup') {
        if (password !== confirm) {
          toast.notify(t('errorPasswordMismatch'), 'error');
          return;
        }
        const { needsConfirm } = await signUp(email, password, username || email.split('@')[0]);
        if (needsConfirm) {
          toast.notify(t('checkEmail'), 'info');
          setMode('login');
          return;
        }
      } else {
        await signInWithPassword(email, password);
      }
      navigate('/hub', { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : t('errorGeneric');
      toast.notify(message || t('errorGeneric'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    try {
      await signInWithGoogle();
    } catch {
      toast.notify(t('errorGeneric'), 'error');
    }
  }

  if (!started) {
    return (
      <div
        className="scanlines"
        style={{
          position: 'relative',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background:
            'linear-gradient(180deg, #87ceeb 0%, #aee6a0 45%, #5cb85c 70%, #3d8b3d 100%)',
          cursor: 'pointer',
          overflow: 'hidden',
        }}
        onClick={() => setStarted(true)}
      >
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 120,
            background:
              'repeating-linear-gradient(90deg, #3d8b3d 0 24px, #357a35 24px 48px)',
            opacity: 0.5,
          }}
        />
        <div
          style={{
            fontFamily: 'var(--font-pixel)',
            fontSize: 40,
            lineHeight: 1.3,
            color: '#fff',
            textShadow: '4px 4px 0 #2c3e50',
            textAlign: 'center',
            zIndex: 1,
          }}
        >
          Poké<span style={{ color: '#f8d030' }}>Role</span>
        </div>
        <p
          style={{
            fontFamily: 'var(--font-pixel)',
            fontSize: 12,
            color: '#fff',
            textShadow: '2px 2px 0 #2c3e50',
            marginTop: 8,
            marginBottom: 56,
            zIndex: 1,
          }}
        >
          VTT
        </p>
        <p
          className="anim-blink"
          style={{
            fontFamily: 'var(--font-pixel)',
            fontSize: 14,
            color: '#2c3e50',
            zIndex: 1,
          }}
        >
          {t('pressStart')}
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div
      className="scanlines"
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div style={{ width: '100%', maxWidth: 420 }} className="anim-pop-in">
        <PixelWindow title={mode === 'login' ? t('loginTitle') : t('signupTitle')}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'signup' && (
              <label style={{ fontSize: 13, fontWeight: 600 }}>
                {t('username')}
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={inputStyle}
                  autoComplete="username"
                />
              </label>
            )}
            <label style={{ fontSize: 13, fontWeight: 600 }}>
              {t('email')}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={inputStyle}
                autoComplete="email"
              />
            </label>
            <label style={{ fontSize: 13, fontWeight: 600 }}>
              {t('password')}
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={inputStyle}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>
            {mode === 'signup' && (
              <label style={{ fontSize: 13, fontWeight: 600 }}>
                {t('confirmPassword')}
                <input
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  style={inputStyle}
                  autoComplete="new-password"
                />
              </label>
            )}

            <PixelButton variant="pokemon" type="submit" disabled={busy} style={{ marginTop: 6 }}>
              {busy ? t('signingIn') : mode === 'login' ? t('login') : t('register')}
            </PixelButton>

            {configured && (
              <>
                <div
                  style={{
                    textAlign: 'center',
                    fontSize: 11,
                    color: '#999',
                    textTransform: 'uppercase',
                  }}
                >
                  {t('orContinueWith')}
                </div>
                <PixelButton variant="default" type="button" onClick={handleGoogle}>
                  {t('googleLogin')}
                </PixelButton>
              </>
            )}

            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-menu-blue)',
                cursor: 'pointer',
                fontSize: 13,
                marginTop: 4,
                textDecoration: 'underline',
              }}
            >
              {mode === 'login' ? t('noAccount') : t('haveAccount')}
            </button>
          </form>
        </PixelWindow>
        {!configured && (
          <p style={{ textAlign: 'center', color: '#f8d030', fontSize: 11, marginTop: 12 }}>
            {tc('appName')} · guest mode (Supabase non configurato)
          </p>
        )}
      </div>
    </div>
  );
}
