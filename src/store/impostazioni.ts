import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Tema = 'scuro' | 'chiaro' | 'sistema'

export interface Impostazioni {
  tema: Tema
  /** Il nome con cui l'app ti saluta. */
  nome: string
  /** Altezza in cm (0 = non detta). */
  altezza: number
  eta: number
  /** Battiti a riposo e massimi (0 = stimato dall'età), per le zone della corsa. */
  fcRiposo: number
  fcMassima: number
  /** Proporre le serie di riscaldamento prima del peso di lavoro. */
  riscaldamento: boolean
  /** Peso del bilanciere per il calcolo dei dischi. */
  bilanciere: number
  /** Timer di recupero: parte da solo quando segni una serie. */
  timerAutomatico: boolean
  suoni: boolean
  /** Il coach legge ad alta voce le risposte e i passaggi della mobilità. */
  voce: boolean
  chiaveGemini: string
  modelloGemini: string
  /** Ora dei promemoria nel calendario (HH:MM). */
  oraPromemoria: string
  /** Livello di stretching e mobilità (1 principiante … 3 avanzato). */
  livelloMobilita: 1 | 2 | 3
}

export const PREDEFINITE: Impostazioni = {
  tema: 'scuro',
  nome: 'Paolo',
  altezza: 0,
  eta: 40,
  fcRiposo: 60,
  fcMassima: 0,
  riscaldamento: true,
  bilanciere: 20,
  timerAutomatico: true,
  suoni: true,
  voce: true,
  chiaveGemini: '',
  modelloGemini: '',
  oraPromemoria: '18:30',
  livelloMobilita: 1,
}

interface StatoImpostazioni extends Impostazioni {
  imposta: <K extends keyof Impostazioni>(chiave: K, valore: Impostazioni[K]) => void
  ripristina: () => void
}

/** Impostazioni dell'app, salvate nel localStorage del dispositivo. */
export const useImpostazioni = create<StatoImpostazioni>()(
  persist(
    (set) => ({
      ...PREDEFINITE,
      imposta: (chiave, valore) => set({ [chiave]: valore } as Partial<Impostazioni>),
      ripristina: () => set(PREDEFINITE),
    }),
    { name: 'palestra-impostazioni', version: 1 },
  ),
)

/** Limiti ragionevoli per i valori numerici modificabili dall'utente. */
export const limita = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)))
