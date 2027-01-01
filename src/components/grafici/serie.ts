import { ROSA } from '../../app/versione'
import { kgMassimo } from '../../lib/allenamento/calcoli'
import { dataBreve, daGiorno, giorno, numero } from '../../lib/allenamento/piano'
import type { Dati } from '../../lib/coach/analisi'
import { formatoRitmo, ritmo } from '../../lib/corsa/corsa'
import { FORZA, PARTENZA_CORSA, PESO, RITMO_ORA, TAPPE, type Correzioni } from '../../lib/obiettivi/anno'
import type { Punto } from './Linea'

export type IdSerie = 'distanza' | 'ritmo' | 'trazioni-kg' | 'dip-kg' | 'peso'

/** Una cosa che sta migliorando (o no): i punti veri, il traguardo e come raccontarla. */
export interface Serie {
  id: IdSerie
  titolo: string
  breve: string
  punti: Punto[]
  colore: string
  valore: string
  unita: string
  formatta: (v: number) => string
  descrizione: string
  /** Dove vuoi arrivare e per quando: il grafico ci disegna la strada. */
  meta?: { x: number; y: number; nome: string }
  fascia?: { da: number; a: number }
  alContrario?: boolean
  cambio?: { testo: string; su: boolean }
  vuoto: { testo: string; link: string; nome: string }
}

const uno = (n: number) => numero(Math.round(n * 10) / 10)
const quando = (data: string) => daGiorno(data).getTime()
const diff = (p: Punto[]) => (p.length > 1 ? p[p.length - 1].y - p[0].y : 0)
const kgCambio = (n: number) => (Math.abs(n) >= 0.1 ? { testo: `${uno(Math.abs(n))} kg ${n > 0 ? 'in più' : 'in meno'} dall’inizio`, su: n > 0 } : undefined)

/** Nella versione rosa niente traguardi (sono quelli di Paolo per il 2027): solo l'andamento. */
export function serieAndamento(d: Pick<Dati, 'corse' | 'sedute' | 'misure' | 'oggi'>, c: Correzioni): Record<IdSerie, Serie> {
  const oggi = giorno(d.oggi)
  const corse = [...d.corse].filter((x) => x.km > 0 && x.minuti > 0).sort((a, b) => a.data.localeCompare(b.data))

  // la distanza: un punto ogni volta che allunghi la corsa più lunga, più quello di oggi
  const distanza: Punto[] = []
  let km = 0
  for (const x of corse.filter((x) => ROSA || x.data >= PARTENZA_CORSA)) {
    if (x.km <= km) continue
    km = x.km
    distanza.push({ x: quando(x.data), y: km, etichetta: `${dataBreve(x.data)}: ${numero(km)} km` })
  }
  const tappa = TAPPE.find((t) => km < t.km) ?? TAPPE[TAPPE.length - 1]

  const ritmi: Punto[] = corse.filter((x) => x.km >= 1 && x.tipo !== 'ripetute').map((x) => ({ x: quando(x.data), y: ritmo(x), etichetta: `${dataBreve(x.data)}: ${formatoRitmo(ritmo(x))} al km su ${numero(x.km)} km` }))
  const secondi = Math.round(diff(ritmi) * 60)

  const zavorra = (id: 'trazioni-kg' | 'dip-kg'): Serie => {
    const punti = d.sedute
      .filter((s) => s.esercizio === (id === 'trazioni-kg' ? 'trazioni-zavorrate' : 'dip-zavorrati') && kgMassimo(s) > 0)
      .sort((a, b) => a.data.localeCompare(b.data))
      .map((s) => ({ x: quando(s.data), y: kgMassimo(s), etichetta: `${dataBreve(s.data)}: +${numero(kgMassimo(s))} kg` }))
    const kg = c.traguardi?.[id] || FORZA[id].traguardo
    return {
      id, punti, titolo: FORZA[id].nome, breve: id === 'trazioni-kg' ? 'Trazioni' : 'Dip', colore: 'var(--g-forza)', unita: 'kg',
      valore: punti.length ? `+${numero(punti[punti.length - 1].y)}` : '',
      formatta: (v) => `+${numero(v)} kg`,
      descrizione: `Zavorra: ${FORZA[id].nome}`,
      meta: ROSA ? undefined : { x: quando('2027-08-31'), y: kg, nome: `+${numero(kg)} kg` },
      cambio: kgCambio(diff(punti)),
      vuoto: { testo: 'Appena segni una serie con la cintura, la strada parte da lì.', link: '/', nome: 'Vai a Oggi' },
    }
  }

  const pesi: Punto[] = d.misure.filter((m) => m.peso).sort((a, b) => a.id.localeCompare(b.id)).map((m) => ({ x: quando(m.id), y: m.peso!, etichetta: `${dataBreve(m.id)}: ${uno(m.peso!)} kg` }))

  return {
    distanza: {
      id: 'distanza', titolo: 'La corsa più lunga', breve: 'Distanza', punti: distanza, colore: 'var(--g-corsa)', unita: 'km',
      valore: distanza.length ? numero(km) : '',
      formatta: (v) => `${numero(v)} km`,
      descrizione: 'La tua corsa più lunga, nel tempo',
      meta: ROSA ? undefined : { x: Math.max(quando(tappa.quando), quando(oggi)), y: tappa.km, nome: tappa.nome },
      cambio: diff(distanza) ? { testo: `${numero(diff(distanza))} km in più dall’inizio`, su: true } : undefined,
      vuoto: { testo: 'Segna la prima corsa e la strada parte da lì.', link: '/corsa', nome: 'Segna una corsa' },
    },
    ritmo: {
      id: 'ritmo', titolo: 'Ritmo di corsa', breve: 'Ritmo', punti: ritmi, colore: 'var(--g-corsa)', unita: 'al km', alContrario: true,
      valore: ritmi.length ? formatoRitmo(ritmi[ritmi.length - 1].y) : '',
      formatta: (v) => `${formatoRitmo(v)} al km`,
      descrizione: 'Ritmo medio delle corse, in alto è più veloce',
      meta: ROSA ? undefined : { x: quando('2027-12-31'), y: RITMO_ORA, nome: '6:00 al km' },
      cambio: secondi ? { testo: `${Math.abs(secondi)} secondi al km più ${secondi < 0 ? 'veloce' : 'lento'} dall’inizio`, su: secondi < 0 } : undefined,
      vuoto: { testo: 'Segna la prima corsa e la linea parte da lì.', link: '/corsa', nome: 'Segna una corsa' },
    },
    'trazioni-kg': zavorra('trazioni-kg'),
    'dip-kg': zavorra('dip-kg'),
    peso: {
      id: 'peso', titolo: 'Peso', breve: 'Peso', punti: pesi, colore: 'var(--g-peso)', unita: 'kg', fascia: ROSA ? undefined : PESO,
      valore: pesi.length ? uno(pesi[pesi.length - 1].y) : '',
      formatta: (v) => `${uno(v)} kg`,
      descrizione: 'Peso del corpo',
      meta: ROSA ? undefined : { x: quando('2027-12-31'), y: (PESO.da + PESO.a) / 2, nome: `${PESO.da}-${PESO.a} kg` },
      cambio: kgCambio(diff(pesi)),
      vuoto: { testo: 'Pesati una volta al mese, a fine mese, la mattina a digiuno.', link: '/corpo', nome: 'Segna il peso' },
    },
  }
}
