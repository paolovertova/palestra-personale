import { Apple, CalendarDays, Footprints, House, MessageCircle, Pill, PersonStanding } from 'lucide-react'

/** Le sezioni dell'app, nella barra in basso (telefono) e a sinistra (iPad in orizzontale). Il piano si incolla dalle Impostazioni. */
export const VOCI_NAV = [
  { percorso: '/', nome: 'Oggi', icona: House },
  { percorso: '/corsa', nome: 'Corsa', icona: Footprints },
  { percorso: '/mobilita', nome: 'Mobilità', icona: PersonStanding },
  { percorso: '/cibo', nome: 'Cibo', icona: Apple },
  { percorso: '/integratori', nome: 'Integratori', icona: Pill },
  { percorso: '/calendario', nome: 'Calendario', icona: CalendarDays },
  { percorso: '/coach', nome: 'Coach', icona: MessageCircle },
]
