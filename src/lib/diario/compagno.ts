import { leggiMeta, scriviMeta } from '../../db/db'
import { eMalato } from '../allenamento/piano'
import { serieLavoro } from '../allenamento/calcoli'
import type { Dati } from '../coach/analisi'
import { integratoriCompleti, obiettiviDelGiorno } from './obiettivi'
import { pianoRispettato } from './pianoCibo'

/* Il drago che cresce con te. I punti non si salvano: si rifanno ogni volta da quello che hai segnato, quindi vale anche il passato e non si perdono mai. */

export const leggiNome = () => leggiMeta<string>('compagno-nome', 'Zeus')
export const salvaNome = (nome: string) => scriviMeta('compagno-nome', nome.trim().slice(0, 16))

/** Le trasformazioni: a che livello arrivano cosa portano e i loro colori. */
export const FORME = [
  { nome: 'Cucciolo', da: 1, porta: 'Nero come l’inchiostro, criniera di fuoco rosso.', colori: ['#1b1a21', '#c42a1c'] },
  { nome: 'Giovane', da: 4, porta: 'Il fuoco diventa azzurro, le corna si allungano.', colori: ['#1b1a21', '#2f9bff'] },
  { nome: 'Forte', da: 9, porta: 'Fiamme viola, la criniera si allunga.', colori: ['#1b1a21', '#8a4dff'] },
  { nome: 'Campione', da: 15, porta: 'Fiamme d’oro, conquista la perla magica.', colori: ['#1b1a21', '#ffb52e'] },
  { nome: 'Leggenda', da: 22, porta: 'Bianco e oro, col fuoco rosso.', colori: ['#f4eee2', '#d8331f'] },
]
/** Quanto è grande a un certo livello, da 0 a 1: cresce un pochino a ogni livello. */
export const etaDi = (livello: number) => Math.min(1, (livello - 1) / 21)
export const formaDi = (livello: number) => FORME.findLastIndex((f) => livello >= f.da)

/** I punti che servono per arrivare a un livello: ognuno costa un po' più del precedente. */
export const puntiPer = (livello: number) => 20 * livello * (livello - 1)
export const PUNTI = { palestra: 30, corsa: 20, km: 4, mobilita: 10, kmCammino: 2, stella: 5, integratori: 5, cibo: 10, umore: 3, perfetta: 15 }

export interface Crescita {
  punti: number
  oggi: number
  livello: number
  forma: number
  /** Punti fatti dentro questo livello, e quanti ne servono in tutto. */
  fatti: number
  servono: number
  /** Da 0 a 1: la palestra gli fa le zampe più grosse. */
  forza: number
  palestre: number
  km: number
}

export function crescita(d: Dati, stelle: Record<string, string[]>): Crescita {
  const palestre = new Set(d.sedute.filter((s) => !s.mini && serieLavoro(s).length > 0).map((s) => s.data))
  const perGiorno = new Map<string, number>()
  const piu = (data: string, n: number) => perGiorno.set(data, (perGiorno.get(data) ?? 0) + n)
  palestre.forEach((x) => piu(x, PUNTI.palestra))
  const corse = new Map<string, number>()
  d.corse.forEach((c) => corse.set(c.data, (corse.get(c.data) ?? 0) + c.km))
  corse.forEach((km, x) => piu(x, PUNTI.corsa + Math.round(km * PUNTI.km)))
  new Set(d.mobilita.map((m) => m.data)).forEach((x) => piu(x, PUNTI.mobilita))
  Object.entries(d.camminate ?? {}).forEach(([x, km]) => piu(x, Math.min(20, Math.round(km * PUNTI.kmCammino))))
  Object.entries(stelle).forEach(([x, l]) => piu(x, Math.min(3, l.length) * PUNTI.stella))
  d.benessere.forEach((b) => piu(b.id, PUNTI.umore))
  const giorni = new Set([...perGiorno.keys(), ...Object.keys(d.presi ?? {}), ...Object.keys(d.ciboFatti ?? {})])
  giorni.forEach((x) => {
    const i = integratoriCompleti(d, x)
    if (i.totale && i.presi >= i.totale) piu(x, PUNTI.integratori)
    const c = pianoRispettato(d.pianoCibo, d.ciboFatti, x)
    if (c && c.fatti >= c.totale) piu(x, PUNTI.cibo)
    if (!eMalato(d.piano, x) && obiettiviDelGiorno(d, x).every((o) => o.fatto)) piu(x, PUNTI.perfetta)
  })
  const punti = [...perGiorno.values()].reduce((a, b) => a + b, 0)
  let livello = 1
  while (puntiPer(livello + 1) <= punti) livello++
  const km = [...corse.values()].reduce((a, b) => a + b, 0)
  const g = d.oggi
  return {
    punti,
    oggi: perGiorno.get(`${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, '0')}-${String(g.getDate()).padStart(2, '0')}`) ?? 0,
    livello,
    forma: formaDi(livello),
    fatti: punti - puntiPer(livello),
    servono: puntiPer(livello + 1) - puntiPer(livello),
    forza: 1 - Math.exp(-palestre.size / 40),
    palestre: palestre.size,
    km: Math.round(km * 10) / 10,
  }
}
