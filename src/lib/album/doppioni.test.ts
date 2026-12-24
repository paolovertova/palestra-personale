import { beforeEach, describe, expect, it } from 'vitest'
import { caricaCopia, cifra, completaVoci, creaAlbum, creaCopia, dbAlbum, elencoVoci, impronta, salvaFoto, togliFoto, type Voce } from './album'
import { distanza, firma, raggruppa, trovaIdentici } from './doppioni'

const scrivi = (t: string) => new TextEncoder().encode(t)
const metti = async (k: CryptoKey, id: string, aggiunta: number, testo: string) => ({ id, aggiunta, tipo: 'image/jpeg', foto: await cifra(k, scrivi(testo)), mini: await cifra(k, scrivi('mini')) })

describe('doppioni', () => {
  beforeEach(async () => {
    await Promise.all([dbAlbum.foto.clear(), dbAlbum.voci.clear(), dbAlbum.mini.clear()])
  })
  it('crea le schede delle foto già salvate senza toccarle', async () => {
    const k = await creaAlbum('2468')
    await dbAlbum.foto.bulkPut([await metti(k, 'a', 1, 'uno'), await metti(k, 'b', 2, 'due')])
    const prima = await dbAlbum.foto.toArray()
    await completaVoci()
    await completaVoci()
    expect((await elencoVoci()).map((v) => v.id)).toEqual(['b', 'a'])
    expect(await dbAlbum.mini.count()).toBe(2)
    expect(await dbAlbum.foto.toArray()).toEqual(prima)
  })
  it('trova i file identici, tiene il più vecchio e non confonde quelli che pesano uguale', async () => {
    const k = await creaAlbum('2468')
    for (const [id, n, t] of [['a', 1, 'uguale'], ['b', 2, 'divers'], ['c', 3, 'uguale'], ['d', 4, 'altro ancora']] as const) await salvaFoto(await metti(k, id, n, t))
    const g = await trovaIdentici(k)
    expect(g.map((x) => x.voci.map((v) => v.id))).toEqual([['a', 'c']])
    // la seconda volta usa le impronte già scritte
    expect((await trovaIdentici(k))[0].voci.map((v) => v.id)).toEqual(['a', 'c'])
    await togliFoto(['c'])
    expect(await trovaIdentici(k)).toEqual([])
    expect([await dbAlbum.foto.count(), await dbAlbum.voci.count(), await dbAlbum.mini.count()]).toEqual([3, 3, 3])
  })
  it('la copia tiene l’impronta solo se la chiave è la stessa', async () => {
    const k = await creaAlbum('2468')
    const origine = await impronta(k, scrivi('originale').buffer as ArrayBuffer)
    await salvaFoto({ ...(await metti(k, 'a', 1, 'uno')), origine })
    const copia = await creaCopia()
    await togliFoto(['a'])
    await caricaCopia(copia, '2468', k)
    expect((await dbAlbum.voci.get('a'))!.origine).toBe(origine)
    await togliFoto(['a'])
    await caricaCopia(copia, '2468', await creaAlbum('5555'))
    expect((await dbAlbum.voci.get('a'))!.origine).toBeUndefined()
  })
  it('confronta le immagini e ignora quelle tutte uguali', () => {
    const onde = (f: number) => Array.from({ length: 17 * 16 }, (_, i) => 128 + 100 * Math.sin(i * f))
    const a = firma(onde(1.3))!
    expect(firma(Array(272).fill(30))).toBeNull()
    expect(distanza(a, firma(onde(1.3).map((x) => x * 0.9 + 5))!)).toBe(0)
    const v = (id: string, misura: number, durata?: number): Voce => ({ id, aggiunta: 1, tipo: durata ? 'video/mp4' : 'image/jpeg', misura, durata })
    const g = raggruppa([
      { voce: v('piccola', 10), firma: a, forma: 1.5 },
      { voce: v('grande', 90), firma: a, forma: 1.5 },
      { voce: v('altra', 50), firma: firma(onde(2.9))!, forma: 1.5 },
      { voce: v('verticale', 50), firma: a, forma: 0.67 },
      { voce: v('video', 50, 8), firma: a, forma: 1.5 },
    ])
    expect(g.map((x) => x.voci.map((y) => y.id))).toEqual([['grande', 'piccola']])
  })
})
