import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

// Upgrade legacy HashRouter links (e.g. /#/studio, /#/pricing?status=duitku_return..., /?code=...#/studio)
// cleanly into BrowserRouter paths BEFORE React mounts, while keeping OAuth token hashes (#access_token=...) intact.
if (typeof window !== 'undefined' && window.location.hash.startsWith('#/')) {
  const rawHashRoute = window.location.hash.slice(1);
  const [hashPath, hashQuery] = rawHashRoute.split('?');
  const existingSearch = window.location.search.replace(/^\?/, '');
  const mergedQuery = [existingSearch, hashQuery].filter(Boolean).join('&');
  const cleanDestination = `${hashPath || '/'}${mergedQuery ? `?${mergedQuery}` : ''}`;
  window.history.replaceState(null, '', cleanDestination);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
