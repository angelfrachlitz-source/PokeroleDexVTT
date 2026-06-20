import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@pokeroledex/i18n';
import { Avatar, IconButton } from '@pokeroledex/ui';
import { useAuth } from '../features/auth/AuthProvider';
import { LocaleSwitcher } from './LocaleSwitcher';

interface AppShellProps {
  children: ReactNode;
  /** Hide the topbar (e.g. for full-screen Phaser scenes that draw their own HUD). */
  bare?: boolean;
}

export function AppShell({ children, bare = false }: AppShellProps) {
  const { t } = useTranslation('common');
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await signOut();
    navigate('/login', { replace: true });
  }

  if (bare) return <>{children}</>;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 16px',
          background: 'var(--color-night-2, #16213e)',
          borderBottom: '3px solid var(--color-ink)',
        }}
      >
        <button
          type="button"
          onClick={() => navigate('/hub')}
          style={{
            fontFamily: 'var(--font-pixel)',
            fontSize: 12,
            color: '#fff',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          Poké<span style={{ color: '#f8d030' }}>Role</span>
        </button>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          <IconButton label={t('appName')} onClick={() => navigate('/manual')}>
            📖
          </IconButton>
          <LocaleSwitcher />
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar name={user.username} src={user.avatarUrl ?? undefined} size={32} />
              <span style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{user.username}</span>
            </div>
          )}
          <IconButton label="Logout" onClick={handleLogout}>
            🚪
          </IconButton>
        </div>
      </header>
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{children}</main>
    </div>
  );
}
