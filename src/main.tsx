import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

// Synchronously bridge clean SEO URLs (e.g. /panduan/prompt-video-ai, /katalog-kategori, /pricing)
// into HashRouter BEFORE React mounts so clean Search Engine & Social links render the exact route on frame 0.
if (
  typeof window !== 'undefined' &&
  !window.location.hash &&
  window.location.pathname &&
  window.location.pathname !== '/' &&
  !window.location.search.includes('code=')
) {
  const cleanTarget = window.location.pathname.replace(/\/+$/, '') + window.location.search;
  window.history.replaceState(null, '', `/#${cleanTarget}`);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
