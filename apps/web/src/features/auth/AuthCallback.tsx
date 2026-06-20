import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Spinner } from '@pokeroledex/ui';
import { useAuth } from './AuthProvider';

export function AuthCallback() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      navigate(user ? '/hub' : '/login', { replace: true });
    }
  }, [user, loading, navigate]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Spinner size={32} label="..." />
    </div>
  );
}
