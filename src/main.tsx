import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register offline Service Worker cleanly for Android / desktop standalone mode
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onOfflineReady() {
      console.info('Modern Furniture Designer is ready for complete offline use.');
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
