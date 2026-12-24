import { dbAlbum, decifra, elencoVoci, eVideo, impronta, type Voce } from './album'

/** Un gruppo di doppioni: la prima voce è quella da tenere. */
export interface Gruppo {
  tipo: 'identici' | 'simili'
  voci: Voce[]
}

/**
 * File identici: stesso contenuto, byte per byte. Si confrontano solo quelli che pesano uguale,
 * così non serve aprire tutto l'album; l'impronta calcolata resta scritta per la volta dopo.
 */
export async function trovaIdentici(chiave: CryptoKey, ferma: () => boolean = () => false): Promise<Gruppo[]> {
  const perPeso = new Map<string, Voce[]>()
  for (const v of (await elencoVoci()).reverse()) {
    const k = `${eVideo(v)}|${v.misura}`
    perPeso.set(k, [...(perPeso.get(k) ?? []), v])
  }
  const gruppi: Gruppo[] = []
  for (const stessi of perPeso.values()) {
    if (stessi.length < 2) continue
    const perContenuto = new Map<string, Voce[]>()
    for (const v of stessi) {
      if (ferma()) return []
      if (!v.contenuto) {
        const f = await dbAlbum.foto.get(v.id)
        if (!f) continue
        v.contenuto = await impronta(chiave, await decifra(chiave, f.foto))
        await dbAlbum.voci.update(v.id, { contenuto: v.contenuto })
      }
      perContenuto.set(v.contenuto, [...(perContenuto.get(v.contenuto) ?? []), v])
    }
    for (const voci of perContenuto.values()) if (voci.length > 1) gruppi.push({ tipo: 'identici', voci })
  }
  return gruppi
}

const LATO = 16
/** Quanti punti su 256 possono cambiare tra due copie della stessa foto (altra misura o altra qualità). */
const SOGLIA = 10

/** Firma di un'immagine da 17×16 grigi: per ogni punto, se è più chiaro di quello accanto. Null se è quasi tutta uguale (non dice niente). */
export function firma(grigi: ArrayLike<number>): Uint32Array | null {
  const f = new Uint32Array((LATO * LATO) / 32)
  let min = 255
  let max = 0
  for (let y = 0; y < LATO; y++)
    for (let x = 0; x < LATO; x++) {
      const a = grigi[y * (LATO + 1) + x]
      min = Math.min(min, a)
      max = Math.max(max, a)
      const i = y * LATO + x
      if (a > grigi[y * (LATO + 1) + x + 1]) f[i >> 5] |= 1 << (i & 31)
    }
  return max - min < 24 ? null : f
}

export function distanza(a: Uint32Array, b: Uint32Array): number {
  let n = 0
  for (let i = 0; i < a.length; i++) {
    let x = a[i] ^ b[i]
    while (x) {
      x &= x - 1
      n++
    }
  }
  return n
}

interface Firmata {
  voce: Voce
  firma: Uint32Array
  forma: number
}

/** Raggruppa le immagini quasi uguali. Ognuna si confronta con la prima del gruppo, così non si allungano catene di foto via via diverse. Resta la più grande. */
export function raggruppa(tutte: Firmata[]): Gruppo[] {
  const gruppi: Firmata[][] = []
  for (const f of tutte) {
    const g = gruppi.find(([p]) => eVideo(p.voce) === eVideo(f.voce) && Math.abs(p.forma - f.forma) < 0.03 && Math.abs((p.voce.durata ?? 0) - (f.voce.durata ?? 0)) < 0.5 && distanza(p.firma, f.firma) <= SOGLIA)
    if (g) g.push(f)
    else gruppi.push([f])
  }
  return gruppi.filter((g) => g.length > 1).map((g) => ({ tipo: 'simili', voci: g.map((x) => x.voce).sort((a, b) => b.misura - a.misura) }))
}

/** Foto e video quasi uguali, dalle miniature. Dei file identici già trovati si guarda solo quello che resta. */
export async function trovaSimili(chiave: CryptoKey, identici: Gruppo[], avanti?: (fatte: number, totale: number) => void, ferma: () => boolean = () => false): Promise<Gruppo[]> {
  const gia = new Set(identici.flatMap((g) => g.voci.slice(1).map((v) => v.id)))
  const voci = (await elencoVoci()).filter((v) => !gia.has(v.id))
  const c = document.createElement('canvas')
  c.width = LATO + 1
  c.height = LATO
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingQuality = 'high'
  const firmate: Firmata[] = []
  for (const [i, voce] of voci.entries()) {
    if (ferma()) return []
    if (i % 10 === 0) avanti?.(i, voci.length)
    try {
      const m = await dbAlbum.mini.get(voce.id)
      if (!m) continue
      const img = await createImageBitmap(new Blob([await decifra(chiave, m.mini)], { type: 'image/jpeg' }))
      const forma = img.width / img.height
      g.drawImage(img, 0, 0, c.width, c.height)
      img.close()
      const px = g.getImageData(0, 0, c.width, c.height).data
      const f = firma(Array.from({ length: c.width * c.height }, (_, k) => 0.299 * px[k * 4] + 0.587 * px[k * 4 + 1] + 0.114 * px[k * 4 + 2]))
      if (f) firmate.push({ voce, firma: f, forma })
    } catch {
      // una miniatura che non si apre non ferma la ricerca
    }
  }
  return raggruppa(firmate)
}
