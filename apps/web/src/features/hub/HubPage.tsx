import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@pokeroledex/i18n';
import { PixelButton, PixelWindow } from '@pokeroledex/ui';

const HOTSPOTS = [
  { id: 'pc', route: '/roguelike', color: '#4a90d9' },
  { id: 'suitcase', route: '/campaign', color: '#f39c12' },
  { id: 'bookshelf', route: '/manual', color: '#9b59b6' },
  { id: 'door', route: '/login', color: '#e74c3c' },
] as const;

export function HubPage() {
  const { t } = useTranslation('hub');
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#2c3e50',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <h1
        style={{
          fontFamily: 'var(--font-pixel)',
          fontSize: 14,
          color: '#f5f0e1',
          marginBottom: 24,
        }}
      >
        {t('roomTitle')}
      </h1>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 16,
          maxWidth: 600,
          width: '100%',
        }}
      >
        {HOTSPOTS.map((spot) => (
          <button
            key={spot.id}
            type="button"
            onClick={() => navigate(spot.route)}
            style={{
              background: spot.color,
              border: '3px solid #2c3e50',
              padding: 24,
              cursor: 'pointer',
              color: 'white',
              fontFamily: 'var(--font-pixel)',
              fontSize: 9,
              textAlign: 'center',
              boxShadow: '4px 4px 0 rgba(0,0,0,0.3)',
              minHeight: 80,
            }}
          >
            {t(spot.id)}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 32, maxWidth: 400, width: '100%' }}>
        <PixelWindow title="Avatar">
          <div
            style={{
              width: 64,
              height: 64,
              background: '#e74c3c',
              border: '3px solid #2c3e50',
              margin: '0 auto',
            }}
          />
          <p style={{ textAlign: 'center', marginTop: 12, fontSize: 12, color: '#666' }}>
            Phaser isometric room — Phase 2
          </p>
        </PixelWindow>
      </div>

      <PixelButton
        variant="run"
        style={{ marginTop: 24 }}
        onClick={() => navigate('/login')}
      >
        {t('door')}
      </PixelButton>
    </div>
  );
}
