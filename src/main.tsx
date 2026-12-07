import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import './styles.css';
import App from './App';
import { initTheme } from './lib/theme';

initTheme();

const container = document.getElementById('root');
if (!container) throw new Error('Root-Element nicht gefunden.');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (Capacitor.isNativePlatform()) {
  requestAnimationFrame(() => {
    void SplashScreen.hide();
  });
}
