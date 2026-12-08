import { CalendarDays, ChartLine, Dumbbell, Footprints, House, MessageCircle, PersonStanding } from 'lucide-react'

/** Le sezioni dell'app, nella barra in basso (telefono) e a sinistra (iPad in orizzontale). */
export const VOCI_NAV = [
  { percorso: '/', nome: 'Oggi', icona: House },
  { percorso: '/piano', nome: 'Piano', icona: CalendarDays },
  { percorso: '/esercizi', nome: 'Esercizi', icona: Dumbbell },
  { percorso: '/corsa', nome: 'Corsa', icona: Footprints },
  { percorso: '/mobilita', nome: 'Mobilità', icona: PersonStanding },
  { percorso: '/progressi', nome: 'Progressi', icona: ChartLine },
  { percorso: '/coach', nome: 'Coach', icona: MessageCircle },
]
