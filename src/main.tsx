import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/inter-tight/wght.css'
import './styles/index.css'
import App from './App'
import { ricaricaPerAggiornamento } from './app/caricamento'
import { togliAlbum } from './db/pulizia'
import { applicaSostituzioni } from './lib/allenamento/sostituzioni'

// Un file dell'app non si carica (di solito dopo un aggiornamento): ricarico una volta
window.addEventListener('vite:preloadError', (e) => {
  if (ricaricaPerAggiornamento()) e.preventDefault()
})

// i cambi di esercizio chiesti per il tuo piano (una volta sola)
void applicaSostituzioni()

// la sezione Album non c'è più: via anche le sue foto dal telefono
void togliAlbum()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
