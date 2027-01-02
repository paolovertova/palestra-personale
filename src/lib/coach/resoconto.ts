import { ACQUA_AL_GIORNO } from '../diario/acqua'
import { pianoRispettato } from '../diario/pianoCibo'
import { PASSI_AL_GIORNO, scriviPassi } from '../diario/salute'
import { massimale, serieLavoro, volumeSeduta } from '../allenamento/calcoli'
import { daGiorno, eMalato, giorno, giornoDelPiano, lunediDi, numero, piuGiorni } from '../allenamento/piano'
import { formatoRitmo } from '../corsa/corsa'
import { trovaEsercizio } from '../esercizi/catalogo'
import { CURA_DAL, curaDelGiorno, fattaNelGiorno, vociContate } from '../mobilita/cura'
import { eserciziFermi, fattoIl, type Dati, type Punto } from './analisi'

export type Periodo = 'settimana' | 'mese'
export type Tono = 'bene' | 'medio' | 'poco'
export type IdArea = 'allenamenti' | 'corsa' | 'forza' | 'cura' | 'sonno' | 'passi' | 'acqua' | 'cibo'

/** Una voce della pagella. */
export interface Area {
  id: IdArea
  nome: string
  valore: string
  tono: Tono
  /** Da 0 a 1: quanto è piena la barra. */
  quota: number
  nota: string
  /** La differenza col periodo prima, già scritta («+1,2 km»). */
  confronto?: { testo: string; meglio: boolean }
}

export interface Resoconto {
  da: string
  /** L'ultimo giorno (compreso). */
  a: string
  inCorso: boolean
  titolo: string
  sintesi: string
  aree: Area[]
  bene: string[]
  /** La cosa sola da fare adesso, e quelle da tenere d'occhio. */
  mossa: Punto
  occhio: Punto[]
  scoperte: string[]
  /** Cosa non si può dire perché non è stato segnato. */
  mancano: string[]
}

const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0)
const uno = (n: number) => numero(Math.round(n * 10) / 10)
const ore = (h: number) => `${Math.floor(Math.round(h * 60) / 60)} h ${String(Math.round(h * 60) % 60).padStart(2, '0')}`
const tono = (q: number, alto = 0.8, basso = 0.5): Tono => (q >= alto ? 'bene' : q >= basso ? 'medio' : 'poco')
const giorni = (n: number) => `${n} ${n === 1 ? 'giorno' : 'giorni'}`

/** Il primo e l'ultimo giorno della settimana o del mese che contiene la data. */
export function estremi(periodo: Periodo, quando: Date): { da: string; a: string } {
  if (periodo === 'settimana') return { da: giorno(lunediDi(quando)), a: giorno(piuGiorni(lunediDi(quando), 6)) }
  return { da: giorno(new Date(quando.getFullYear(), quando.getMonth(), 1)), a: giorno(new Date(quando.getFullYear(), quando.getMonth() + 1, 0)) }
}
/** Il periodo di prima (n = -1) o di dopo. */
export function spostaPeriodo(periodo: Periodo, quando: Date, n: number): Date {
  return periodo === 'settimana' ? piuGiorni(quando, 7 * n) : new Date(quando.getFullYear(), quando.getMonth() + n, 1)
}

const elenco = (da: string, a: string) => {
  const out: string[] = []
  for (let x = daGiorno(da); giorno(x) <= a; x = piuGiorni(x, 1)) out.push(giorno(x))
  return out
}

/** I numeri grezzi di una fila di giorni. */
function conti(d: Dati, date: string[]) {
  const oggi = giorno(d.oggi)
  const si = new Set(date)
  const sani = date.filter((x) => !eMalato(d.piano, x))
  const fatti = sani.map((x) => ({ x, ...fattoIl(d, x) }))
  // oggi si conta solo se è già fatto: la giornata non è finita
  const previsti = fatti.filter((f) => f.previsto && (f.fatto || f.x < oggi))
  const sedute = d.sedute.filter((s) => si.has(s.data) && serieLavoro(s).length)
  const corse = d.corse.filter((c) => si.has(c.data) && c.km > 0)
  const notti = date.map((x) => d.salute?.[x]?.sonnoOre ?? d.benessere.find((b) => b.id === x)?.sonnoOre).filter((h): h is number => !!h)
  const passi = date.filter((x) => x < oggi || (d.salute?.[x]?.passi ?? 0) >= PASSI_AL_GIORNO).map((x) => d.salute?.[x]?.passi).filter((p): p is number => !!p)
  const acqua = date.filter((x) => x < oggi || (d.acqua?.[x] ?? 0) >= ACQUA_AL_GIORNO).map((x) => d.acqua?.[x]).filter((m): m is number => !!m)
  const cibo = date.filter((x) => x < oggi).map((x) => pianoRispettato(d.pianoCibo, d.ciboFatti, x)).filter((c) => !!c && c.fatti > 0) as { fatti: number; totale: number }[]
  let curaFatta = 0
  let curaPrevista = 0
  let risvegli = 0
  for (const x of sani) {
    if (x < CURA_DAL) continue
    const r = d.mobilita.filter((m) => m.data === x).map((m) => m.routine)
    const voci = vociContate(curaDelGiorno(giornoDelPiano(d.piano, x)), r)
    const n = voci.filter((v) => fattaNelGiorno(r, v.momento)).length
    if (x === oggi && n < voci.length) curaPrevista += n
    else curaPrevista += voci.length
    curaFatta += n
    if (fattaNelGiorno(r, 'mobilita')) risvegli++
  }
  const minuti = corse.reduce((t, c) => t + c.minuti, 0)
  const km = corse.reduce((t, c) => t + c.km, 0)
  return {
    date, previsti: previsti.length, fatti: previsti.filter((f) => f.fatto).length, saltati: previsti.filter((f) => !f.fatto).map((f) => f.x),
    sedute, giorniPesi: new Set(sedute.filter((s) => !s.mini).map((s) => s.data)).size, volume: sedute.reduce((t, s) => t + volumeSeduta(s), 0),
    corse, km, ritmo: km ? minuti / km : 0, notti, passi, acqua, cibo, curaFatta, curaPrevista, risvegli,
  }
}

/** Ogni esercizio del periodo contro il meglio dei 60 giorni prima (massimale stimato, così contano anche le ripetizioni in più). */
function forza(d: Dati, da: string, a: string) {
  const indietro = giorno(piuGiorni(daGiorno(da), -60))
  const meglio = (ss: Dati['sedute']) => Math.max(0, ...ss.flatMap((s) => serieLavoro(s).map((x) => (x.kg ? massimale(x.kg, x.rip) : x.rip))))
  const su: string[] = []
  let pari = 0
  let giu = 0
  for (const id of new Set(d.sedute.filter((s) => s.data >= da && s.data <= a && serieLavoro(s).length).map((s) => s.esercizio))) {
    const stesse = d.sedute.filter((s) => s.esercizio === id)
    const prima = meglio(stesse.filter((s) => s.data >= indietro && s.data < da))
    if (!prima) continue
    const q = meglio(stesse.filter((s) => s.data >= da && s.data <= a)) / prima - 1
    if (q > 0.01) su.push(`${trovaEsercizio(id)?.nome ?? id} +${Math.max(1, Math.round(q * 100))}%`)
    else if (q < -0.03) giu++
    else pari++
  }
  return { su, pari, giu, totale: su.length + pari + giu }
}

/** I legami tra sonno, voti e allenamenti negli ultimi 60 giorni: si dicono solo con abbastanza giorni da una parte e dall'altra. */
export function scoperte(d: Dati, fino = giorno(d.oggi)): string[] {
  const da = giorno(piuGiorni(daGiorno(fino), -60))
  const dentro = (x: string) => x >= da && x <= fino
  const out: string[] = []
  const notte = (x: string) => d.salute?.[x]?.sonnoOre ?? d.benessere.find((b) => b.id === x)?.sonnoOre
  const voti = new Map<string, number[]>()
  for (const s of [...d.sedute, ...d.corse]) if (s.voto && dentro(s.data)) voti.set(s.data, [...(voti.get(s.data) ?? []), s.voto])
  const conSonno = [...voti].map(([x, v]) => ({ ore: notte(x), voto: media(v) })).filter((x): x is { ore: number; voto: number } => !!x.ore)
  const tanto = conSonno.filter((x) => x.ore >= 7).map((x) => x.voto)
  const poco = conSonno.filter((x) => x.ore < 7).map((x) => x.voto)
  if (tanto.length >= 3 && poco.length >= 3) {
    const diff = media(tanto) - media(poco)
    if (diff >= 0.7) out.push(`Quando dormi almeno 7 ore ti alleni meglio: voto medio ${uno(media(tanto))}, contro ${uno(media(poco))} quando dormi meno.`)
    else if (Math.abs(diff) < 0.4) out.push(`Anche quando dormi meno di 7 ore i tuoi voti restano simili (${uno(media(poco))} contro ${uno(media(tanto))}).`)
  }
  const umori = d.benessere.filter((b) => dentro(b.id) && !eMalato(d.piano, b.id))
  const attivo = (x: string) => d.sedute.some((s) => s.data === x && serieLavoro(s).length) || d.corse.some((c) => c.data === x)
  const si = umori.filter((b) => attivo(b.id)).map((b) => b.umore)
  const no = umori.filter((b) => !attivo(b.id)).map((b) => b.umore)
  if (si.length >= 4 && no.length >= 4 && media(si) - media(no) >= 0.4) out.push(`Nei giorni in cui ti alleni stai meglio: ${uno(media(si))} su 5, contro ${uno(media(no))} negli altri.`)
  return out
}

/** Il resoconto ragionato di una settimana o di un mese. Nel periodo in corso il confronto è a parità di giorni. */
export function resocontoDi(d: Dati, periodo: Periodo, quando = d.oggi): Resoconto {
  const oggi = giorno(d.oggi)
  const { da, a } = estremi(periodo, quando)
  const inCorso = oggi >= da && oggi <= a
  const date = elenco(da, inCorso ? oggi : a)
  const c = conti(d, date)
  const prima = estremi(periodo, spostaPeriodo(periodo, quando, -1))
  const giorniPrima = elenco(prima.da, prima.a)
  const p = conti(d, inCorso ? giorniPrima.slice(0, date.length) : giorniPrima)
  const f = forza(d, da, a)
  const aree: Area[] = []
  const mancano: string[] = []
  const diff = (ora: number, allora: number, scrivi: (n: number) => string, soglia: number) =>
    allora && Math.abs(ora - allora) >= soglia ? { testo: `${ora > allora ? '+' : '−'}${scrivi(Math.abs(ora - allora))}`, meglio: ora > allora } : undefined

  if (c.previsti) {
    const r = c.fatti / c.previsti
    aree.push({ id: 'allenamenti', nome: 'Allenamenti', valore: `${c.fatti} su ${c.previsti}`, quota: r, tono: tono(r, 0.8, 0.6), nota: r === 1 ? 'Tutto quello in programma.' : `${c.saltati.length} ${c.saltati.length === 1 ? 'saltato' : 'saltati'}.` })
  }
  if (c.km) {
    const conRitmo = p.ritmo && Math.abs(c.ritmo - p.ritmo) >= 0.05 ? `, ${formatoRitmo(Math.abs(c.ritmo - p.ritmo))} ${c.ritmo < p.ritmo ? 'più veloce' : 'più lento'}` : ''
    // di più non è sempre meglio: oltre un terzo in più in un colpo è un salto da tenere d'occhio
    const salto = p.km >= 5 && c.km > p.km * 1.33
    aree.push({ id: 'corsa', nome: 'Corsa', valore: `${uno(c.km)} km`, quota: Math.min(1, p.km ? c.km / p.km : 1), tono: salto ? 'medio' : 'bene', nota: `${c.corse.length} ${c.corse.length === 1 ? 'uscita' : 'uscite'} a ${formatoRitmo(c.ritmo)}/km${conRitmo}.`, confronto: diff(c.km, p.km, (n) => `${uno(n)} km`, 0.2) })
  }
  if (c.giorniPesi) {
    const r = f.totale ? (f.su.length + f.pari) / f.totale : 1
    aree.push({ id: 'forza', nome: 'Forza', valore: f.totale ? `${f.su.length} in crescita` : `${c.giorniPesi} ${c.giorniPesi === 1 ? 'seduta' : 'sedute'}`, quota: r, tono: f.totale ? (f.su.length > f.giu || (!f.giu && f.pari) ? 'bene' : f.giu > f.su.length + f.pari ? 'poco' : 'medio') : 'bene', nota: f.totale ? `${[f.pari ? `${f.pari} ${f.pari === 1 ? 'stabile' : 'stabili'}` : '', f.giu ? `${f.giu} in calo` : ''].filter(Boolean).join(', ') || 'Nessuno in calo'}. ${uno(c.volume / 1000)} tonnellate in tutto.` : `${uno(c.volume / 1000)} tonnellate in tutto.` })
  }
  if (c.curaPrevista) {
    const r = c.curaFatta / c.curaPrevista
    aree.push({ id: 'cura', nome: 'Mobilità e postura', valore: `${c.curaFatta} su ${c.curaPrevista}`, quota: r, tono: tono(r, 0.6, 0.3), nota: `Risveglio fatto ${c.risvegli} ${c.risvegli === 1 ? 'mattina' : 'mattine'} su ${date.filter((x) => x >= CURA_DAL).length}.` })
  }
  if (c.notti.length) {
    const m = media(c.notti)
    aree.push({ id: 'sonno', nome: 'Sonno', valore: ore(m), quota: Math.min(1, m / 8), tono: m >= 7 ? 'bene' : m >= 6.3 ? 'medio' : 'poco', nota: `In media, su ${c.notti.length} ${c.notti.length === 1 ? 'notte' : 'notti'}.`, confronto: p.notti.length ? diff(m, media(p.notti), (n) => `${Math.round(n * 60)} min`, 0.17) : undefined })
  } else mancano.push('sonno')
  if (c.passi.length) {
    const m = media(c.passi)
    const ok = c.passi.filter((x) => x >= PASSI_AL_GIORNO).length
    aree.push({ id: 'passi', nome: 'Passi', valore: scriviPassi(Math.round(m / 10) * 10), quota: Math.min(1, m / PASSI_AL_GIORNO), tono: tono(m / PASSI_AL_GIORNO, 1, 0.7), nota: `Media al giorno. Obiettivo preso ${ok} ${ok === 1 ? 'volta' : 'volte'} su ${c.passi.length}.`, confronto: p.passi.length ? diff(m, media(p.passi), (n) => scriviPassi(Math.round(n / 10) * 10), 300) : undefined })
  } else if (d.salute) mancano.push('passi')
  if (c.acqua.length) {
    const ok = c.acqua.filter((x) => x >= ACQUA_AL_GIORNO).length
    aree.push({ id: 'acqua', nome: 'Acqua', valore: `${uno(media(c.acqua) / 1000)} l`, quota: Math.min(1, media(c.acqua) / ACQUA_AL_GIORNO), tono: tono(ok / c.acqua.length, 0.7, 0.35), nota: `Media al giorno. I ${ACQUA_AL_GIORNO / 1000} litri presi ${ok} ${ok === 1 ? 'volta' : 'volte'} su ${c.acqua.length}.` })
  } else if (d.acqua) mancano.push('acqua')
  if (c.cibo.length) {
    const r = c.cibo.reduce((t, x) => t + x.fatti, 0) / c.cibo.reduce((t, x) => t + x.totale, 0)
    aree.push({ id: 'cibo', nome: 'Pasti del piano', valore: `${Math.round(r * 100)}%`, quota: r, tono: tono(r, 0.8, 0.55), nota: `Su ${giorni(c.cibo.length)} ${c.cibo.length === 1 ? 'segnato' : 'segnati'}.` })
  } else if (d.pianoCibo) mancano.push('pasti')

  // cosa è andato bene, dal più importante
  const bene: string[] = []
  if (c.previsti >= 2 && c.fatti === c.previsti) bene.push(`Hai fatto tutti e ${c.previsti} gli allenamenti in programma.`)
  if (f.su.length) bene.push(`Più forte in: ${f.su.slice(0, 3).join(', ')}.`)
  const lunga = Math.max(0, ...c.corse.map((x) => x.km))
  if (lunga && d.corse.some((x) => x.data < da) && lunga > Math.max(0, ...d.corse.filter((x) => x.data < da).map((x) => x.km))) bene.push(`La tua corsa più lunga di sempre: ${numero(lunga)} km.`)
  if (c.notti.length >= 3 && media(c.notti) >= 7) bene.push(`Dormi bene: ${ore(media(c.notti))} di media.`)
  if (c.risvegli >= Math.max(3, date.length * 0.6)) bene.push(`Il risveglio del mattino sta diventando un’abitudine: ${c.risvegli} volte.`)
  if (c.passi.length >= 3 && media(c.passi) >= PASSI_AL_GIORNO) bene.push(`Sopra i ${scriviPassi(PASSI_AL_GIORNO)} passi di media.`)

  // cosa migliorare, in ordine di peso: la prima diventa «la mossa»
  const punti: Punto[] = []
  const dolori = new Map<string, number>()
  for (const b of d.benessere) if (date.includes(b.id)) for (const x of b.dolori) dolori.set(x, (dolori.get(x) ?? 0) + 1)
  const male = [...dolori].sort((x, y) => y[1] - x[1])[0]
  if (male && male[1] >= (periodo === 'settimana' ? 2 : 4))
    punti.push({ testo: `Hai segnato «${male[0].toLowerCase()}» ${male[1]} volte. Togli gli esercizi che lo svegliano e accorcia le corse finché passa; se dopo due settimane è uguale, fallo vedere.` })
  const giorniSaltati = c.saltati.map((x) => giornoDelPiano(d.piano, x).nome.toLowerCase())
  if (c.saltati.length >= 2 && c.fatti / c.previsti < 0.7)
    punti.push({ testo: `Hai saltato ${c.saltati.length} allenamenti (${[...new Set(giorniSaltati)].slice(0, 2).join(', ')}). Non recuperarli tutti insieme: scegli i due giorni sicuri e parti da quelli.`, link: { percorso: '/piano', nome: 'Guarda il piano' } })
  if (p.km >= 5 && c.km > p.km * 1.33) punti.push({ testo: `Da ${uno(p.km)} a ${uno(c.km)} km è un salto grosso. Tieni gli stessi km per una settimana prima di salire ancora.`, link: { percorso: '/corsa', nome: 'Le tue corse' } })
  if (c.notti.length >= 3 && media(c.notti) < 6.5) punti.push({ testo: `Dormi ${ore(media(c.notti))} di media: è la cosa che ti frena di più. Spegni lo schermo mezz’ora prima e prova la routine «Sera tranquilla».`, link: { percorso: '/mobilita', nome: 'Sera tranquilla' } })
  const fermo = eserciziFermi(d)[0]
  if (fermo) punti.push({ testo: `${trovaEsercizio(fermo.id)?.nome ?? fermo.id} è fermo a ${numero(fermo.kg)} kg da 3 sedute. Per due settimane fai ${fermo.voce.serie + 1} serie da ${Math.max(5, fermo.voce.rip - 2)}, poi riprova a salire.`, link: { percorso: `/esercizi/${fermo.id}`, nome: 'Guarda lo storico' } })
  const mattine = date.filter((x) => x >= CURA_DAL).length
  if (c.curaPrevista >= 6 && c.curaFatta / c.curaPrevista < 0.4 && c.risvegli >= mattine * 0.6) punti.push({ testo: 'Il risveglio ormai ti viene da solo: aggiungi «Ginocchia forti» nei giorni di riposo, bastano dieci minuti due volte a settimana.', link: { percorso: '/mobilita', nome: 'Apri la routine' } })
  else if (c.curaPrevista >= 6 && c.curaFatta / c.curaPrevista < 0.4) punti.push({ testo: `Mobilità e postura: ${c.curaFatta} volte su ${c.curaPrevista}. Non puntare a tutto: fai solo il risveglio, ogni mattina, per sette giorni.`, link: { percorso: '/mobilita', nome: 'Apri il risveglio' } })
  if (c.passi.length >= 3 && media(c.passi) < PASSI_AL_GIORNO * 0.85) punti.push({ testo: `Ti mancano circa ${scriviPassi(Math.round((PASSI_AL_GIORNO - media(c.passi)) / 100) * 100)} passi al giorno: una camminata di ${Math.max(10, Math.round((PASSI_AL_GIORNO - media(c.passi)) / 550) * 5)} minuti dopo cena li copre.` })
  if (c.acqua.length >= 3 && c.acqua.filter((x) => x >= ACQUA_AL_GIORNO).length / c.acqua.length < 0.4) punti.push({ testo: 'L’acqua arriva tardi: bevi il primo mezzo litro entro metà mattina e il resto viene da solo.' })
  if (c.cibo.length >= 3 && c.cibo.reduce((t, x) => t + x.fatti, 0) / c.cibo.reduce((t, x) => t + x.totale, 0) < 0.55) punti.push({ testo: 'Il piano dei pasti ti sta stretto: cambia i pasti che salti sempre, invece di rincorrerli.', link: { percorso: '/cibo', nome: 'Cambia i pasti' } })
  if (c.saltati.length === 1 && !punti.length) punti.push({ testo: `È saltato solo: ${giorniSaltati[0]}. Va bene così, riparti dal prossimo senza recuperarlo.`, link: { percorso: '/', nome: 'Vai a Oggi' } })
  const vuoto = !c.fatti && !c.km && !c.giorniPesi
  const mossa: Punto = punti[0] ?? (vuoto ? { testo: 'Riparti piano: il prossimo allenamento in programma, anche accorciato.', link: { percorso: '/', nome: 'Vai a Oggi' } } : { testo: 'Non cambiare niente: continua con lo stesso ritmo e lascia salire i carichi un po’ alla volta.' })

  const r = c.previsti ? c.fatti / c.previsti : 0
  const nome = periodo === 'settimana' ? 'Settimana' : 'Mese'
  const titolo = vuoto ? (c.previsti ? `${nome} ferm${periodo === 'settimana' ? 'a' : 'o'}` : 'Ancora tutto da scrivere') : r === 1 ? (inCorso ? 'Sei in linea' : `${nome} pien${periodo === 'settimana' ? 'a' : 'o'}`) : r >= 0.75 ? 'Molto bene' : r >= 0.5 ? 'A metà strada' : c.previsti ? 'Si può fare di più' : 'Hai fatto più del previsto'
  const pezzi = [c.km ? `${uno(c.km)} km di corsa` : '', c.giorniPesi ? `${c.giorniPesi} ${c.giorniPesi === 1 ? 'volta' : 'volte'} in palestra` : ''].filter(Boolean)
  const malati = date.filter((x) => eMalato(d.piano, x)).length
  const passo = p.previsti >= 2 && c.previsti >= 2 ? c.fatti / c.previsti - p.fatti / p.previsti : 0
  const dellaltro = `del${periodo === 'settimana' ? 'la settimana' : ' mese'} prima`
  const sintesi = [
    pezzi.length ? `${inCorso ? 'Finora ' : ''}${pezzi.join(' e ')}.` : 'Nessun allenamento segnato.',
    passo > 0.1 ? `Meglio ${dellaltro}.` : passo < -0.1 ? `Un po’ meno ${dellaltro}.` : '',
    malati ? `${giorni(malati)} di malattia, non ${malati === 1 ? 'contato' : 'contati'}.` : '',
  ].filter(Boolean).join(' ')

  return { da, a, inCorso, titolo, sintesi, aree, bene: bene.slice(0, 4), mossa, occhio: punti.slice(1, 3), scoperte: scoperte(d, inCorso ? oggi : a), mancano }
}

/** Il resoconto della settimana in testo, per il coach e la voce. */
export function resoconto(d: Dati, quando = d.oggi, periodo: Periodo = 'settimana'): string {
  const r = resocontoDi(d, periodo, quando)
  return [
    `${r.titolo}. ${r.sintesi}`,
    ...r.aree.map((x) => `${x.nome}: ${x.valore}${x.confronto ? ` (${x.confronto.testo})` : ''}. ${x.nota}`),
    ...(r.bene.length ? [`Cosa è andato bene: ${r.bene.join(' ')}`] : []),
    ...r.scoperte,
    `La prossima mossa: ${r.mossa.testo}`,
  ].join('\n')
}
