import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Limpiar cachés antiguas de runtime que pudieran retener respuestas previas
if (typeof window !== 'undefined' && 'caches' in window) {
  window.caches.delete('antonio-menu-data').catch(() => {});
  window.caches.delete('antonio-images').catch(() => {});
  window.caches.delete('antonio-images-v2').catch(() => {});
}

createRoot(document.getElementById('root')!).render(<App />);
