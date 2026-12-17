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
  ['trazioni-zavorrate', ['trazioni zavorrat', 'trazioni prone zavorrat', 'trazioni supine zavorrat', 'pull up zavorrat', 'trazioni con zavorra', 'trazioni con peso', 'weighted pull', 'weighted chin']],
  ['dip-zavorrati', ['dip zavorrat', 'dip alle parallele zavorrat', 'dip con zavorra', 'dip con peso', 'weighted dip']],
  ['goblet-squat', ['goblet', 'squat con kettlebell', 'squat con la kettlebell', 'squat kettlebell', 'squat con manubrio al petto']],
  ['alzate-posteriori', ['alzate posteriori', 'alzata posteriore', 'deltoidi posteriori', 'deltoide posteriore', 'rear delt', 'reverse fly']],
  ['knee-tuck', ['knee tuck', 'tuck da seduto', 'ginocchia al petto da seduto', 'raccolte da seduto']],
  ['russian-twist', ['russian twist', 'torsioni con kettlebell', 'torsioni del busto', 'twist con kettlebell']],
  ['wide-chest', ['wide chest', 'chest press larga', 'chest press presa larga', 'chest larga']],
  ['leg-curl-seduto', ['leg curl seduto', 'leg curl da seduto', 'seated leg curl', 'femorali seduto', 'femorali da seduto', 'macchina femorali']],
  ['palla-medica', ['palla medica', 'slam ball', 'medicine ball', 'medball', 'lancio della palla', 'lanci della palla', 'palla a terra']],
  ['leg-raise', ['leg raise', 'alzate gambe', 'sollevamento gambe', 'sollevamenti gambe', 'hanging leg', 'knee raise', 'ginocchia al petto alla sbarra']],
  ['camminata-laterale', ['camminata laterale', 'passi laterali', 'monster walk', 'band walk', 'lateral walk', 'side walk']],
  ['clamshell', ['clamshell', 'clam shell', 'conchiglia']],
  ['plank-laterale', ['plank laterale', 'side plank', 'plank sul fianco']],
  ['step-up', ['step up', 'stepup', 'salita sul gradino', 'salite sullo step', 'salita sulla panca']],
  ['spinte-inclinate', ['spinte inclinate', 'spinta inclinata', 'incline chest press', 'chest press inclinata', 'inclinate alla macchina', 'inclinata alla macchina', 'incline press machine']],
  ['piegamenti', ['piegamenti', 'flessioni', 'push up', 'pushup', 'piegamento']],
  ['french-press', ['french press', 'estensioni sopra la testa', 'skull crusher', 'overhead extension']],
  ['ponte-glutei', ['ponte glutei', 'ponte per i glutei', 'glute bridge', 'ponte']],
  ['curl-martello', ['martello', 'hammer']],
  ['panca-inclinata', ['inclinata', 'incline', 'panca 30', 'panca 45']],
  ['croci', ['croci', 'crocifiss', 'fly', 'pectoral', 'pec deck', 'peck deck', 'butterfly']],
  ['chest', ['chest press', 'chest', 'distensioni alla macchina', 'panca alla macchina', 'spinte petto macchina']],
  ['panca', ['panca piana', 'bench press', 'distensioni su panca', 'panca bilanciere', 'panca']],
  ['dip', ['dip', 'parallele']],
  ['push', ['pushdown', 'push down', 'push-down', 'tricipiti al cavo', 'tricipiti ai cavi', 'tricipiti cavo', 'estensioni tricipiti', 'tricipiti']],
  ['alzate-cavo', ['alzate laterali al cavo', 'alzata laterale al cavo', 'alzate al cavo', 'alzata al cavo', 'alzate laterali ai cavi', 'cable lateral raise']],
  ['alzate', ['alzate laterali', 'alzate', 'lateral raise', 'laterali']],
  ['lat', ['lat machine', 'lat pulldown', 'pulldown', 'pull down', 'lat']],
  ['trazioni', ['trazioni', 'pull up', 'pullup', 'chin up', 'chinup']],
  ['pulley', ['pulley', 'seated row', 'low row', 'rematore al cavo', 'rematore cavo', 'pulley basso']],
  ['rem', ['rematore', 'row']],
  ['lento-manubri', ['lento con manubri', 'lento manubri', 'lento avanti', 'military press', 'lento']],
  ['spalle', ['shoulder press', 'spinte spalle', 'spalle macchina', 'spalle']],
  ['hip-thrust', ['hip thrust', 'hipthrust']],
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
