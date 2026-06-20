import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from '@pokeroledex/i18n';

const MIN_WIDTH = 1024;

export function MobileGuard({ children }: { children: ReactNode }) {
  const { t } = useTranslation('common');
  const [tooSmall, setTooSmall] = useState(
    typeof window !== 'undefined' ? window.innerWidth < MIN_WIDTH : false,
  );

  useEffect(() => {
    const onResize = () => setTooSmall(window.innerWidth < MIN_WIDTH);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (tooSmall) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 24,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 48 }}>🖥️</div>
        <h1 style={{ fontFamily: 'var(--font-pixel)', fontSize: 14, color: '#fff' }}>
          {t('desktopOnlyTitle')}
        </h1>
        <p style={{ color: '#cbd2e0', maxWidth: 360, fontSize: 14 }}>{t('desktopOnlyBody')}</p>
      </div>
    );
  }

  return <>{children}</>;
}
