import { pianoRispettato } from './pianoCibo'
import { passiTesto } from './passi'
import { eMalato, giorno, giornoDelPiano, pausaDi } from '../allenamento/piano'
import { settimanaDi } from '../allenamento/scambi'
import { fattoIl, type Dati } from '../coach/analisi'

export interface Obiettivo {
  id: string
  testo: string
  fatto: boolean
  /** es. «2 di 4» */
  dettaglio?: string
}

/** Tutti gli integratori della lista presi quel giorno? */
export function integratoriCompleti(d: Dati, data: string): { presi: number; totale: number } {
  const lista = d.integratori ?? []
  const presi = lista.filter((x) => d.presi?.[data]?.includes(x.id)).length
  return { presi, totale: lista.length }
}

/** Gli obiettivi di un giorno: integratori, allenamento, come stai e il piano alimentare. Nessuno se stavi male. */
export function obiettiviDelGiorno(d: Dati, data = giorno(d.oggi)): Obiettivo[] {
  const r: Obiettivo[] = []
  if (eMalato(d.piano, data)) return r
  const int = integratoriCompleti(d, data)
  if (int.totale) r.push({ id: 'integratori', testo: 'Prendi tutti gli integratori', fatto: int.presi >= int.totale, dettaglio: `${int.presi} di ${int.totale}` })
  const g = giornoDelPiano(d.piano, data)
  const f = fattoIl(d, data)
  const pausa = pausaDi(d.piano, data)
  r.push({
    id: 'allenamento',
    testo: pausa ? `${pausa}: goditi la giornata` : g.tipo === 'riposo' ? 'Giorno di riposo: recupera' : g.tipo === 'corsa' ? 'Fai la corsa' : g.tipo === 'mobilita' ? 'Fai la mobilità' : `Allenamento: ${g.nome}`,
    fatto: g.tipo === 'riposo' || f.fatto,
  })
  r.push({ id: 'umore', testo: 'Segna come stai', fatto: d.benessere.some((b) => b.id === data) })
  if (d.obiettivoPassi) {
    const n = d.passi?.[data] ?? 0
    r.push({ id: 'passi', testo: `Fai ${passiTesto(d.obiettivoPassi)} passi`, fatto: n >= d.obiettivoPassi, dettaglio: passiTesto(n) })
  }
  // il piano alimentare conta solo dai giorni in cui c'è (parte lunedì 21 dicembre)
  const cibo = pianoRispettato(d.pianoCibo, d.ciboFatti, data)
  if (cibo) r.push({ id: 'cibo', testo: 'Rispetta il piano alimentare', fatto: cibo.fatti >= cibo.totale, dettaglio: `${cibo.fatti} di ${cibo.totale}` })
  return r
}

/** La settimana: allenamenti fatti (in qualsiasi ordine) e giorni con tutti gli integratori. */
export function obiettiviDellaSettimana(d: Dati): { allenamenti: { fatti: number; previsti: number }; integratori: { giorni: number; passati: number }; cibo: { giorni: number; passati: number } } {
  const oggi = giorno(d.oggi)
  const giorni = settimanaDi(oggi)
  const previsti = giorni.filter((x) => giornoDelPiano(d.piano, x).tipo !== 'riposo').length
  // conta i giorni in cui hai fatto qualcosa, anche se non era quello del piano
  const fatti = giorni.filter((x) => x <= oggi && fattoIl(d, x).fatto).length
  const passati = giorni.filter((x) => x <= oggi && !eMalato(d.piano, x))
  const tot = (d.integratori ?? []).length
  return {
    allenamenti: { fatti: Math.min(fatti, previsti), previsti },
    integratori: { giorni: tot ? passati.filter((x) => integratoriCompleti(d, x).presi >= tot).length : 0, passati: passati.length },
    cibo: (() => {
      const conPiano = passati.map((x) => pianoRispettato(d.pianoCibo, d.ciboFatti, x)).filter((x) => x !== null)
      return { giorni: conPiano.filter((x) => x.fatti >= x.totale).length, passati: conPiano.length }
    })(),
  }
}
