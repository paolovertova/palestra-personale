import { db } from '../../db/db'
import { corsaDelProgramma, leggiProgramma } from '../allenamento/oggi'
import { daGiorno, giorno, giornoDelPiano, leggiPiano, pianoDel, piuGiorni, type GiornoPiano } from '../allenamento/piano'
import { leggiLeggeri } from '../allenamento/scarico'
import { kmDiOggi, leggiKmScelti } from './adattiva'

export interface Prossima {
  data: string
  g: GiornoPiano
  km: number
  testo?: string
}

/** La prossima corsa del piano, da oggi e per due settimane (quella di oggi solo se non l'hai già fatta), e tutti i testi delle corse trovate. */
export async function prossimaCorsa(oggi = giorno()): Promise<{ prossima: Prossima | null; testi: (string | undefined)[] }> {
  const [piano, prog, corse, scelta, leggero] = await Promise.all([leggiPiano(), leggiProgramma(), db.corse.toArray(), leggiKmScelti(), leggiLeggeri()])
  const date = Array.from({ length: 14 }, (_, i) => giorno(piuGiorni(daGiorno(oggi), i)))
  const trovate = date.map((data) => ({ data, p: pianoDel(piano, data) })).map(({ data, p }) => ({ data, p, g: giornoDelPiano(p, data) })).filter((x) => x.g.tipo === 'corsa')
  const x = trovate.find((t) => t.data !== oggi || !corse.some((c) => c.data === oggi))
  const testi = trovate.map((t) => t.g.corsa?.testo)
  if (!x) return { prossima: null, testi }
  const seduta = corsaDelProgramma(x.p, x.data, prog)?.seduta
  const { km } = kmDiOggi(x.g.corsa?.tipo ?? 'facile', x.data, corse.filter((c) => c.data < x.data), x.g.corsa?.km ?? 3, scelta, x.g.corsa?.dal, leggero, x.g.corsa?.fissa)
  return { prossima: { data: x.data, g: x.g, km: seduta?.km || km, testo: seduta?.testo ?? x.g.corsa?.testo }, testi }
}
