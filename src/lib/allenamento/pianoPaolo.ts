import { db, statoSincronizzazione } from '../../db/db'
import { conCambio, PIANO_INIZIALE, RIPOSO, type GiornoPiano, type Piano, type VocePiano } from './piano'

const v = (esercizio: string, serie: number, rip: number, recupero = 90, superserie?: string): VocePiano => ({ esercizio, serie, rip, recupero, ...(superserie ? { superserie } : {}) })
const riposo: GiornoPiano = { tipo: 'riposo', nome: 'Riposo', esercizi: [] }

/** La settimana di Paolo fino al 27 dicembre 2026: 3 palestra e 2 corse. Quella dal 28 la mette conSettimana28. */
export const GIORNI_PAOLO: GiornoPiano[] = [
  { tipo: 'palestra', nome: 'Petto e gambe', esercizi: [v('chest', 3, 10), v('leg', 3, 10, 150), v('leg-curl', 3, 12)] },
  riposo,
  { tipo: 'corsa', nome: 'Corsa facile', esercizi: [], corsa: { tipo: 'facile', km: 3 } },
  { tipo: 'palestra', nome: 'Trazioni e dip zavorrati, braccia', esercizi: [v('trazioni-zavorrate', 4, 4, 150), v('dip-zavorrati', 4, 5, 150), v('curl-martello', 3, 10, 90, 'B'), v('push', 3, 10, 90, 'B')] },
  { tipo: 'corsa', nome: 'Corsa lunga', esercizi: [], corsa: { tipo: 'lunga', km: 3.5 } },
  riposo,
  { tipo: 'palestra', nome: 'Trazioni e dip a corpo libero, petto, spalle', esercizi: [v('trazioni', 4, 4, 150), v('dip', 4, 6, 150), v('panca-manubri', 3, 8, 150), v('alzate-cavo', 3, 12), v('curl-martello', 3, 10)] },
]

/** Il piano da cui partire quando l'app è vuota: con la settimana del 14 dicembre com'è andata davvero. */
export const pianoDiPartenza = (): Piano => conCambio({ giorni: GIORNI_PAOLO }, { '2026-12-16': RIPOSO, '2026-12-19': 6, '2026-12-20': RIPOSO })

/** Il piano d'esempio dell'app, mai toccato: non è quello di Paolo. */
export const pianoDiEsempio = (p: Piano) => JSON.stringify(p.giorni) === JSON.stringify(PIANO_INIZIALE.giorni)

/** I dati messi dall'app da sola in un'app vuota valgono meno di quelli veri: importando un backup vince il backup. */
export async function cediAlBackup(): Promise<void> {
  statoSincronizzazione.inCorso = true
  try {
    await db.transaction('rw', db.meta, db.corse, async () => {
      for (const k of ['piano', 'piano-cibo', 'corsa-km-scelti', 'programma-corsa', 'sostituzioni']) {
        const r = await db.meta.get(k)
        if (r) await db.meta.put({ ...r, aggiornato: 1 } as typeof r)
      }
      const c = await db.corse.get(CORSA_RIFERIMENTO)
      if (c) await db.corse.put({ ...c, aggiornato: 1 } as typeof c)
    })
  } finally {
    statoSincronizzazione.inCorso = false
  }
}

export const CORSA_RIFERIMENTO = '2026-12-23-riferimento'

/** Dopo un backup: se c'è la corsa del 23 segnata da te, quella messa dall'app è un doppione. */
export async function togliCorsaDoppia(): Promise<void> {
  const quel = await db.corse.where('data').equals('2026-12-23').toArray()
  if (quel.length > 1 && quel.some((c) => c.id === CORSA_RIFERIMENTO)) await db.corse.delete(CORSA_RIFERIMENTO)
}
