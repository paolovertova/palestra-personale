import { ROSA } from '../../app/versione'
import type { Seduta, Serie, Sensazione } from '../../db/db'
import type { Esercizio } from '../esercizi/catalogo'
import type { VocePiano } from './piano'

/** Arrotonda al peso caricabile più vicino (2,5 kg di default). */
export const arrotonda = (kg: number, passo = 2.5) => Math.round(kg / passo) * passo

/** Massimale stimato (formula di Epley): il peso che alzeresti una volta sola. */
export function massimale(kg: number, rip: number): number {
  if (kg <= 0 || rip <= 0) return 0
  if (rip === 1) return kg
  return Math.round(kg * (1 + rip / 30) * 10) / 10
}

/** Le serie che contano: fatte e non di riscaldamento. */
export const serieLavoro = (s: Seduta) => s.serie.filter((x) => x.fatta && !x.riscaldamento)
export const kgMassimo = (s: Seduta) => Math.max(0, ...serieLavoro(s).map((x) => x.kg))
export const massimaleSeduta = (s: Seduta) => Math.max(0, ...serieLavoro(s).map((x) => massimale(x.kg, x.rip)))
export const volumeSeduta = (s: Seduta) => serieLavoro(s).reduce((t, x) => t + x.kg * x.rip, 0)

/**
 * Serie di riscaldamento prima del peso di lavoro: 50% × 8 e 70% × 5
 * (solo dai 20 kg in su; per i pesi leggeri basta la prima serie fatta piano).
 */
export function riscaldamento(kgLavoro: number, passo = 2.5): Serie[] {
  if (kgLavoro < 20) return []
  return [
    { kg: arrotonda(kgLavoro * 0.5, passo), rip: 8, fatta: false, riscaldamento: true },
    { kg: arrotonda(kgLavoro * 0.7, passo), rip: 5, fatta: false, riscaldamento: true },
  ]
}

/**
 * Quali dischi mettere per lato sul bilanciere (20 kg di default).
 * Restituisce i dischi e quanto manca se il peso non si può fare esatto.
 */
export function dischi(totale: number, bilanciere = 20, disponibili = [25, 20, 15, 10, 5, 2.5, 1.25]): { perLato: number[]; resto: number } {
  let lato = Math.max(0, (totale - bilanciere) / 2)
  const perLato: number[] = []
  for (const d of disponibili)
    while (lato >= d - 1e-9) {
      perLato.push(d)
      lato -= d
    }
  return { perLato, resto: Math.round(lato * 2 * 100) / 100 }
}

export interface Consiglio {
  kg: number
  rip: number
  /** Cosa fare e perché, in una frase. */
  testo: string
  tipo: 'inizio' | 'sali' | 'resta' | 'scendi' | 'fermo' | 'leggera'
}

/**
 * Il carico per oggi (doppia progressione): se l'ultima volta hai fatto tutte le ripetizioni
 * in tutte le serie, sali; altrimenti resta. Se sei fermo da 3 sedute, cambia schema.
 */
export function consiglioCarico(e: Esercizio, voce: VocePiano, storico: Seduta[], leggera: boolean | 'scarico' | 'rientro' = false): Consiglio {
  const fatte = storico.filter((s) => serieLavoro(s).length).sort((a, b) => a.data.localeCompare(b.data))
  const ultima = fatte[fatte.length - 1]
  const unita = e.aTempo ? 'secondi' : 'ripetizioni'
  let c: Consiglio
  if (!ultima) {
    c = voce.kg
      ? { kg: voce.kg, rip: voce.rip, tipo: 'inizio', testo: `Dal tuo piano: ${fmt(voce.kg)} kg per ${voce.serie} serie da ${voce.rip} ${unita}.` }
      : e.kgIniziale
      ? { kg: e.kgIniziale, rip: voce.rip, tipo: 'inizio', testo: `Prima volta: parti da circa ${e.kgIniziale} kg e scegli un peso che ti lasci 2 ${unita} di riserva.` }
      : { kg: 0, rip: voce.rip, tipo: 'inizio', testo: `Prima volta: fai ${voce.rip} ${unita} pulite, senza forzare.` }
  } else {
    const lavoro = serieLavoro(ultima)
    const kg = kgMassimo(ultima)
    const tutte = lavoro.length >= voce.serie && lavoro.every((x) => x.rip >= voce.rip)
    const ultimi = fatte.slice(-3).map(kgMassimo)
    const fermo = ultimi.length === 3 && ultimi.every((k) => k === ultimi[0]) && !tutte
    if (e.kgIniziale === 0 || e.aTempo) {
      const migliore = Math.max(...lavoro.map((x) => x.rip))
      c = tutte
        ? { kg, rip: voce.rip + (e.aTempo ? 5 : 1), tipo: 'sali', testo: `Tutte pulite l’ultima volta: oggi prova ${voce.rip + (e.aTempo ? 5 : 1)} ${unita}.` }
        : { kg, rip: voce.rip, tipo: 'resta', testo: `L’ultima volta il massimo è stato ${migliore} ${unita}: oggi punta a ${voce.rip} in tutte le serie.` }
    } else if (tutte) {
      const nuovo = kg + e.salto
      c = { kg: nuovo, rip: voce.rip, tipo: 'sali', testo: `L’ultima volta tutte le serie pulite a ${fmt(kg)} kg: sali a ${fmt(nuovo)} kg.` }
    } else if (fermo) {
      c = { kg, rip: Math.max(5, voce.rip - 2), tipo: 'fermo', testo: `Fermo a ${fmt(kg)} kg da 3 sedute: oggi fai ${voce.serie + 1} serie da ${Math.max(5, voce.rip - 2)}, poi riprova lo schema normale.` }
    } else {
      c = { kg, rip: voce.rip, tipo: 'resta', testo: `Resta a ${fmt(kg)} kg finché fai ${voce.rip} ${unita} in tutte le serie.` }
    }
  }
  if (ultima?.sensazione) c = secondoTe(e, voce, c, ultima.sensazione, unita)
  if (leggera && c.kg > 0) {
    const kg = arrotonda(c.kg * 0.85)
    return { kg, rip: c.rip, tipo: 'leggera', testo: leggera === 'scarico' ? `Settimana di scarico: ${fmt(kg)} kg e una serie in meno. Recuperi, e la prossima settimana riparti dai tuoi carichi.` : leggera === 'rientro' ? `Rientro dopo la malattia: ${fmt(kg)} kg e una serie in meno. Poi torni ai tuoi carichi.` : `Oggi sei ${ROSA ? 'stanca' : 'stanco'}: allenamento leggero a ${fmt(kg)} kg, una serie in meno. Conta più esserci che spingere.` }
  }
  return c
}

/** Corregge il consiglio con com'è andata l'ultima volta secondo te (facile, medio, difficile). */
function secondoTe(e: Esercizio, voce: VocePiano, c: Consiglio, sens: Sensazione, unita: string): Consiglio {
  const aPeso = e.kgIniziale > 0 && !e.aTempo && c.kg > 0
  const passo = e.aTempo ? 5 : 1
  if (sens === 'facile') {
    if (c.tipo === 'sali') return { ...c, testo: `L’ultima volta ti è sembrato facile: ${c.testo.charAt(0).toLowerCase()}${c.testo.slice(1)}` }
    if (aPeso) return { kg: c.kg + e.salto, rip: voce.rip, tipo: 'sali', testo: `L’ultima volta ti è sembrato facile: sali a ${fmt(c.kg + e.salto)} kg.` }
    return { ...c, rip: c.rip + passo, tipo: 'sali', testo: `L’ultima volta ti è sembrato facile: oggi prova ${c.rip + passo} ${unita}.` }
  }
  if (sens === 'difficile') {
    if (c.tipo === 'sali') {
      const kg = aPeso ? c.kg - e.salto : c.kg
      const rip = aPeso ? voce.rip : Math.max(voce.rip, c.rip - passo)
      return { kg, rip, tipo: 'resta', testo: `Le hai fatte tutte, ma ti è sembrato difficile: resta a ${aPeso ? `${fmt(kg)} kg` : `${rip} ${unita}`} finché diventa più facile.` }
    }
    if (aPeso && c.kg - e.salto > 0) return { kg: c.kg - e.salto, rip: voce.rip, tipo: 'scendi', testo: `L’ultima volta è stata dura: scendi a ${fmt(c.kg - e.salto)} kg e fai tutte le ${unita} pulite.` }
    return { ...c, tipo: 'resta', testo: `L’ultima volta è stata dura: oggi stesso carico, punta a farle pulite.` }
  }
  return c
}

const fmt = (n: number) => (Math.round(n * 100) / 100).toLocaleString('it-IT')

/** Le serie da mostrare oggi per un esercizio, già compilate col consiglio. */
export function serieProposte(e: Esercizio, voce: VocePiano, c: Consiglio, conRiscaldamento: boolean, leggera: boolean | 'scarico' | 'rientro' = false): Serie[] {
  const n = Math.max(1, voce.serie - (leggera ? 1 : 0) + (c.tipo === 'fermo' ? 1 : 0))
  const lavoro = Array.from({ length: n }, () => ({ kg: c.kg, rip: c.rip, fatta: false }))
  return [...(conRiscaldamento && e.attrezzo !== 'corpo libero' ? riscaldamento(c.kg) : []), ...lavoro]
}

/** I record: miglior peso, miglior massimale stimato e quando. */
export function record(storico: Seduta[]) {
  let kg = 0
  let rm = 0
  let quando = ''
  for (const s of storico) {
    const k = kgMassimo(s)
    if (k > kg) {
      kg = k
      quando = s.data
    }
    rm = Math.max(rm, massimaleSeduta(s))
  }
  return { kg, massimale: rm, quando }
}

export interface Aumento {
  /** Il peso dell'ultima volta (o del piano, la prima volta). */
  prima: number
  /** Il peso di oggi (il più alto tra le serie di lavoro). */
  ora: number
  /** Le serie di lavoro di oggi e quante fatte al peso nuovo, con le ripetizioni di ognuna. */
  totali: number
  fatte: number
  ripetizioni: number[]
}

/**
 * Hai alzato il peso rispetto all'ultima volta? Confronta le serie di lavoro di oggi con l'ultima seduta
 * (o, se non ce n'è, col peso del piano). Null se il peso non è salito.
 */
export function aumentoPeso(oggi: Serie[], storico: Seduta[], kgPiano = 0): Aumento | null {
  const ultima = storico.filter((s) => serieLavoro(s).length).sort((a, b) => b.data.localeCompare(a.data))[0]
  const prima = ultima ? kgMassimo(ultima) : kgPiano
  const lavoro = oggi.filter((s) => !s.riscaldamento)
  const ora = Math.max(0, ...lavoro.map((s) => s.kg))
  if (!prima || ora <= prima) return null
  const nuove = lavoro.filter((s) => s.kg >= ora)
  const fatte = nuove.filter((s) => s.fatta)
  return { prima, ora, totali: nuove.length, fatte: fatte.length, ripetizioni: fatte.map((s) => s.rip) }
}

/** Il messaggio quando dici com'è andata dopo aver alzato il peso. */
export function bravoAumento(a: Aumento, sens: Sensazione): string {
  const diff = `+${fmt(a.ora - a.prima)} kg`
  const serie = a.fatte === 1 ? '1 serie' : `${a.fatte} serie`
  const uguali = a.fatte >= a.totali && a.ripetizioni.every((r) => r === a.ripetizioni[0])
  const fatto = a.fatte ? `Hai fatto ${serie} su ${a.totali} a ${fmt(a.ora)} kg${uguali ? `, tutte da ${a.ripetizioni[0]}` : ` (${a.ripetizioni.join(', ')} ripetizioni)`}.` : `Non hai ancora spuntato serie a ${fmt(a.ora)} kg.`
  if (sens === 'facile') return `Grande! Hai alzato di ${diff} (da ${fmt(a.prima)} a ${fmt(a.ora)}) e ti è sembrato facile. ${fatto}`
  if (sens === 'medio') return `${ROSA ? 'Brava' : 'Bravo'}! Hai alzato di ${diff} (da ${fmt(a.prima)} a ${fmt(a.ora)}) e ti è sembrato medio: è il peso giusto. ${fatto}`
  return `${ROSA ? 'Brava' : 'Bravo'} per averci provato: ${diff} (da ${fmt(a.prima)} a ${fmt(a.ora)}) e ti è sembrato difficile. ${fatto}`
}

/**
 * Le ripetizioni giuste se alzi il peso: con la stessa fatica (stesso massimale, formula di Epley)
 * con più chili se ne fanno meno. Es. 65 kg × 10 → 70 kg × 7. Mai meno di 3, mai più di quelle di partenza.
 */
export function ripConPiuPeso(kgBase: number, ripBase: number, kg: number): number {
  if (!kgBase || kg <= kgBase) return ripBase
  const r = Math.round(30 * ((kgBase * (1 + ripBase / 30)) / kg - 1))
  return Math.min(ripBase, Math.max(3, ripBase - 5, r))
}
