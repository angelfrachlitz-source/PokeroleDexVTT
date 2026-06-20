import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@pokeroledex/i18n';
import { PixelButton, PixelWindow } from '@pokeroledex/ui';

export function LoginPage() {
  const { t } = useTranslation('auth');
  const { t: tc } = useTranslation('common');
  const navigate = useNavigate();
  const [started, setStarted] = useState(false);

  if (!started) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(180deg, #87ceeb 0%, #5cb85c 60%, #3d8b3d 100%)',
          cursor: 'pointer',
        }}
        onClick={() => setStarted(true)}
      >
        <h1
          style={{
            fontFamily: 'var(--font-pixel)',
            fontSize: 24,
            color: '#2c3e50',
            textShadow: '2px 2px 0 #f5f0e1',
            marginBottom: 48,
          }}
        >
          {tc('appName')}
        </h1>
        <p
          className="blink"
          style={{
            fontFamily: 'var(--font-pixel)',
            fontSize: 12,
            color: '#2c3e50',
            animation: 'blink 1.2s step-end infinite',
          }}
        >
          {t('pressStart')}
        </p>
        <style>{`@keyframes blink { 50% { opacity: 0; } }`}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(180deg, #1a1a2e 0%, #2c3e50 100%)',
        padding: 16,
      }}
    >
      <div style={{ width: '100%', maxWidth: 400 }}>
        <PixelWindow title={tc('appName')}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate('/hub');
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <label style={{ fontSize: 14 }}>
              {t('email')}
              <input
                type="email"
                required
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: 4,
                  padding: 8,
                  border: '2px solid var(--color-dark-border)',
                  fontFamily: 'var(--font-body)',
                }}
              />
            </label>
            <label style={{ fontSize: 14 }}>
              {t('password')}
              <input
                type="password"
                required
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: 4,
                  padding: 8,
                  border: '2px solid var(--color-dark-border)',
                  fontFamily: 'var(--font-body)',
                }}
              />
            </label>
            <PixelButton variant="pokemon" type="submit" style={{ marginTop: 8 }}>
              {t('login')}
            </PixelButton>
            <PixelButton variant="default" type="button">
              {t('googleLogin')}
            </PixelButton>
          </form>
        </PixelWindow>
      </div>
    </div>
  );
}
