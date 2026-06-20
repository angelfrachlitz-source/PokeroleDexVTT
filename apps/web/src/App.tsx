import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@pokeroledex/ui';
import { AuthProvider } from './features/auth/AuthProvider';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { AuthCallback } from './features/auth/AuthCallback';
import { LoginPage } from './features/auth/LoginPage';
import { HubPage } from './features/hub/HubPage';
import { CampaignListPage } from './features/campaign/CampaignListPage';
import { CampaignPage } from './features/campaign/CampaignPage';
import { ManualPage } from './features/manual/ManualPage';
import { RoguelikePage } from './features/roguelike/RoguelikePage';
import { AppShell } from './components/AppShell';
import { MobileGuard } from './components/MobileGuard';

const queryClient = new QueryClient();

function protect(element: React.ReactNode, opts?: { bare?: boolean }) {
  return (
    <ProtectedRoute>
      <AppShell bare={opts?.bare}>{element}</AppShell>
    </ProtectedRoute>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <MobileGuard>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/hub" element={protect(<HubPage />, { bare: true })} />
                <Route path="/campaign" element={protect(<CampaignListPage />)} />
                <Route path="/campaign/:id" element={protect(<CampaignPage />, { bare: true })} />
                <Route path="/manual" element={protect(<ManualPage />)} />
                <Route path="/roguelike" element={protect(<RoguelikePage />)} />
                <Route path="/" element={<Navigate to="/hub" replace />} />
                <Route path="*" element={<Navigate to="/hub" replace />} />
              </Routes>
            </MobileGuard>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
