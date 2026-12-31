import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { reloadOnceForStaleChunk } from './utils/lazyWithReload.ts';
import './index.css';

// Automatically recover open tabs when a new Vercel deploy replaces hashed Vite CSS/JS chunks
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  reloadOnceForStaleChunk();
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
