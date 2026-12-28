import type { Barra } from '../../components/grafici/Barre'
import type { Punto } from '../../components/grafici/Linea'
import { kgMassimo, serieLavoro } from '../allenamento/calcoli'
import { eMalato, dataBreve, daGiorno, giorno, numero, piuGiorni } from '../allenamento/piano'
import { formatoRitmo, ritmo } from '../corsa/corsa'
import { trovaEsercizio } from '../esercizi/catalogo'
import { UMORI } from '../diario/diario'
import { settimana, type Dati } from './analisi'


/**
 * I grafici che il Coach sa mostrare. Li calcola l'app dai dati veri: il Coach (o le regole) sceglie solo quale.
 * Un id è "km", "peso", ... oppure "carico:<esercizio>".
 */
export const GRAFICI = {
  km: 'Km di corsa per settimana',
  corse: 'Km di ogni corsa',
  ritmo: 'Ritmo delle corse',
  allenamenti: 'Allenamenti fatti per settimana',
  peso: 'Peso',
  sonno: 'Ore di sonno',
  umore: 'Umore',
  integratori: 'Integratori presi negli ultimi 7 giorni',
} as const

export type Grafico =
  | { titolo: string; tipo: 'linea'; punti: Punto[]; formatta: (v: number) => string; min?: number; max?: number; colore?: string }
  | { titolo: string; tipo: 'barre'; barre: Barra[]; massimo?: number }

const ts = (data: string) => daGiorno(data).getTime()

/** Calcola un grafico. Senza dati abbastanza torna null. */
export function calcolaGrafico(d: Dati, id: string): Grafico | null {
  const otto = Array.from({ length: 8 }, (_, k) => settimana(d, piuGiorni(d.oggi, -7 * (7 - k))))
  const etichettaSett = (da: string, k: number) => (k === 7 ? 'Questa settimana' : `Dal ${dataBreve(da)}`)
  const corse = [...d.corse].sort((a, b) => a.data.localeCompare(b.data))
  switch (id) {
    case 'km':
      return { titolo: GRAFICI.km, tipo: 'barre', barre: otto.map((s, k) => ({ chiave: s.da, etichetta: etichettaSett(s.da, k), valore: s.km, testo: `${numero(s.km)} km`, colore: 'var(--corsa)' })) }
    case 'allenamenti':
      return {
        titolo: GRAFICI.allenamenti,
        tipo: 'barre',
        massimo: Math.max(1, ...otto.map((s) => s.previsti)),
        barre: otto.map((s, k) => ({ chiave: s.da, etichetta: etichettaSett(s.da, k), valore: s.fatti, testo: `${s.fatti}/${s.previsti}`, dettaglio: `${s.palestra} palestra, ${s.corse} corse, ${s.mobilita} mobilità` })),
      }
    case 'corse':
      return corse.length < 2 ? null : { titolo: GRAFICI.corse, tipo: 'linea', colore: 'var(--corsa)', formatta: (v) => `${numero(Math.round(v * 10) / 10)} km`, punti: corse.map((c) => ({ x: ts(c.data), y: c.km, etichetta: dataBreve(c.data) })) }
    case 'ritmo': {
      const r = corse.filter((c) => c.km > 0 && c.minuti > 0)
      return r.length < 2 ? null : { titolo: GRAFICI.ritmo, tipo: 'linea', colore: 'var(--corsa)', formatta: (v) => `${formatoRitmo(v)}/km`, punti: r.map((c) => ({ x: ts(c.data), y: ritmo(c), etichetta: `${dataBreve(c.data)}, ${numero(c.km)} km` })) }
    }
    case 'peso': {
      const m = d.misure.filter((x) => x.peso).sort((a, b) => a.id.localeCompare(b.id))
      return m.length < 2 ? null : { titolo: GRAFICI.peso, tipo: 'linea', formatta: (v) => `${numero(Math.round(v * 10) / 10)} kg`, punti: m.map((x) => ({ x: ts(x.id), y: x.peso!, etichetta: dataBreve(x.id) })) }
    }
    case 'sonno': {
      const b = d.benessere.filter((x) => x.sonnoOre && x.id >= giorno(piuGiorni(d.oggi, -60))).sort((a, c) => a.id.localeCompare(c.id))
      return b.length < 2 ? null : { titolo: GRAFICI.sonno, tipo: 'linea', formatta: (v) => `${numero(Math.round(v * 2) / 2)} h`, punti: b.map((x) => ({ x: ts(x.id), y: x.sonnoOre!, etichetta: dataBreve(x.id) })) }
    }
    case 'umore': {
      const b = d.benessere.filter((x) => x.id >= giorno(piuGiorni(d.oggi, -60))).sort((a, c) => a.id.localeCompare(c.id))
      return b.length < 2
        ? null
        : { titolo: GRAFICI.umore, tipo: 'linea', min: 1, max: 5, formatta: (v) => UMORI[Math.min(4, Math.max(0, Math.round(v) - 1))], punti: b.map((x) => ({ x: ts(x.id), y: x.umore, etichetta: dataBreve(x.id) })) }
    }
    case 'integratori': {
      const lista = d.integratori ?? []
      if (!lista.length) return null
      const giorni = Array.from({ length: 7 }, (_, i) => giorno(piuGiorni(d.oggi, -i))).filter((g) => !eMalato(d.piano, g) || d.presi?.[g]?.length)
      return {
        titolo: GRAFICI.integratori,
        tipo: 'barre',
        massimo: Math.max(1, giorni.length),
        barre: lista.map((x) => {
          const n = giorni.filter((g) => d.presi?.[g]?.includes(x.id)).length
          // con due voci uguali (la creatina mattina e sera) si aggiunge l'ultima parola di «quando»
          const doppio = lista.filter((y) => y.nome === x.nome).length > 1
          return { chiave: x.id, etichetta: doppio ? `${x.nome} ${x.quando.split(/\s+/).pop()!.toLowerCase()}` : x.nome, valore: n, testo: x.extra ? (n === 1 ? '1 volta' : `${n} volte`) : `${n}/${giorni.length}`, dettaglio: x.quando }
        }),
      }
    }
  }
  if (id.startsWith('carico:')) {
    const es = id.slice(7)
    const st = d.sedute.filter((s) => s.esercizio === es && serieLavoro(s).length).sort((a, b) => a.data.localeCompare(b.data))
    const nome = trovaEsercizio(es)?.nome ?? es
    if (st.length < 2) return null
    const conPeso = st.some((s) => kgMassimo(s) > 0)
    return {
      titolo: conPeso ? `${nome}: peso massimo` : `${nome}: ripetizioni migliori`,
      tipo: 'linea',
      formatta: (v) => (conPeso ? `${numero(v)} kg` : `${Math.round(v)} rip`),
      punti: st.map((s) => ({ x: ts(s.data), y: conPeso ? kgMassimo(s) : Math.max(...serieLavoro(s).map((x) => x.rip)), etichetta: dataBreve(s.data) })),
    }
  }
  return null
}

/** Quale grafico chiede la domanda, senza intelligenza artificiale («fammi vedere il peso», «grafico della panca»). */
export function graficiDaDomanda(d: Dati, domanda: string): string[] {
  const t = domanda.toLowerCase()
  const r: string[] = []
  if (/ritmo|passo|veloc/.test(t)) r.push('ritmo')
  else if (/\bkm\b|chilometr|cors[ae]|corr/.test(t)) r.push(/ogni|singol|tutte/.test(t) ? 'corse' : 'km')
  if (/peso|pes[ao] corporeo|bilancia|dimagr|ingrass/.test(t) && !/che pesi|pesi metto/.test(t)) r.push('peso')
  if (/sonno|dorm/.test(t)) r.push('sonno')
  if (/umore|come sto|felic|trist/.test(t)) r.push('umore')
  if (/integrator|vitamin|creatin|zinco/.test(t)) r.push('integratori')
  if (/allenament|costan|settiman/.test(t) && !r.length) r.push('allenamenti')
  // un esercizio nominato: il grafico dei suoi pesi
  const fatti = [...new Set(d.sedute.map((s) => s.esercizio))]
  const es = fatti.find((id) => {
    const n = (trovaEsercizio(id)?.nome ?? id).toLowerCase()
    return t.includes(n) || n.split(/\s+/).some((p) => p.length > 4 && t.includes(p))
  })
  if (es) r.push(`carico:${es}`)
  return [...new Set(r)]
}

/** Toglie dal testo del Coach i segnaposto [grafico:id] e li restituisce a parte. */
export function estraiGrafici(testo: string): { testo: string; grafici: string[] } {
  const grafici: string[] = []
  const pulito = testo.replace(/\[\s*grafico\s*:\s*([a-z0-9:_-]+)\s*\]/gi, (_, id: string) => {
    grafici.push(id.toLowerCase())
    return ''
  })
  return { testo: pulito.replace(/\n{3,}/g, '\n\n').trim(), grafici: [...new Set(grafici)] }
}

/** Per le istruzioni del Coach: i grafici che può chiedere. */
export function elencoGrafici(d: Dati): string {
  const es = [...new Set(d.sedute.map((s) => s.esercizio))]
  return [...Object.entries(GRAFICI).map(([id, nome]) => `[grafico:${id}] = ${nome}`), ...es.map((id) => `[grafico:carico:${id}] = pesi di ${trovaEsercizio(id)?.nome ?? id}`)].join('\n')
}
