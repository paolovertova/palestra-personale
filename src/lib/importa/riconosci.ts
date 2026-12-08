import { tuttiGliEsercizi } from '../esercizi/catalogo'
import { senzaAccenti } from './formato'

/** Il nome ridotto all'osso: minuscolo, senza accenti né punteggiatura. */
export const chiaveNome = (t: string) =>
  senzaAccenti(t)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/**
 * Parole che riconoscono un esercizio del catalogo, dalle più specifiche alle più generiche.
 * Ogni voce: l'id e i modi in cui si scrive (basta che uno sia contenuto nel nome).
 */
const SINONIMI: [string, string[]][] = [
  ['curl-martello', ['martello', 'hammer']],
  ['panca-inclinata', ['inclinata', 'incline', 'panca 30', 'panca 45']],
  ['croci', ['croci', 'crocifiss', 'fly', 'pectoral', 'pec deck', 'peck deck', 'butterfly']],
  ['chest', ['chest press', 'chest', 'distensioni alla macchina', 'panca alla macchina', 'spinte petto macchina']],
  ['panca', ['panca piana', 'bench press', 'distensioni su panca', 'panca bilanciere', 'panca']],
  ['dip', ['dip', 'parallele']],
  ['push', ['pushdown', 'push down', 'push-down', 'tricipiti al cavo', 'tricipiti ai cavi', 'tricipiti cavo', 'estensioni tricipiti', 'french press', 'tricipiti']],
  ['alzate', ['alzate laterali', 'alzate', 'lateral raise', 'laterali']],
  ['lat', ['lat machine', 'lat pulldown', 'pulldown', 'pull down', 'lat']],
  ['trazioni', ['trazioni', 'pull up', 'pullup', 'chin up', 'chinup']],
  ['pulley', ['pulley', 'seated row', 'low row', 'rematore al cavo', 'rematore cavo', 'pulley basso']],
  ['rem', ['rematore', 'row']],
  ['lento-manubri', ['lento con manubri', 'lento manubri', 'lento avanti', 'military press', 'lento']],
  ['spalle', ['shoulder press', 'spinte spalle', 'spalle macchina', 'spalle']],
  ['hip-thrust', ['hip thrust', 'hipthrust', 'ponte glutei', 'glute bridge', 'ponte']],
  ['leg-curl', ['leg curl', 'legcurl', 'femorali']],
  ['leg-ext', ['leg extension', 'leg ext', 'legext', 'quadricipiti macchina']],
  ['leg', ['leg press', 'legpress', 'pressa']],
  ['stacco', ['stacco rumeno', 'stacchi rumeni', 'rumeno', 'rdl', 'stacco', 'deadlift']],
  ['affondi', ['affondi', 'affondo', 'lunges', 'lunge', 'bulgar']],
  ['squat', ['squat']],
  ['polpacci', ['polpacci', 'calf', 'calves']],
  ['plank', ['plank']],
  ['crunch', ['crunch', 'addominali', 'addome', 'sit up']],
  ['curl', ['curl con manubri', 'curl manubri', 'curl bicipiti', 'bicipiti', 'curl']],
]

/** Trova l'esercizio dell'app che corrisponde a un nome scritto a mano (o undefined). */
export function riconosci(nome: string): string | undefined {
  const k = chiaveNome(nome)
  if (!k) return undefined
  // prima: lo stesso nome di un esercizio (anche personale)
  const uguale = tuttiGliEsercizi().find((e) => chiaveNome(e.nome) === k)
  if (uguale) return uguale.id
  const parole = ` ${k} `
  // le parole corte devono esserci intere («lat» non è «lato»); le lunghe anche come inizio («crocifisse»)
  const presente = (m: string) => parole.includes(m.length >= 5 ? ` ${m}` : ` ${m} `)
  for (const [id, modi] of SINONIMI) if (modi.some((m) => presente(chiaveNome(m)))) return id
  return undefined
}
