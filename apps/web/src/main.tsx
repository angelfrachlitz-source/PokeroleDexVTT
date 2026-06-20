import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initI18n } from '@pokeroledex/i18n';
import '@pokeroledex/ui/styles.css';
import './index.css';
import { App } from './App';

initI18n();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
