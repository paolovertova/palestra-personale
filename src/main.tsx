import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/inter-tight/wght.css'
import './styles/index.css'
import App from './App'
import { preparaDaSola } from './app/aggiornamento'
import { ricaricaPerAggiornamento } from './app/caricamento'
import { applicaSostituzioni } from './lib/allenamento/sostituzioni'

// Un file dell'app non si carica (di solito dopo un aggiornamento): ricarico una volta
window.addEventListener('vite:preloadError', (e) => {
  if (ricaricaPerAggiornamento()) e.preventDefault()
})

// i cambi di esercizio chiesti per il tuo piano (una volta sola)
void applicaSostituzioni()

// le foto della montagna di prova: 8 MB che non servono più
if ('caches' in window) void caches.delete('cervino').catch(() => {})

// la versione nuova si scarica mentre usi l'app, così «Aggiorna» è veloce
preparaDaSola()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
