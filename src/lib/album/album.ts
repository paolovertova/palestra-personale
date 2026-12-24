import Dexie, { type EntityTable } from 'dexie'

/**
 * Album: foto cifrate con un codice scelto da te.
 * Stanno in un database separato, solo su questo telefono: non vanno nel cloud e non si sincronizzano.
 * Le foto e i video sono cifrati (AES-GCM) con una chiave casuale, a sua volta cifrata con la chiave ricavata dal codice (PBKDF2):
 * cambiare codice vuol dire solo cifrare di nuovo quella chiave, senza toccare foto e video.
 */

export interface Config {
  id: 'album'
  sale: Uint8Array
  /** Una frase cifrata con la chiave: se si decifra, il codice è giusto. */
  verifica: Cifrato
  /** La chiave delle foto, cifrata col codice. Manca negli album dei primi giorni: lì la chiave del codice cifra direttamente le foto. */
  avvolta?: Cifrato
  creata: number
}
export interface Cifrato {
  iv: Uint8Array
  dati: ArrayBuffer
}
export interface FotoAlbum {
  id: string
  aggiunta: number
  /** image/jpeg oppure il tipo del video (video/mp4, video/quicktime…) */
  tipo: string
  /** Durata in secondi, solo per i video. */
  durata?: number
  foto: Cifrato
  mini: Cifrato
  /** Impronta del file scelto nella galleria: riconosce chi è già nell'album prima ancora di lavorarlo. */
  origine?: string
}
/** La scheda leggera di una foto: l'elenco legge solo queste, senza tirare in memoria foto e video interi. */
export interface Voce {
  id: string
  aggiunta: number
  tipo: string
  durata?: number
  /** Peso in byte del contenuto cifrato: due file uguali pesano uguale. */
  misura: number
  origine?: string
  /** Impronta del contenuto salvato, calcolata solo quando serve cercando i doppioni. */
  contenuto?: string
}
export interface Miniatura {
  id: string
  mini: Cifrato
}

export const eVideo = (f: Pick<FotoAlbum, 'tipo'>) => f.tipo.startsWith('video/')
/** Oltre questa misura il telefono rischia di non farcela a cifrare il video in un colpo solo. */
export const VIDEO_MASSIMO_MB = 500

class DatabaseAlbum extends Dexie {
  config!: EntityTable<Config, 'id'>
  foto!: EntityTable<FotoAlbum, 'id'>
  voci!: EntityTable<Voce, 'id'>
  mini!: EntityTable<Miniatura, 'id'>
  constructor(nome = 'album-foto') {
    super(nome)
    this.version(1).stores({ config: '&id', foto: '&id, aggiunta' })
    // solo tabelle in più: le foto già salvate non si toccano, le loro schede le crea completaVoci()
    this.version(2).stores({ voci: '&id, aggiunta, origine', mini: '&id' })
  }
}
export const dbAlbum = new DatabaseAlbum()

const FRASE = 'album-ok'
const GIRI = 310_000
export const CODICE_MINIMO = 4

/** Il codice valido: solo cifre, almeno 4. */
export const codiceValido = (c: string) => /^\d+$/.test(c) && c.length >= CODICE_MINIMO

export async function chiaveDa(codice: string, sale: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(codice), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sale as BufferSource, iterations: GIRI, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
}
const importa = (raw: ArrayBuffer) => crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['encrypt', 'decrypt'])
const grezza = (k: CryptoKey) => crypto.subtle.exportKey('raw', k)

export async function cifra(chiave: CryptoKey, dati: ArrayBuffer | Uint8Array): Promise<Cifrato> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  return { iv, dati: await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, chiave, dati as BufferSource) }
}

export const decifra = (chiave: CryptoKey, c: Cifrato) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.iv as BufferSource }, chiave, c.dati)

const chiaviImpronta = new WeakMap<CryptoKey, Promise<CryptoKey>>()
/** Impronta di un file (HMAC con la chiave dell'album): uguale solo per file identici, e senza codice non dice niente. */
export async function impronta(chiave: CryptoKey, dati: ArrayBuffer): Promise<string> {
  let k = chiaviImpronta.get(chiave)
  if (!k) {
    k = grezza(chiave).then((raw) => crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']))
    chiaviImpronta.set(chiave, k)
  }
  return b64(await crypto.subtle.sign('HMAC', await k, await crypto.subtle.digest('SHA-256', dati)))
}

/** Controlla il codice con la frase di verifica: la chiave delle foto se è giusto, null se è sbagliato. */
export async function provaCodice(codice: string, cfg: Pick<Config, 'sale' | 'verifica' | 'avvolta'>): Promise<CryptoKey | null> {
  try {
    const k = await chiaveDa(codice, cfg.sale)
    const t = new TextDecoder().decode(await decifra(k, cfg.verifica))
    if (t !== FRASE && t !== `${NOME_PRIMA}-ok`) return null
    return cfg.avvolta ? importa(await decifra(k, cfg.avvolta)) : k
  } catch {
    return null
  }
}

/** Config nuova per un codice: protegge la chiave delle foto. */
async function configPer(codice: string, chiaveFoto: CryptoKey): Promise<Config> {
  const sale = crypto.getRandomValues(new Uint8Array(16))
  const k = await chiaveDa(codice, sale)
  return { id: 'album', sale, verifica: await cifra(k, new TextEncoder().encode(FRASE)), avvolta: await cifra(k, await grezza(chiaveFoto)), creata: Date.now() }
}

// le prime foto potevano stare nel database col nome di prima: si spostano qui una volta sola
const NOME_PRIMA = ['cass', 'aforte'].join('')
let spostate: Promise<void> | undefined
function sposta() {
  spostate ??= (async () => {
    if (!(await Dexie.exists(NOME_PRIMA))) return
    const vecchio = new Dexie(NOME_PRIMA)
    vecchio.version(1).stores({ config: '&id', foto: '&id, aggiunta' })
    const cfg = (await vecchio.table('config').toArray())[0] as Config | undefined
    const foto = (await vecchio.table('foto').toArray()) as FotoAlbum[]
    if (cfg && !(await dbAlbum.config.get('album'))) {
      await dbAlbum.config.put({ ...cfg, id: 'album' })
      await dbAlbum.foto.bulkPut(foto)
    }
    vecchio.close()
    await Dexie.delete(NOME_PRIMA)
  })().catch(() => undefined)
  return spostate
}

export const leggiConfig = async () => {
  await sposta()
  return dbAlbum.config.get('album')
}

/** Crea l’album con il codice scelto e restituisce la chiave delle foto. */
export async function creaAlbum(codice: string): Promise<CryptoKey> {
  const chiave = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  await dbAlbum.config.put(await configPer(codice, chiave))
  // chiede al browser di non cancellare questi dati per far spazio
  void navigator.storage?.persist?.().catch(() => false)
  return chiave
}

/** Cambia il codice: le foto restano come sono, cambia solo la protezione della loro chiave. */
export async function cambiaCodice(chiave: CryptoKey, nuovoCodice: string): Promise<CryptoKey> {
  await dbAlbum.config.put(await configPer(nuovoCodice, chiave))
  return chiave
}

const daCanvas = (c: HTMLCanvasElement, qualita: number) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Immagine non leggibile'))), 'image/jpeg', qualita))

function suCanvas(sorgente: CanvasImageSource, w: number, h: number, lato: number) {
  const s = Math.min(1, lato / Math.max(w, h))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * s))
  c.height = Math.max(1, Math.round(h * s))
  c.getContext('2d')!.drawImage(sorgente, 0, 0, c.width, c.height)
  return c
}

/** La foto (lato lungo 2560) e la sua miniatura, in JPEG. L'immagine si apre una volta sola. */
async function rimpicciolisci(file: Blob): Promise<{ grande: Blob; mini: Blob }> {
  const img = await createImageBitmap(file)
  const g = suCanvas(img, img.width, img.height, 2560)
  img.close()
  const m = suCanvas(g, g.width, g.height, 360)
  try {
    return { grande: await daCanvas(g, 0.9), mini: await daCanvas(m, 0.75) }
  } finally {
    // su iPhone la memoria dei canvas si libera subito solo azzerandoli
    g.width = g.height = m.width = m.height = 0
  }
}

/** Aspetta che l'app sia di nuovo davanti. */
export const appDavanti = () =>
  new Promise<void>((ok) => {
    if (document.visibilityState === 'visible') return ok()
    const via = () => {
      if (document.visibilityState !== 'visible') return
      document.removeEventListener('visibilitychange', via)
      ok()
    }
    document.addEventListener('visibilitychange', via)
  })

/** Miniatura e durata di un video: un fotogramma poco dopo l'inizio. Se il telefono non lo dà, una miniatura scura. */
async function anteprimaVideo(file: Blob): Promise<{ mini: Blob; durata?: number }> {
  // con l'app dietro le altre il telefono non apre i video
  await appDavanti()
  let uscita = false
  const via = () => {
    if (document.visibilityState !== 'visible') uscita = true
  }
  document.addEventListener('visibilitychange', via)
  const url = URL.createObjectURL(file)
  const v = document.createElement('video')
  v.muted = true
  v.playsInline = true
  v.preload = 'auto'
  v.src = url
  const aspetta = (ev: string) => new Promise<void>((ok, no) => {
    const t = setTimeout(() => no(new Error('tempo scaduto')), 8000)
    v.addEventListener(ev, () => (clearTimeout(t), ok()), { once: true })
    v.addEventListener('error', () => (clearTimeout(t), no(new Error('video non leggibile'))), { once: true })
  })
  try {
    await aspetta('loadeddata')
    const durata = Number.isFinite(v.duration) ? v.duration : undefined
    v.currentTime = Math.min(0.5, (durata ?? 1) / 2)
    await aspetta('seeked')
    return { mini: await daCanvas(suCanvas(v, v.videoWidth, v.videoHeight, 360), 0.75), durata }
  } catch {
    // sei uscito dall'app proprio in quel momento: riprovo quando torni
    if (uscita) return await anteprimaVideo(file)
    const c = document.createElement('canvas')
    c.width = c.height = 360
    const g = c.getContext('2d')!
    g.fillStyle = '#1b1e24'
    g.fillRect(0, 0, 360, 360)
    return { mini: await daCanvas(c, 0.75), durata: Number.isFinite(v.duration) ? v.duration : undefined }
  } finally {
    document.removeEventListener('visibilitychange', via)
    v.removeAttribute('src')
    v.load()
    URL.revokeObjectURL(url)
  }
}

const nuovoIdFoto = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

/** Salva foto, scheda e miniatura insieme: o tutto o niente. */
export async function salvaFoto(f: FotoAlbum): Promise<void> {
  await dbAlbum.transaction('rw', dbAlbum.foto, dbAlbum.voci, dbAlbum.mini, async () => {
    await dbAlbum.foto.put(f)
    await mettiScheda(f)
  })
}
async function mettiScheda(f: FotoAlbum) {
  await dbAlbum.voci.put({ id: f.id, aggiunta: f.aggiunta, tipo: f.tipo, durata: f.durata, misura: f.foto.dati.byteLength, origine: f.origine })
  await dbAlbum.mini.put({ id: f.id, mini: f.mini })
}

/** Crea le schede che mancano (foto salvate prima che esistessero), una foto alla volta. */
export async function completaVoci(avanti?: (fatte: number, totale: number) => void): Promise<void> {
  const gia = new Set(await dbAlbum.voci.toCollection().primaryKeys())
  const mancano = (await dbAlbum.foto.toCollection().primaryKeys()).filter((id) => !gia.has(id))
  for (const [i, id] of mancano.entries()) {
    avanti?.(i, mancano.length)
    await dbAlbum.transaction('rw', dbAlbum.foto, dbAlbum.voci, dbAlbum.mini, async () => {
      const f = await dbAlbum.foto.get(id)
      if (f) await mettiScheda(f)
    })
  }
}

/** Aggiunge una foto (buona qualità, lato lungo 2560) o un video (così com'è), con la miniatura: tutto cifrato. Un file già nell'album non si salva due volte. */
export async function aggiungiFoto(chiave: CryptoKey, file: File): Promise<'nuova' | 'doppione'> {
  const video = file.type.startsWith('video/') || /\.(mov|mp4|m4v|webm)$/i.test(file.name)
  if (video && file.size > VIDEO_MASSIMO_MB * 1024 * 1024) throw new Error(`Il video è troppo grande (più di ${VIDEO_MASSIMO_MB} MB).`)
  const originale = await file.arrayBuffer()
  const origine = await impronta(chiave, originale)
  if (await dbAlbum.voci.where('origine').equals(origine).count()) return 'doppione'
  const base = { id: nuovoIdFoto(), aggiunta: Date.now(), origine }
  if (video) {
    const { mini, durata } = await anteprimaVideo(file)
    await salvaFoto({ ...base, tipo: file.type || 'video/mp4', durata, foto: await cifra(chiave, originale), mini: await cifra(chiave, await mini.arrayBuffer()) })
  } else {
    const { grande, mini } = await rimpicciolisci(file)
    await salvaFoto({ ...base, tipo: 'image/jpeg', foto: await cifra(chiave, await grande.arrayBuffer()), mini: await cifra(chiave, await mini.arrayBuffer()) })
  }
  return 'nuova'
}

export const elencoVoci = () => dbAlbum.voci.orderBy('aggiunta').reverse().toArray()
export const togliFoto = (ids: string[]) =>
  dbAlbum.transaction('rw', dbAlbum.foto, dbAlbum.voci, dbAlbum.mini, async () => {
    await dbAlbum.foto.bulkDelete(ids)
    await dbAlbum.voci.bulkDelete(ids)
    await dbAlbum.mini.bulkDelete(ids)
  })

export async function urlFoto(chiave: CryptoKey, c: Cifrato, tipo = 'image/jpeg'): Promise<string> {
  return URL.createObjectURL(new Blob([await decifra(chiave, c)], { type: tipo }))
}

// ---- Copia di sicurezza: un file con foto e video ancora cifrati (senza codice non si apre) ----
// Formato: «ALBUM2» + 4 byte con la lunghezza dell'indice + indice JSON + i dati cifrati uno dopo l'altro.
// Così anche i video grandi non passano per stringhe enormi.

const b64 = (b: ArrayBuffer | Uint8Array) => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b)
  let s = ''
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000))
  return btoa(s)
}
const da64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const c64 = (c: Cifrato) => ({ iv: b64(c.iv), dati: b64(c.dati) })
const da64c = (c: { iv: string; dati: string }): Cifrato => ({ iv: da64(c.iv), dati: da64(c.dati).buffer as ArrayBuffer })

const MAGICO = 'ALBUM2'
interface Pezzo {
  iv: string
  da: number
  lung: number
}
interface Indice {
  sale: string
  verifica: { iv: string; dati: string }
  avvolta?: { iv: string; dati: string }
  foto: { id: string; aggiunta: number; tipo: string; durata?: number; origine?: string; foto: Pezzo; mini: Pezzo }[]
}

export async function creaCopia(): Promise<Blob> {
  const cfg = await leggiConfig()
  if (!cfg) throw new Error('Album vuoto')
  const dati: Blob[] = []
  let pos = 0
  const pezzo = (c: Cifrato): Pezzo => {
    dati.push(new Blob([c.dati]))
    const p = { iv: b64(c.iv), da: pos, lung: c.dati.byteLength }
    pos += c.dati.byteLength
    return p
  }
  // una alla volta, per non tenere tutti i video in memoria insieme
  const foto: Indice['foto'] = []
  for (const id of await dbAlbum.foto.toCollection().primaryKeys()) {
    const x = await dbAlbum.foto.get(id)
    if (x) foto.push({ id: x.id, aggiunta: x.aggiunta, tipo: x.tipo, durata: x.durata, origine: x.origine, foto: pezzo(x.foto), mini: pezzo(x.mini) })
  }
  const indice: Indice = {
    sale: b64(cfg.sale),
    verifica: c64(cfg.verifica),
    avvolta: cfg.avvolta && c64(cfg.avvolta),
    foto,
  }
  const testa = new TextEncoder().encode(JSON.stringify(indice))
  const lung = new Uint8Array(4)
  new DataView(lung.buffer).setUint32(0, testa.length)
  return new Blob([MAGICO, lung, testa, ...dati], { type: 'application/octet-stream' })
}

/** Copie del primo giorno: tutto in un JSON. */
interface CopiaVecchia {
  formato: 'album-1'
  sale: string
  verifica: { iv: string; dati: string }
  foto: { id: string; aggiunta: number; tipo: string; foto: { iv: string; dati: string }; mini: { iv: string; dati: string } }[]
}

const nonValida = () => new Error('Questo file non è una copia dell’album.')

/**
 * Rimette foto e video da una copia di sicurezza. Serve il codice con cui è stata fatta la copia.
 * Se la chiave delle foto è la stessa di adesso si copiano così come sono, se no si cifrano di nuovo. Restituisce quante ne ha aggiunte.
 */
export async function caricaCopia(file: Blob, codiceCopia: string, chiave: CryptoKey): Promise<number> {
  const inizio = new TextDecoder().decode(await file.slice(0, MAGICO.length).arrayBuffer())
  let cfg: Pick<Config, 'sale' | 'verifica' | 'avvolta'>
  let voci: { id: string; aggiunta: number; tipo: string; durata?: number; origine?: string; foto: () => Promise<Cifrato>; mini: () => Promise<Cifrato> }[]
  if (inizio === MAGICO) {
    const lung = new DataView(await file.slice(MAGICO.length, MAGICO.length + 4).arrayBuffer()).getUint32(0)
    const base = MAGICO.length + 4 + lung
    let ind: Indice
    try {
      ind = JSON.parse(new TextDecoder().decode(await file.slice(MAGICO.length + 4, base).arrayBuffer())) as Indice
    } catch {
      throw nonValida()
    }
    cfg = { sale: da64(ind.sale), verifica: da64c(ind.verifica), avvolta: ind.avvolta && da64c(ind.avvolta) }
    const leggi = (p: Pezzo) => async (): Promise<Cifrato> => ({ iv: da64(p.iv), dati: await file.slice(base + p.da, base + p.da + p.lung).arrayBuffer() })
    voci = ind.foto.map((x) => ({ id: x.id, aggiunta: x.aggiunta, tipo: x.tipo, durata: x.durata, origine: x.origine, foto: leggi(x.foto), mini: leggi(x.mini) }))
  } else {
    let f: CopiaVecchia
    try {
      f = JSON.parse(await file.text()) as CopiaVecchia
    } catch {
      throw nonValida()
    }
    if (f.formato !== 'album-1') throw nonValida()
    cfg = { sale: da64(f.sale), verifica: da64c(f.verifica) }
    voci = f.foto.map((x) => ({ id: x.id, aggiunta: x.aggiunta, tipo: x.tipo, foto: async () => da64c(x.foto), mini: async () => da64c(x.mini) }))
  }
  const vecchia = await provaCodice(codiceCopia, cfg)
  if (!vecchia) throw new Error('Il codice della copia è sbagliato.')
  const stessa = b64(await grezza(vecchia)) === b64(await grezza(chiave))
  const ricifra = async (c: Cifrato) => (stessa ? c : cifra(chiave, await decifra(vecchia, c)))
  const gia = new Set(await dbAlbum.foto.toCollection().primaryKeys())
  let n = 0
  for (const x of voci) {
    if (gia.has(x.id)) continue
    // l'impronta vale solo con la chiave con cui è stata fatta
    await salvaFoto({ id: x.id, aggiunta: x.aggiunta, tipo: x.tipo, durata: x.durata, origine: stessa ? x.origine : undefined, foto: await ricifra(await x.foto()), mini: await ricifra(await x.mini()) })
    n++
  }
  return n
}
