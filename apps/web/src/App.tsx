import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoginPage } from './features/auth/LoginPage';
import { HubPage } from './features/hub/HubPage';
import { PlaceholderPage } from './features/placeholder/PlaceholderPage';

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/hub" element={<HubPage />} />
          <Route path="/campaign" element={<PlaceholderPage feature="campaign" />} />
          <Route path="/roguelike" element={<PlaceholderPage feature="roguelike" />} />
          <Route path="/manual" element={<PlaceholderPage feature="manual" />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
