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
  /** Quanti recuperi sono arrivati in fondo (non saltati): fa comparire «Via!». */
  finiti: number
  avvia: (secondi: number, prossimo?: string) => void
  aggiungi: (secondi: number) => void
  ferma: () => void
  /** L'anello del recupero è sullo schermo: la barra in basso sarebbe un doppione. */
  anello: boolean
  mostraAnello: (si: boolean) => void
}

let intervallo: ReturnType<typeof setInterval> | undefined
let ultimoBip = -1
/** Durante il recupero lo schermo resta acceso: a telefono bloccato il suono non partirebbe. */
let sveglio: Promise<WakeLockSentinel | undefined> | undefined
const tieniAcceso = () => (sveglio ??= navigator.wakeLock?.request('screen').catch(() => undefined))
const lasciaSpegnere = () => {
  void sveglio?.then((s) => s?.release()).catch(() => undefined)
  sveglio = undefined
}

export const useTimer = create<StatoTimer>()((set, get) => ({
  fine: null,
  durata: 0,
  prossimo: '',
  finiti: 0,
  anello: false,
  mostraAnello: (si) => set({ anello: si }),
  avvia: (secondi, prossimo = '') => {
    clearInterval(intervallo)
    ultimoBip = -1
    void tieniAcceso()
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
        lasciaSpegnere()
        // riaprendo il telefono molto dopo non serve più suonare
        if (resto > -10) {
          if (suoni) segnaleFine()
          set({ fine: null, finiti: get().finiti + 1 })
        } else set({ fine: null })
      }
    }, 250)
  },
  aggiungi: (secondi) => {
    const f = get().fine
    if (f) set({ fine: Math.max(Date.now() + 1000, f + secondi * 1000), durata: get().durata + secondi })
  },
  ferma: () => {
    clearInterval(intervallo)
    lasciaSpegnere()
    set({ fine: null })
  },
}))
