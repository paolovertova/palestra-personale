import { testo } from '../../app/versione'
import { daGiorno } from '../allenamento/piano'

/** Frasi del giorno, scritte per l'app: una diversa ogni giorno, sempre la stessa per tutta la giornata. */
export const FRASI = [
  'Non serve essere perfetti, serve esserci. Oggi ci sei.',
  'Ogni chilometro di oggi è un regalo al te di domani.',
  'La costanza batte il talento quando il talento non si allena.',
  'Piccoli passi tutti i giorni fanno strade lunghe.',
  'Stanco va bene. Arreso no.',
  'Il difficile di oggi è il riscaldamento di domani.',
  'Non contare i giorni: fai in modo che i giorni contino.',
  'Il corpo ascolta quello che ripeti, non quello che prometti.',
  'Fatto è meglio di perfetto.',
  'Un allenamento corto è infinitamente meglio di nessun allenamento.',
  'Sei più forte di quanto pensavi una settimana fa.',
  'La motivazione ti fa partire, l’abitudine ti fa arrivare.',
  'Oggi fai quello che il te di un mese fa avrebbe voluto vedere.',
  'Non devi correre veloce, devi solo non fermarti.',
  'Il riposo fa parte del piano, non è una scusa.',
  'Respira, rallenta, continua.',
  'I risultati arrivano piano, poi tutti insieme.',
  'Ogni serie conta, anche l’ultima, soprattutto l’ultima.',
  'Non paragonarti agli altri: paragonati a ieri.',
  'La fatica passa, l’orgoglio resta.',
  'Mangia bene, dormi bene, allenati bene: il resto viene da sé.',
  'Quando non hai voglia, fai solo i primi cinque minuti.',
  'Un passo alla volta è comunque andare avanti.',
  'Hai già fatto cose che sembravano impossibili. Rifallo.',
  'La disciplina è ricordarti cosa vuoi davvero.',
  'Oggi non serve un record: serve una spunta.',
  'Il tuo unico avversario è la scusa di oggi.',
  'Più forte, più sano, più sereno: un giorno alla volta.',
  'Le giornate storte esistono. Anche quelle contano.',
  'Bevi un bicchiere d’acqua e parti.',
  'Ogni volta che scegli di allenarti, voti per la persona che vuoi diventare.',
  'Il segreto è ricominciare ogni volta che ti fermi.',
  'Sorridi alla fatica: vuol dire che stai crescendo.',
  'Il miglior momento per iniziare era ieri. Il secondo è adesso.',
  'Non è il peso che alzi, è la voglia con cui torni.',
  'Fai oggi una cosa di cui domani sarai contento.',
  'Lento e costante vince la corsa.',
  'Il cambiamento non si vede in un giorno, ma si fa ogni giorno.',
  'Prenditi cura del tuo corpo: è l’unico posto in cui vivi.',
  'Un buon sonno è il primo allenamento della giornata.',
]

/** La frase del giorno (cambia a mezzanotte). */
export function fraseDelGiorno(data: string): string {
  const giorni = Math.floor(daGiorno(data).getTime() / 86_400_000) + 1
  return testo(FRASI[((giorni % FRASI.length) + FRASI.length) % FRASI.length])
}
