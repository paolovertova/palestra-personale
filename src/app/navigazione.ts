import type { NomeOggetto } from '../components/tre/Oggetto'
import { ROSA } from './versione'
import { Apple, CalendarDays, ChartSpline, Footprints, House, MessageCircle, Mountain, Pill, PersonStanding } from 'lucide-react'

interface Voce {
  percorso: string
  nome: string
  icona: typeof House
  colore: string
  /** L'oggetto 3D al posto dell'icona. */
  oggetto?: NomeOggetto
}

/** La versione rosa tiene tutte le sezioni. */
const COMPLETE: Voce[] = [
  { percorso: '/', nome: 'Oggi', icona: House, colore: '#5cc4ff' },
  { percorso: '/corsa', nome: 'Corsa', icona: Footprints, colore: '#ff935c' },
  { percorso: '/mobilita', nome: 'Mobilità', icona: PersonStanding, colore: '#3fdcae' },
  { percorso: '/progressi', nome: 'Progressi', icona: ChartSpline, colore: '#b394ff' },
  { percorso: '/cibo', nome: 'Cibo', icona: Apple, colore: '#7fdc7a' },
  { percorso: '/integratori', nome: 'Integratori', icona: Pill, colore: '#9a8cff' },
  { percorso: '/calendario', nome: 'Calendario', icona: CalendarDays, colore: '#86a8ff' },
  { percorso: '/coach', nome: 'Coach', icona: MessageCircle, colore: '#ffb35c' },
]

/** Solo i posti dove si va a guardare: corsa, mobilità, pasti e integratori si aprono da Oggi quando servono. */
const POCHE: Voce[] = [
  { percorso: '/', nome: 'Oggi', icona: House, colore: '#ff8f6b', oggetto: 'casa' },
  { percorso: '/montagna', nome: 'Montagna', icona: Mountain, colore: '#a9a0ff', oggetto: 'montagna' },
  { percorso: '/calendario', nome: 'Calendario', icona: CalendarDays, colore: '#7ea6ff', oggetto: 'calendario' },
  { percorso: '/progressi', nome: 'Progressi', icona: ChartSpline, colore: '#b394ff', oggetto: 'grafico' },
]

/** Le sezioni dell'app, nella barra in basso (telefono) e a sinistra (iPad in orizzontale). Il piano si incolla dalle Impostazioni. */
export const VOCI_NAV = ROSA ? COMPLETE : POCHE

/** In basso sul telefono: gli integratori si spuntano già in Oggi, che porta anche alla loro pagina. */
export const VOCI_TELEFONO = VOCI_NAV.filter((v) => v.percorso !== '/integratori')
