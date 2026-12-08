import { db, leggiMeta, scriviMeta, type Benessere } from '../../db/db'
import { PROGRAMMI, settimanaProgramma, type ProgrammaAttivo, type SedutaProgramma } from '../corsa/corsa'
import { trovaEsercizio } from '../esercizi/catalogo'
import { daGiorno, giornoSettimana, type GiornoPiano, type Piano } from './piano'

export const leggiProgramma = () => leggiMeta<ProgrammaAttivo | null>('programma-corsa', null)
export const salvaProgramma = (p: ProgrammaAttivo | null) => scriviMeta('programma-corsa', p)

/** La corsa del giorno dal programma attivo (se c'è): la n-esima corsa della settimana nel piano. */
export function corsaDelProgramma(piano: Piano, data: string, attivo: ProgrammaAttivo | null): { seduta: SedutaProgramma; settimana: number; totale: number; nome: string } | null {
  if (!attivo) return null
  const p = PROGRAMMI.find((x) => x.id === attivo.id)
  if (!p) return null
  const d = daGiorno(data)
  const n = settimanaProgramma(p, daGiorno(attivo.inizio), d)
  if (n === null) return null
  const gi = giornoSettimana(d)
  if (piano.giorni[gi].tipo !== 'corsa') return null
  const indice = piano.giorni.slice(0, gi).filter((g) => g.tipo === 'corsa').length
  const seduta = p.settimane[n][indice]
  return seduta ? { seduta, settimana: n + 1, totale: p.settimane.length, nome: p.nome } : null
}

export const giornoDelPiano = (piano: Piano, data: string): GiornoPiano => piano.giorni[giornoSettimana(daGiorno(data))]

/** Giornata leggera: il coach la propone quando sei stanco o hai dormito poco. */
export const leggiLeggera = (data: string) => leggiMeta<boolean>(`leggera:${data}`, false)
export const impostaLeggera = (data: string, v: boolean) => (v ? scriviMeta(`leggera:${data}`, true) : db.meta.delete(`leggera:${data}`))

/** Serve una giornata leggera? Fatica alta, sonno scarso o umore a terra. */
export function serveLeggera(b: Benessere | undefined): string | null {
  if (!b) return null
  if (b.fatica >= 4) return 'Ti senti molto stanco'
  if ((b.sonnoOre && b.sonnoOre < 6) || b.sonno <= 2) return 'Hai dormito poco'
  if (b.umore <= 1) return 'Oggi è una giornata no'
  return null
}

/** I dolori segnati e le zone del corpo coinvolte: per avvisare sugli esercizi che le caricano. */
export const DOLORI: Record<string, string[]> = {
  spalla: ['spalle', 'petto'],
  gomito: ['bicipiti', 'tricipiti', 'avambracci'],
  polso: ['avambracci'],
  schiena: ['lombari', 'schiena', 'dorsali'],
  collo: ['schiena'],
  anca: ['glutei', 'flessori dell’anca', 'adduttori'],
  ginocchio: ['quadricipiti', 'femorali'],
  caviglia: ['polpacci'],
}

export function avvisoDolore(esercizio: string, dolori: string[]): string | null {
  const e = trovaEsercizio(esercizio)
  if (!e) return null
  const zona = dolori.find((d) => (DOLORI[d] ?? []).some((m) => e.principali.includes(m)))
  return zona ? `Hai segnato dolore a: ${zona}. Fallo leggero o saltalo oggi.` : null
}
