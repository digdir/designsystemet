import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app';

window.addEventListener('error', (event) => {
  console.error('UI error', event.error || event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('UI promise rejection', event.reason);
});

// Figma toggles a `figma-dark` / `figma-light` class on <html>. Without one, follow the OS preference.
function syncColorScheme(): void {
  const root = document.documentElement;
  const isDark = root.classList.contains('figma-dark')
    ? true
    : root.classList.contains('figma-light')
      ? false
      : window.matchMedia('(prefers-color-scheme: dark)').matches;
  root.setAttribute('data-color-scheme', isDark ? 'dark' : 'light');
}

syncColorScheme();

new MutationObserver(syncColorScheme).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['class'],
});

const root = document.getElementById('root');

if (!root) {
  throw new Error('Missing #root');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
