import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { loadLatestVersion } from './lib/freshness'
import './styles.css'

if (window.location.protocol === 'http:' && window.location.hostname.endsWith('neybarao.com')) {
  // Offline use and copying only work over HTTPS.
  window.location.replace(window.location.href.replace('http:', 'https:'))
}

if (import.meta.env.PROD) {
  void loadLatestVersion()
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void loadLatestVersion() })
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
