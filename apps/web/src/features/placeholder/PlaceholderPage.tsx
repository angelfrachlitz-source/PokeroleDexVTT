import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@pokeroledex/i18n';
import { PixelButton, PixelWindow } from '@pokeroledex/ui';

const TITLES: Record<string, string> = {
  campaign: 'Campaign VTT',
  roguelike: 'Roguelike',
  manual: 'Manuale PokéRole',
};

export function PlaceholderPage({ feature }: { feature: string }) {
  const { t: tc } = useTranslation('common');
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#1a1a2e',
        padding: 16,
      }}
    >
      <div style={{ maxWidth: 480, width: '100%' }}>
        <PixelWindow title={TITLES[feature] ?? feature}>
          <p style={{ marginBottom: 16, color: '#666' }}>
            Coming in a future phase. See doc/12-phased-roadmap.md
          </p>
          <PixelButton variant="default" onClick={() => navigate('/hub')}>
            {tc('back')}
          </PixelButton>
        </PixelWindow>
      </div>
    </div>
  );
}
