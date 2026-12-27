import { testo } from '../../app/versione'
import type { EsercizioPersonale } from '../../db/db'

export type Livello = 1 | 2 | 3
export const NOMI_LIVELLO: Record<Livello, string> = { 1: 'Principiante', 2: 'Intermedio', 3: 'Avanzato' }

/**
 * Un movimento di riscaldamento, stretching o mobilità.
 * - dinamico: prima della corsa, a ripetizioni, in movimento (non si tiene la posizione)
 * - statico: dopo la corsa, posizione tenuta a muscoli caldi
 * - mobilita: per articolazioni (anche, caviglie, schiena), in qualsiasi giorno
 * - palestra: allungamenti tenuti per la parte alta, dopo i pesi
 */
export interface Movimento {
  id: string
  nome: string
  tipo: 'dinamico' | 'statico' | 'mobilita' | 'palestra'
  livello: Livello
  zona: string
  principali: string[]
  modello?: string
  /** Secondi (per lato se perLato) oppure ripetizioni. */
  secondi?: number
  ripetizioni?: number
  perLato?: boolean
  passi: string[]
  attenzione: string
  personale?: boolean
}

const TUTTI: Movimento[] = [
  // ---------- prima della corsa: riscaldamento dinamico ----------
  { id: 'braccia', nome: 'Cerchi con le braccia', tipo: 'dinamico', livello: 1, zona: 'Spalle', principali: ['spalle'], modello: 'braccia', ripetizioni: 10,
    passi: ['In piedi, braccia tese.', 'Fai grandi cerchi in avanti, poi all’indietro.'], attenzione: 'Movimento ampio ma morbido, senza scatti.' },
  { id: 'cerchi-anche', nome: 'Cerchi con le anche', tipo: 'dinamico', livello: 1, zona: 'Anche', principali: ['glutei', 'flessori dell’anca'], modello: 'cerchiAnche', ripetizioni: 10,
    passi: ['Mani sui fianchi, piedi larghi come le spalle.', 'Disegna cerchi ampi col bacino, 5 per verso.'], attenzione: 'Le spalle restano ferme.' },
  { id: 'ginocchia-petto', nome: 'Ginocchia al petto camminando', tipo: 'dinamico', livello: 1, zona: 'Anche e glutei', principali: ['glutei'], modello: 'ginocchiaPetto', ripetizioni: 8, perLato: true,
    passi: ['Cammina e a ogni passo porta un ginocchio al petto.', 'Abbraccialo un istante salendo sulla punta dell’altro piede.'], attenzione: 'Schiena dritta, sguardo avanti.' },
  { id: 'calciata', nome: 'Calciata dietro', tipo: 'dinamico', livello: 1, zona: 'Quadricipiti', principali: ['quadricipiti'], modello: 'calciata', secondi: 30,
    passi: ['Corri sul posto piano.', 'Porta i talloni verso i glutei a ogni passo.'], attenzione: 'Appoggio leggero sull’avampiede.' },
  { id: 'punte-piedi', nome: 'Salite sulle punte', tipo: 'dinamico', livello: 1, zona: 'Polpacci e caviglie', principali: ['polpacci'], modello: 'puntePiedi', ripetizioni: 15,
    passi: ['In piedi, sali sulle punte e scendi.', 'Ritmo regolare, senza rimbalzare.'], attenzione: 'Utile se hai i polpacci rigidi: non saltarlo.' },
  { id: 'slanci', nome: 'Slanci della gamba', tipo: 'dinamico', livello: 2, zona: 'Femorali e anche', principali: ['femorali', 'flessori dell’anca'], modello: 'slanci', ripetizioni: 10, perLato: true,
    passi: ['Una mano al muro.', 'Slancia la gamba avanti e indietro, sempre più in alto.'], attenzione: 'Il busto resta fermo e dritto.' },
  { id: 'affondo-camminato', nome: 'Affondi camminati', tipo: 'dinamico', livello: 2, zona: 'Gambe', principali: ['quadricipiti', 'glutei'], modello: 'affondoCamminato', ripetizioni: 8, perLato: true,
    passi: ['Passo lungo in avanti, scendi col ginocchio dietro.', 'Risali e fai il passo con l’altra gamba.'], attenzione: 'Ginocchio davanti sopra la caviglia.' },
  { id: 'skip', nome: 'Skip (ginocchia alte)', tipo: 'dinamico', livello: 3, zona: 'Tutta la gamba', principali: ['flessori dell’anca', 'polpacci'], modello: 'skip', secondi: 20,
    passi: ['Corri sul posto portando le ginocchia all’altezza dei fianchi.', 'Braccia che seguono il ritmo.'], attenzione: 'Fallo per ultimo: alza i battiti prima di partire.' },

  // ---------- dopo la corsa: stretching statico ----------
  { id: 'quadricipite', nome: 'Allungamento quadricipiti', tipo: 'statico', livello: 1, zona: 'Davanti della coscia', principali: ['quadricipiti'], modello: 'quadricipite', secondi: 30, perLato: true,
    passi: ['In piedi, prendi la caviglia e porta il tallone al gluteo.', 'Ginocchia vicine, bacino leggermente in avanti.', 'Appoggiati al muro se serve.'], attenzione: 'Tensione piacevole, mai dolore.' },
  { id: 'polpaccio-muro', nome: 'Polpaccio al muro', tipo: 'statico', livello: 1, zona: 'Polpaccio', principali: ['polpacci'], modello: 'polpaccioMuro', secondi: 30, perLato: true,
    passi: ['Mani al muro, una gamba indietro tesa.', 'Tallone dietro ben a terra.', 'Porta il peso in avanti finché senti tirare il polpaccio.'], attenzione: 'Punta del piede dietro dritta, non girata in fuori.' },
  { id: 'femorali-seduto', nome: 'Femorali da seduto', tipo: 'statico', livello: 1, zona: 'Dietro della coscia', principali: ['femorali'], modello: 'femoraliSeduto', secondi: 30,
    passi: ['Seduto, gambe tese davanti.', 'Allunga le mani verso i piedi con la schiena il più dritta possibile.'], attenzione: 'Meglio ginocchia un po’ piegate che schiena curva.' },
  { id: 'flessori', nome: 'Flessori dell’anca in affondo', tipo: 'statico', livello: 1, zona: 'Davanti dell’anca', principali: ['flessori dell’anca'], modello: 'flessori', secondi: 30, perLato: true,
    passi: ['Un ginocchio a terra, l’altro piede davanti.', 'Spingi piano il bacino in avanti.', 'Stringi il gluteo della gamba dietro.'], attenzione: 'Metti un asciugamano sotto il ginocchio.' },
  { id: 'bambino', nome: 'Posizione del bambino', tipo: 'statico', livello: 1, zona: 'Schiena', principali: ['lombari', 'dorsali'], modello: 'bambino', secondi: 40,
    passi: ['In ginocchio, siediti sui talloni.', 'Allunga le braccia avanti e appoggia la fronte a terra.', 'Respira lento con la pancia.'], attenzione: 'Se le ginocchia fanno male, allarga le gambe.' },
  { id: 'figura4', nome: 'Glutei a figura 4', tipo: 'statico', livello: 2, zona: 'Glutei', principali: ['glutei'], modello: 'figura4', secondi: 30, perLato: true,
    passi: ['Sdraiato, una caviglia sopra il ginocchio opposto.', 'Tira verso di te la gamba di sotto.'], attenzione: 'Testa e spalle restano a terra.' },
  { id: 'farfalla', nome: 'Farfalla (adduttori)', tipo: 'statico', livello: 2, zona: 'Interno coscia', principali: ['adduttori'], modello: 'farfalla', secondi: 30,
    passi: ['Seduto, piante dei piedi unite.', 'Lascia scendere le ginocchia verso terra.', 'Puoi spingere piano coi gomiti.'], attenzione: 'Schiena dritta.' },
  { id: 'piccione', nome: 'Piccione', tipo: 'statico', livello: 3, zona: 'Glutei e anche', principali: ['glutei', 'flessori dell’anca'], modello: 'piccione', secondi: 45, perLato: true,
    passi: ['Da quadrupedia, porta un ginocchio avanti tra le mani, stinco di traverso.', 'Distendi l’altra gamba indietro.', 'Scendi col busto finché senti il gluteo.'], attenzione: 'Se il ginocchio fa male torna alla figura 4.' },

  // ---------- dopo la palestra: stretching per la parte alta ----------
  { id: 'appeso', nome: 'Appeso alla sbarra', tipo: 'palestra', livello: 1, zona: 'Dorsali e spalle', principali: ['dorsali', 'spalle'], modello: 'appeso', secondi: 20,
    passi: ['Prendi la sbarra un po’ più larga delle spalle e lasciati appendere, piedi che sfiorano terra se serve.', 'Spalle rilassate, lascia allungare i fianchi.', 'Respira lento.'], attenzione: 'Ottimo dopo le trazioni. Se le mani cedono, scendi prima.' },
  { id: 'petto-muro', nome: 'Petto al muro', tipo: 'palestra', livello: 1, zona: 'Petto e spalla davanti', principali: ['petto', 'spalle'], modello: 'pettoMuro', secondi: 30, perLato: true,
    passi: ['Di fianco al muro (o a un montante), braccio teso all’indietro, mano all’altezza della spalla.', 'Ruota piano il busto dalla parte opposta finché senti tirare il petto.'], attenzione: 'Niente strappi: se senti la spalla davanti pizzicare, abbassa la mano.' },
  { id: 'spalla-incrociata', nome: 'Spalla incrociata', tipo: 'palestra', livello: 1, zona: 'Spalla dietro', principali: ['spalle'], modello: 'spallaIncrociata', secondi: 30, perLato: true,
    passi: ['Porta un braccio teso davanti al petto, verso la spalla opposta.', 'Con l’altra mano tiralo piano sopra il gomito.'], attenzione: 'Spalle basse, lontane dalle orecchie.' },
  { id: 'tricipite', nome: 'Tricipite dietro la testa', tipo: 'palestra', livello: 1, zona: 'Tricipiti', principali: ['tricipiti'], modello: 'tricipiteTesta', secondi: 30, perLato: true,
    passi: ['Alza un braccio e piega il gomito: la mano scende dietro la nuca.', 'Con l’altra mano spingi piano il gomito verso la testa.'], attenzione: 'Schiena dritta, non inarcarla.' },
  { id: 'bicipiti-muro', nome: 'Bicipiti al muro', tipo: 'palestra', livello: 2, zona: 'Bicipiti e avambracci', principali: ['bicipiti', 'avambracci'], modello: 'bicipitiMuro', secondi: 30, perLato: true,
    passi: ['Di fianco al muro, braccio teso indietro a metà altezza, pollice in giù e palmo contro il muro.', 'Ruota il busto dalla parte opposta finché senti tirare il bicipite.'], attenzione: 'Gomito teso ma non bloccato.' },
  { id: 'dorsali-laterale', nome: 'Allungamento laterale', tipo: 'palestra', livello: 3, zona: 'Dorsali e fianchi', principali: ['dorsali'], modello: 'laterale', secondi: 30, perLato: true,
    passi: ['In piedi, gambe incrociate, un braccio sopra la testa.', 'Piegati di lato dalla parte opposta, allungando il braccio in alto e in fuori.'], attenzione: 'Il bacino resta fermo, non ruotare il busto.' },

  // ---------- mobilità ----------
  { id: 'gatto-mucca', nome: 'Gatto e mucca', tipo: 'mobilita', livello: 1, zona: 'Schiena', principali: ['lombari', 'schiena'], modello: 'gattoMucca', ripetizioni: 10,
    passi: ['A quattro zampe, mani sotto le spalle.', 'Inspirando inarca la schiena e guarda avanti.', 'Espirando arrotondala e guarda l’ombelico.'], attenzione: 'Movimento lento, segui il respiro.' },
  { id: 'caviglia-muro', nome: 'Caviglia al muro', tipo: 'mobilita', livello: 1, zona: 'Caviglie', principali: ['polpacci'], modello: 'cavigliaMuro', ripetizioni: 10, perLato: true,
    passi: ['In ginocchio davanti al muro, piede davanti a una mano di distanza.', 'Porta il ginocchio a toccare il muro senza alzare il tallone.', 'Allontana il piede un po’ alla volta.'], attenzione: 'Utilissimo per chi corre: caviglie mobili = meno guai ai polpacci.' },
  { id: 'ponte', nome: 'Ponte per i glutei', tipo: 'mobilita', livello: 1, zona: 'Glutei e bacino', principali: ['glutei'], modello: 'ponte', ripetizioni: 12,
    passi: ['Sdraiato, ginocchia piegate, piedi a terra.', 'Alza il bacino finché il corpo è dritto.', 'Tieni 2 secondi e scendi.'], attenzione: 'Spingi coi talloni.' },
  { id: 'toraciche', nome: 'Libro aperto (rotazioni del busto)', tipo: 'mobilita', livello: 1, zona: 'Schiena alta', principali: ['schiena'], modello: 'toraciche', ripetizioni: 8, perLato: true,
    passi: ['Sdraiato su un fianco, ginocchia piegate, braccia tese davanti.', 'Apri il braccio di sopra come la pagina di un libro.', 'Segui la mano con lo sguardo e torna.'], attenzione: 'Le ginocchia restano unite e a terra.' },
  { id: 'cane-giu', nome: 'Cane a testa in giù', tipo: 'mobilita', livello: 2, zona: 'Polpacci, femorali e spalle', principali: ['femorali', 'polpacci'], modello: 'caneGiu', secondi: 30,
    passi: ['Da quadrupedia alza il bacino formando una V rovesciata.', 'Spingi i talloni verso terra, un piede alla volta.'], attenzione: 'Ginocchia piegate se i femorali tirano troppo.' },
  { id: 'squat-profondo', nome: 'Squat profondo tenuto', tipo: 'mobilita', livello: 2, zona: 'Anche e caviglie', principali: ['adduttori', 'glutei'], modello: 'squatProfondo', secondi: 30,
    passi: ['Scendi in squat più in basso che puoi, talloni a terra.', 'Gomiti dentro le ginocchia, spingi in fuori.'], attenzione: 'Se i talloni si alzano, mettili su un libro.' },
  { id: 'ponte-una-gamba', nome: 'Ponte su una gamba', tipo: 'mobilita', livello: 3, zona: 'Glutei', principali: ['glutei'], modello: 'ponteUnaGamba', ripetizioni: 8, perLato: true,
    passi: ['Come il ponte, ma con una gamba tesa in aria.', 'Il bacino resta dritto, non si inclina.'], attenzione: 'Ottimo per la stabilità nella corsa.' },
  { id: 'grande-allungamento', nome: 'Il grande allungamento', tipo: 'mobilita', livello: 3, zona: 'Tutto il corpo', principali: ['flessori dell’anca', 'schiena'], modello: 'grandeAllungamento', ripetizioni: 5, perLato: true,
    passi: ['Affondo lungo, mano opposta a terra.', 'Ruota il busto e porta l’altro braccio al cielo.', 'Torna, cambia lato.'], attenzione: 'Ottimo anche come riscaldamento completo.' },
]
export const MOVIMENTI: Movimento[] = TUTTI.map((m) => ({ ...m, passi: m.passi.map(testo), attenzione: testo(m.attenzione) }))

export const NOMI_TIPO = { dinamico: 'Prima della corsa', statico: 'Dopo la corsa', palestra: 'Dopo la palestra', mobilita: 'Mobilità' } as const

export interface Routine {
  id: string
  nome: string
  descrizione: string
  tipo: Movimento['tipo']
  livello: Livello
  movimenti: string[]
  personale?: boolean
}

/** Le routine pronte: per tipo e per livello. Ogni livello aggiunge i movimenti del successivo. */
export function routinePronte(): Routine[] {
  const descr: Record<Movimento['tipo'], string> = {
    dinamico: 'Riscaldamento in movimento: muscoli caldi e articolazioni sciolte prima di correre.',
    statico: 'Allungamenti tenuti a muscoli caldi, subito dopo la corsa.',
    mobilita: 'Per anche, caviglie e schiena: va bene nei giorni di riposo o la sera.',
    palestra: 'Allungamenti tenuti a fine allenamento: parte alta, più le gambe che hai usato.',
  }
  // dopo la palestra servono anche le gambe: quadricipiti, femorali, glutei e schiena
  const gambe: Record<Livello, string[]> = { 1: ['quadricipite', 'femorali-seduto', 'bambino'], 2: ['quadricipite', 'femorali-seduto', 'figura4', 'bambino'], 3: ['quadricipite', 'femorali-seduto', 'figura4', 'bambino'] }
  const out: Routine[] = []
  for (const tipo of ['dinamico', 'statico', 'palestra', 'mobilita'] as const)
    for (const livello of [1, 2, 3] as Livello[])
      out.push({
        id: `${tipo}-${livello}`,
        nome: `${NOMI_TIPO[tipo]} · ${NOMI_LIVELLO[livello]}`,
        descrizione: descr[tipo],
        tipo,
        livello,
        movimenti: [
          ...MOVIMENTI.filter((m) => m.tipo === tipo && m.livello <= livello)
            // lo skip è l'ultimo del riscaldamento: alza i battiti appena prima di partire
            .sort((a, b) => (a.id === 'skip' ? 1 : b.id === 'skip' ? -1 : 0))
            .map((m) => m.id),
          ...(tipo === 'palestra' ? gambe[livello] : []),
        ],
      })
  return out
}

/** Durata con il livello: un po' più lunga salendo (stretching) o più ripetizioni. */
export function dose(m: Movimento, livello: Livello): { secondi?: number; ripetizioni?: number } {
  const f = livello === 1 ? 1 : livello === 2 ? 1.25 : 1.5
  return m.secondi ? { secondi: Math.round((m.secondi * f) / 5) * 5 } : { ripetizioni: Math.round((m.ripetizioni ?? 10) * f) }
}

/** «30 s per lato», «10 volte». */
export function descriviDose(m: Movimento, livello: Livello): string {
  const d = dose(m, livello)
  return `${d.secondi ? `${d.secondi} s` : `${d.ripetizioni} volte`}${m.perLato ? ' per lato' : ''}`
}

/** Quanto dura una routine in minuti (con 10 secondi di passaggio tra un movimento e l'altro). */
export function durataRoutine(r: Routine, trova: (id: string) => Movimento | undefined): number {
  let sec = 0
  for (const id of r.movimenti) {
    const m = trova(id)
    if (!m) continue
    const d = dose(m, r.livello)
    const una = d.secondi ?? (d.ripetizioni ?? 10) * 3
    sec += una * (m.perLato ? 2 : 1) + 10
  }
  return Math.max(1, Math.round(sec / 60))
}

export function daPersonale(p: EsercizioPersonale): Movimento {
  return {
    id: p.id,
    nome: p.nome,
    tipo: (p.gruppo as Movimento['tipo']) || 'mobilita',
    livello: 1,
    zona: p.principali.join(', ') || 'Personale',
    principali: p.principali,
    modello: p.attrezzo?.startsWith('figura:') ? p.attrezzo.slice(7) : undefined,
    secondi: p.durata,
    ripetizioni: p.durata ? undefined : (p.ripetizioni ?? 10),
    perLato: p.perLato,
    passi: p.passi,
    attenzione: '',
    personale: true,
  }
}

const PER_ID = new Map(MOVIMENTI.map((m) => [m.id, m]))
let personali = new Map<string, Movimento>()
export function impostaMovimentiPersonali(lista: EsercizioPersonale[]) {
  personali = new Map(lista.filter((p) => p.categoria === 'mobilita').map((p) => [p.id, daPersonale(p)]))
}
export const trovaMovimento = (id: string) => PER_ID.get(id) ?? personali.get(id)
export const tuttiIMovimenti = () => [...MOVIMENTI, ...personali.values()]
