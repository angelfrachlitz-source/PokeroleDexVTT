import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@pokeroledex/i18n';
import { PixelButton, PixelWindow } from '@pokeroledex/ui';

export function RoguelikePage() {
  const { t } = useTranslation('roguelike');
  const { t: tc } = useTranslation('common');
  const navigate = useNavigate();

  return (
    <div style={{ display: 'grid', placeItems: 'center', padding: 24, flex: 1 }}>
      <div style={{ maxWidth: 520, width: '100%' }}>
        <PixelWindow title={t('title')}>
          <p style={{ marginBottom: 16, color: '#555' }}>{t('comingSoon')}</p>
          <PixelButton variant="default" onClick={() => navigate('/hub')}>
            {tc('back')}
          </PixelButton>
        </PixelWindow>
      </div>
    </div>
  );
}
