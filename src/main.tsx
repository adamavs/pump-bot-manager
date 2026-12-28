import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __deferredPwaPrompt?: BeforeInstallPromptEvent | null;
  }
}

// Capture beforeinstallprompt as early as possible so it is never missed before React mounts
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  window.__deferredPwaPrompt = event as BeforeInstallPromptEvent;
});

createRoot(document.getElementById('root')!).render(<App />);

if ('serviceWorker' in navigator) {
  const registerSW = () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      // Fail silently if service workers are restricted in an embedded preview context
    });
  };

  if (document.readyState === 'complete') {
    registerSW();
  } else {
    window.addEventListener('load', registerSW, { once: true });
  }
}
