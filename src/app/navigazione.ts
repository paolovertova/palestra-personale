import { Apple, CalendarDays, ChartSpline, Footprints, House, MessageCircle, Pill, PersonStanding } from 'lucide-react'

/** Le sezioni dell'app, nella barra in basso (telefono) e a sinistra (iPad in orizzontale). Il piano si incolla dalle Impostazioni. */
export const VOCI_NAV = [
  { percorso: '/', nome: 'Oggi', icona: House, colore: '#5cc4ff' },
  { percorso: '/corsa', nome: 'Corsa', icona: Footprints, colore: '#ff935c' },
  { percorso: '/mobilita', nome: 'Mobilità', icona: PersonStanding, colore: '#3fdcae' },
  { percorso: '/progressi', nome: 'Progressi', icona: ChartSpline, colore: '#b394ff' },
  { percorso: '/cibo', nome: 'Cibo', icona: Apple, colore: '#7fdc7a' },
  { percorso: '/integratori', nome: 'Integratori', icona: Pill, colore: '#9a8cff' },
  { percorso: '/calendario', nome: 'Calendario', icona: CalendarDays, colore: '#86a8ff' },
  { percorso: '/coach', nome: 'Coach', icona: MessageCircle, colore: '#ffb35c' },
]

/** In basso sul telefono ci stanno sette voci: gli integratori si spuntano già in Oggi, che porta anche alla loro pagina. */
export const VOCI_TELEFONO = VOCI_NAV.filter((v) => v.percorso !== '/integratori')
