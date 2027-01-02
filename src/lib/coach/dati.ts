import { leggiPianoCibo, pianoCiboTesto, pianoRispettato, tuttiIFatti } from '../diario/pianoCibo'
import { tutteLeCamminate } from '../diario/camminate'
import type { Salute } from '../diario/salute'
import { CICLO, inScarico, leggiRientriSaltati, leggiScarichiSaltati, settimanaCiclo } from '../allenamento/scarico'
import { db } from '../../db/db'
import { leggiIntegratori, PASTI, UMORI, tuttiIPasti, tuttiIPresi } from '../diario/diario'
import { kgMassimo, record } from '../allenamento/calcoli'
import { eMalato, giorno, haMiniScheda, leggiPiano, NOMI_GIORNI, NOMI_TIPO_GIORNO, numero, piuGiorni } from '../allenamento/piano'
import { formatoRitmo, NOMI_CORSA, ritmo } from '../corsa/corsa'
import { trovaEsercizio } from '../esercizi/catalogo'
import { puntiForti, serieDiGiorni, settimana, type Dati } from './analisi'

/** Le routine di mobilità fatte: in meta "mobilita:AAAA-MM-GG" = elenco di routine. */
export async function leggiMobilita(): Promise<{ data: string; routine: string }[]> {
  const righe = await db.meta.where('chiave').startsWith('mobilita:').toArray()
  return righe.flatMap((r) => ((r.valore as string[]) ?? []).map((routine) => ({ data: r.chiave.slice(9), routine })))
}

export async function segnaMobilita(routine: string, data = giorno()) {
  const chiave = `mobilita:${data}`
  const prima = ((await db.meta.get(chiave))?.valore as string[] | undefined) ?? []
  await db.meta.put({ chiave, valore: [...prima, routine] })
}

export async function caricaDati(oggi = new Date()): Promise<Dati> {
  const perData = async <T>(prefisso: string) => Object.fromEntries((await db.meta.where('chiave').startsWith(prefisso).toArray()).map((r) => [r.chiave.slice(prefisso.length), r.valore as T])) as Record<string, T>
  const [sedute, corse, misure, benessere, piano, mobilita, pasti, integratori, presi, pianoCibo, ciboFatti, scarichiSaltati, rientriSaltati, camminate, salute, acqua] = await Promise.all([
    db.sedute.toArray(),
    db.corse.toArray(),
    db.misure.toArray(),
    db.benessere.toArray(),
    leggiPiano(),
    leggiMobilita(),
    tuttiIPasti(),
    leggiIntegratori(),
    tuttiIPresi(),
    leggiPianoCibo(),
    tuttiIFatti(),
    leggiScarichiSaltati(),
    leggiRientriSaltati(),
    tutteLeCamminate(),
    perData<Salute>('salute:'),
    perData<number>('acqua:'),
  ])
  return { sedute, corse, misure, benessere, piano, mobilita, oggi, pasti, integratori, presi, pianoCibo, ciboFatti, scarichiSaltati, rientriSaltati, camminate, salute, acqua }
}

/** I dati della persona in testo, per il coach con l'intelligenza artificiale. */
export function profiloTesto(d: Dati, nome: string, eta?: number): string {
  const r: string[] = []
  if (nome) r.push(`Nome: ${nome}.`)
  if (eta) r.push(`Età: ${eta} anni.`)
  r.push(`Oggi è ${d.oggi.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`)
  r.push('Piano settimanale:')
  d.piano.giorni.forEach((g, i) => {
    const dett =
      g.tipo === 'palestra'
        ? g.esercizi.map((v) => `${trovaEsercizio(v.esercizio)?.nome ?? v.esercizio} ${v.serie}×${v.rip}${v.superserie ? ` (superserie ${v.superserie})` : ''}`).join(', ')
        : g.tipo === 'corsa'
          ? `${NOMI_CORSA[g.corsa?.tipo ?? 'facile']} ${g.corsa?.km ?? 0} km${haMiniScheda(g) ? `, poi gambe a corpo libero: ${g.esercizi.map((v) => `${trovaEsercizio(v.esercizio)?.nome ?? v.esercizio} ${v.serie}×${v.rip}`).join(', ')}` : ''}`
          : ''
    r.push(`- ${NOMI_GIORNI[i]}: ${NOMI_TIPO_GIORNO[g.tipo]}${g.nome && g.nome !== NOMI_TIPO_GIORNO[g.tipo] ? ` «${g.nome}»` : ''}${dett ? `: ${dett}` : ''}`)
  })
  const esercizi = [...new Set(d.sedute.map((s) => s.esercizio))]
  if (esercizi.length) {
    r.push('Carichi (ultima seduta; record di peso):')
    for (const id of esercizi) {
      const st = d.sedute.filter((s) => s.esercizio === id).sort((a, b) => a.data.localeCompare(b.data))
      const u = st[st.length - 1]
      const lavoro = u.serie.filter((x) => x.fatta && !x.riscaldamento)
      if (!lavoro.length) continue
      r.push(`- ${trovaEsercizio(id)?.nome ?? id}: ${u.data} ${lavoro.map((x) => `${numero(x.kg)}×${x.rip}`).join(', ')}; record ${numero(record(st).kg)} kg; ${st.length} sedute${u.voto ? `; l’ultima volta si sentiva ${u.voto}/10` : ''}.`)
    }
  }
  const corse = [...d.corse].sort((a, b) => b.data.localeCompare(a.data))
  if (corse.length) {
    r.push(`Corse: ${corse.length} in tutto, ${numero(Math.round(corse.reduce((t, c) => t + c.km, 0)))} km. Ultime:`)
    const riga = (c: (typeof corse)[number]) =>
      `- ${c.data}: ${NOMI_CORSA[c.tipo]} ${numero(c.km)} km in ${Math.round(c.minuti)} min (${formatoRitmo(ritmo(c))}/km)${c.fcMedia ? `, battito medio ${c.fcMedia}` : ''}${c.voto ? `, si sentiva ${c.voto}/10` : c.fatica ? `, fatica ${c.fatica}/10` : ''}.${c.note ? ` Nota: ${c.note}` : ''}`
    for (const c of corse.slice(0, 6)) r.push(riga(c))
    // le corse con una nota restano sempre davanti al coach, anche dopo mesi: servono a fargli vedere i progressi
    const daRicordare = corse.slice(6).filter((c) => c.note)
    if (daRicordare.length) {
      r.push('Corse da ricordare (punti di riferimento per confrontare i progressi):')
      for (const c of daRicordare.slice(0, 10)) r.push(riga(c))
    }
  }
  const misure = [...d.misure].sort((a, b) => a.id.localeCompare(b.id))
  const ultimaPeso = misure.filter((m) => m.peso).pop()
  if (ultimaPeso) r.push(`Peso: ${numero(ultimaPeso.peso!)} kg (${ultimaPeso.id}).`)
  const ultimeMisure = misure[misure.length - 1]
  if (ultimeMisure && (ultimeMisure.vita || ultimeMisure.petto))
    r.push(`Misure (${ultimeMisure.id}): ${[['vita', ultimeMisure.vita], ['petto', ultimeMisure.petto], ['braccio', ultimeMisure.braccio], ['coscia', ultimeMisure.coscia], ['fianchi', ultimeMisure.fianchi]].filter(([, v]) => v).map(([k, v]) => `${k} ${v} cm`).join(', ')}.`)
  const ben = d.benessere.filter((b) => b.id >= giorno(piuGiorni(d.oggi, -7))).sort((a, b) => a.id.localeCompare(b.id))
  if (ben.length) {
    r.push('Come sta (ultimi 7 giorni):')
    for (const b of ben) r.push(`- ${b.id}: ${b.sonnoOre ? `dormito ${b.sonnoOre} ore, ` : ''}umore ${UMORI[b.umore - 1]?.toLowerCase() ?? b.umore}${b.voto ? ` (${b.voto} su 10)` : ''}${b.dolori.length ? `, dolori: ${b.dolori.join(', ')}` : ''}.`)
  }
  const pasti = (d.pasti ?? []).filter(([data]) => data >= giorno(piuGiorni(d.oggi, -7)))
  if (pasti.length) {
    r.push('Cosa ha mangiato (ultimi 7 giorni):')
    for (const [data, p] of pasti) r.push(`- ${data}: ${PASTI.filter((x) => p[x.id]?.length).map((x) => `${x.nome.toLowerCase()}: ${p[x.id]!.join(', ')}`).join('; ')}.`)
  }
  r.push(...pianoCiboTesto(d.pianoCibo ?? null, giorno(d.oggi)))
  const rispetto = Array.from({ length: 7 }, (_, i) => giorno(piuGiorni(d.oggi, -i)))
    .filter((g) => !eMalato(d.piano, g) || d.ciboFatti?.[g]?.length)
    .map((g) => [g, pianoRispettato(d.pianoCibo, d.ciboFatti, g)] as const)
    .filter(([, x]) => x)
  if (rispetto.length) {
    r.push('Piano alimentare rispettato (pasti spuntati, ultimi 7 giorni):')
    for (const [g, x] of rispetto) r.push(`- ${g}: ${x!.fatti} pasti su ${x!.totale}${x!.fatti === x!.totale ? ' (tutto rispettato)' : ''}.`)
  }
  if (d.integratori?.length) {
    r.push('Integratori che prende:')
    const giorni = Array.from({ length: 7 }, (_, i) => giorno(piuGiorni(d.oggi, -i))).filter((g) => !eMalato(d.piano, g) || d.presi?.[g]?.length)
    for (const x of d.integratori) {
      const n = giorni.filter((g) => d.presi?.[g]?.includes(x.id)).length
      if (x.extra) r.push(`- ${x.nome}, solo quando serve (${x.quando.toLowerCase()}): preso ${n} ${n === 1 ? 'volta' : 'volte'} negli ultimi 7 giorni.`)
      else r.push(`- ${x.nome}, ${x.quando.toLowerCase()}: preso ${n} giorni su ${giorni.length}${d.presi?.[giorno(d.oggi)]?.includes(x.id) ? ' (oggi sì)' : ' (oggi non ancora)'}.`)
    }
  }
  const camminate = Object.entries(d.camminate ?? {}).filter(([g]) => g >= giorno(piuGiorni(d.oggi, -6))).sort()
  if (camminate.length) r.push(`Camminate (ultimi 7 giorni): ${camminate.map(([g, km]) => `${g}: ${numero(km)} km`).join(', ')}.`)
  const malato = (d.piano.malato ?? []).filter((g) => g >= giorno(piuGiorni(d.oggi, -28)))
  if (malato.length) r.push(`Giorni in cui stava male (non contano, non vanno considerati saltati): ${malato.join(', ')}.`)
  const ciclo = settimanaCiclo(giorno(d.oggi))
  if (ciclo) r.push(inScarico(giorno(d.oggi), d.scarichiSaltati) ? 'Questa è la settimana di scarico: pesi all’85%, una serie in meno, corse più corte.' : `Settimana ${ciclo} di ${CICLO} del ciclo (la ${CICLO} è di scarico).`)
  const s = settimana(d, d.oggi)
  r.push(`Questa settimana: ${s.fatti} allenamenti su ${s.previsti} previsti finora, ${numero(s.km)} km di corsa, ${s.mobilita} routine di mobilità.`)
  r.push(`Giorni di fila rispettando il piano: ${serieDiGiorni(d)}. Routine di stretching e mobilità in tutto: ${d.mobilita.length}.`)
  const forti = puntiForti(d)
  if (forti.length) r.push(`Punti forti: ${forti.join(' ')}`)
  const fermi = d.sedute.length ? '' : 'Non ha ancora segnato sedute in palestra.'
  if (fermi) r.push(fermi)
  return r.join('\n')
}

export { kgMassimo }
