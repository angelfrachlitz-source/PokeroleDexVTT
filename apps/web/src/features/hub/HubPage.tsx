import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@pokeroledex/i18n';
import { Avatar, IconButton, useToast } from '@pokeroledex/ui';
import { useAuth } from '../auth/AuthProvider';
import { useHubStore, type HotspotId } from '../../store/hubStore';
import { LocaleSwitcher } from '../../components/LocaleSwitcher';
import { HubRoom } from './HubRoom';

const ROUTES: Record<HotspotId, string | 'logout' | 'soon'> = {
  pc: '/roguelike',
  suitcase: '/campaign',
  bookshelf: '/manual',
  arcade: 'soon',
  door: 'logout',
};

export function HubPage() {
  const { t } = useTranslation('hub');
  const { t: tc } = useTranslation('common');
  const navigate = useNavigate();
  const toast = useToast();
  const { user, signOut } = useAuth();
  const { tooltip, setTooltip } = useHubStore();

  async function handleSelect(id: HotspotId) {
    const target = ROUTES[id];
    if (target === 'logout') {
      await signOut();
      navigate('/login', { replace: true });
    } else if (target === 'soon') {
      toast.notify(tc('comingSoon'), 'info');
    } else {
      navigate(target);
    }
  }

  return (
    <div className="scanlines" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <HubRoom
        onHover={(p) => setTooltip(p ? { label: t(p.id), x: p.x, y: p.y } : null)}
        onSelect={handleSelect}
      />

      {/* HUD top bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '10px 16px',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'rgba(22,33,62,0.85)',
            border: '3px solid var(--color-ink)',
            padding: '6px 12px',
            pointerEvents: 'auto',
          }}
        >
          <Avatar name={user?.username ?? '?'} src={user?.avatarUrl ?? undefined} size={32} />
          <div>
            <div
              style={{ fontFamily: 'var(--font-pixel)', fontSize: 9, color: '#f8d030' }}
            >
              {t('welcome', { name: user?.username ?? 'Allenatore' })}
            </div>
            <div style={{ fontSize: 11, color: '#cbd2e0' }}>{t('hint')}</div>
          </div>
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, pointerEvents: 'auto' }}>
          <LocaleSwitcher />
          <IconButton label={tc('appName')} onClick={() => navigate('/manual')}>
            📖
          </IconButton>
        </div>
      </div>

      {/* Hotspot tooltip */}
      {tooltip && (
        <div
          style={{
            position: 'absolute',
            left: tooltip.x + 16,
            top: tooltip.y + 16,
            background: 'var(--color-cream)',
            border: '3px solid var(--color-ink)',
            padding: '6px 10px',
            fontFamily: 'var(--font-pixel)',
            fontSize: 9,
            color: 'var(--color-ink)',
            pointerEvents: 'none',
            boxShadow: '3px 3px 0 rgba(0,0,0,0.3)',
            zIndex: 10,
            whiteSpace: 'nowrap',
          }}
        >
          {tooltip.label}
        </div>
      )}
    </div>
  );
}
