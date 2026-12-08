import { create } from 'zustand'
import { segnaleConto, segnaleFine } from '../lib/strumenti/suoni'
import { useImpostazioni } from './impostazioni'

/**
 * Il timer di recupero: uno solo per tutta l'app, resta visibile cambiando pagina.
 * Usa l'ora di fine (non un conto alla rovescia), così è giusto anche se il telefono va in standby.
 */
interface StatoTimer {
  fine: number | null
  durata: number
  /** Cosa viene dopo (es. "Chest press, serie 2"). */
  prossimo: string
  avvia: (secondi: number, prossimo?: string) => void
  aggiungi: (secondi: number) => void
  ferma: () => void
}

let intervallo: ReturnType<typeof setInterval> | undefined
let ultimoBip = -1

export const useTimer = create<StatoTimer>()((set, get) => ({
  fine: null,
  durata: 0,
  prossimo: '',
  avvia: (secondi, prossimo = '') => {
    clearInterval(intervallo)
    ultimoBip = -1
    set({ fine: Date.now() + secondi * 1000, durata: secondi, prossimo })
    intervallo = setInterval(() => {
      const f = get().fine
      if (!f) return clearInterval(intervallo)
      const resto = Math.ceil((f - Date.now()) / 1000)
      const suoni = useImpostazioni.getState().suoni
      if (resto <= 3 && resto > 0 && resto !== ultimoBip) {
        ultimoBip = resto
        if (suoni) segnaleConto()
      }
      if (resto <= 0) {
        clearInterval(intervallo)
        if (suoni) segnaleFine()
        set({ fine: null })
      }
    }, 250)
  },
  aggiungi: (secondi) => {
    const f = get().fine
    if (f) set({ fine: Math.max(Date.now() + 1000, f + secondi * 1000), durata: get().durata + secondi })
  },
  ferma: () => {
    clearInterval(intervallo)
    set({ fine: null })
  },
}))
