import Dexie, { type EntityTable } from 'dexie'

/**
 * Album: foto cifrate con un codice scelto da te.
 * Stanno in un database separato, solo su questo telefono: non vanno nel cloud e non si sincronizzano.
 * La chiave si ricava dal codice (PBKDF2) e cifra ogni foto con AES-GCM: senza codice restano illeggibili.
 */

export interface Config {
  id: 'album'
  sale: Uint8Array
  /** Una frase cifrata con la chiave: se si decifra, il codice è giusto. */
  verifica: Cifrato
  creata: number
}
export interface Cifrato {
  iv: Uint8Array
  dati: ArrayBuffer
}
export interface FotoAlbum {
  id: string
  aggiunta: number
  tipo: string
  foto: Cifrato
  mini: Cifrato
}

class DatabaseAlbum extends Dexie {
  config!: EntityTable<Config, 'id'>
  foto!: EntityTable<FotoAlbum, 'id'>
  constructor(nome = 'album-foto') {
    super(nome)
    this.version(1).stores({ config: '&id', foto: '&id, aggiunta' })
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
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sale as BufferSource, iterations: GIRI, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export async function cifra(chiave: CryptoKey, dati: ArrayBuffer | Uint8Array): Promise<Cifrato> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  return { iv, dati: await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, chiave, dati as BufferSource) }
}

export const decifra = (chiave: CryptoKey, c: Cifrato) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.iv as BufferSource }, chiave, c.dati)

/** Controlla il codice con la frase di verifica: la chiave se è giusto, null se è sbagliato. */
export async function provaCodice(codice: string, cfg: Pick<Config, 'sale' | 'verifica'>): Promise<CryptoKey | null> {
  try {
    const k = await chiaveDa(codice, cfg.sale)
    const t = new TextDecoder().decode(await decifra(k, cfg.verifica))
    return t === FRASE || t === `${NOME_PRIMA}-ok` ? k : null
  } catch {
    return null
  }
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

/** Crea l’album con il codice scelto e restituisce la chiave. */
export async function creaAlbum(codice: string): Promise<CryptoKey> {
  const sale = crypto.getRandomValues(new Uint8Array(16))
  const k = await chiaveDa(codice, sale)
  await dbAlbum.config.put({ id: 'album', sale, verifica: await cifra(k, new TextEncoder().encode(FRASE)), creata: Date.now() })
  // chiede al browser di non cancellare questi dati per far spazio
  void navigator.storage?.persist?.().catch(() => false)
  return k
}

/** Ridimensiona un'immagine (lato lungo massimo) e la restituisce in JPEG. */
async function ridimensiona(file: Blob, lato: number, qualita: number): Promise<Blob> {
  const img = await createImageBitmap(file)
  const s = Math.min(1, lato / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * s)
  c.height = Math.round(img.height * s)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  img.close()
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Immagine non leggibile'))), 'image/jpeg', qualita))
}

/** Aggiunge una foto: la tiene in buona qualità (lato lungo 2560) più una miniatura, tutte e due cifrate. */
export async function aggiungiFoto(chiave: CryptoKey, file: File): Promise<void> {
  const grande = await ridimensiona(file, 2560, 0.9)
  const mini = await ridimensiona(file, 360, 0.75)
  await dbAlbum.foto.put({
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    aggiunta: Date.now(),
    tipo: 'image/jpeg',
    foto: await cifra(chiave, await grande.arrayBuffer()),
    mini: await cifra(chiave, await mini.arrayBuffer()),
  })
}

export const elencoFoto = () => dbAlbum.foto.orderBy('aggiunta').reverse().toArray()
export const togliFoto = (id: string) => dbAlbum.foto.delete(id)

export async function urlFoto(chiave: CryptoKey, c: Cifrato, tipo = 'image/jpeg'): Promise<string> {
  return URL.createObjectURL(new Blob([await decifra(chiave, c)], { type: tipo }))
}

// ---- Copia di sicurezza: un file con le foto ancora cifrate (senza codice non si apre) ----

const b64 = (b: ArrayBuffer | Uint8Array) => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b)
  let s = ''
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000))
  return btoa(s)
}
const da64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const c64 = (c: Cifrato) => ({ iv: b64(c.iv), dati: b64(c.dati) })
const da64c = (c: { iv: string; dati: string }): Cifrato => ({ iv: da64(c.iv), dati: da64(c.dati).buffer as ArrayBuffer })

interface FileCopia {
  formato: 'album-1'
  sale: string
  verifica: { iv: string; dati: string }
  foto: { id: string; aggiunta: number; tipo: string; foto: { iv: string; dati: string }; mini: { iv: string; dati: string } }[]
}

export async function creaCopia(): Promise<Blob> {
  const cfg = await leggiConfig()
  if (!cfg) throw new Error('Album vuoto')
  const foto = await dbAlbum.foto.toArray()
  const f: FileCopia = { formato: 'album-1', sale: b64(cfg.sale), verifica: c64(cfg.verifica), foto: foto.map((x) => ({ id: x.id, aggiunta: x.aggiunta, tipo: x.tipo, foto: c64(x.foto), mini: c64(x.mini) })) }
  return new Blob([JSON.stringify(f)], { type: 'application/octet-stream' })
}

/**
 * Rimette le foto da una copia di sicurezza. Serve il codice con cui è stata fatta la copia:
 * le foto vengono decifrate con quello e cifrate di nuovo con la chiave di adesso. Restituisce quante ne ha aggiunte.
 */
export async function caricaCopia(testo: string, codiceCopia: string, chiave: CryptoKey): Promise<number> {
  let f: FileCopia
  try {
    f = JSON.parse(testo) as FileCopia
  } catch {
    throw new Error('Questo file non è una copia dell’album.')
  }
  if (f.formato !== 'album-1') throw new Error('Questo file non è una copia dell’album.')
  const vecchia = await provaCodice(codiceCopia, { sale: da64(f.sale), verifica: da64c(f.verifica) })
  if (!vecchia) throw new Error('Il codice della copia è sbagliato.')
  const gia = new Set(await dbAlbum.foto.toCollection().primaryKeys())
  let n = 0
  for (const x of f.foto) {
    if (gia.has(x.id)) continue
    const foto = await cifra(chiave, await decifra(vecchia, da64c(x.foto)))
    const mini = await cifra(chiave, await decifra(vecchia, da64c(x.mini)))
    await dbAlbum.foto.put({ id: x.id, aggiunta: x.aggiunta, tipo: x.tipo, foto, mini })
    n++
  }
  return n
}

/** Cambia il codice: ricifra tutte le foto con la chiave nuova. */
export async function cambiaCodice(vecchia: CryptoKey, nuovoCodice: string): Promise<CryptoKey> {
  const foto = await dbAlbum.foto.toArray()
  const sale = crypto.getRandomValues(new Uint8Array(16))
  const k = await chiaveDa(nuovoCodice, sale)
  const nuove: FotoAlbum[] = []
  for (const x of foto) nuove.push({ ...x, foto: await cifra(k, await decifra(vecchia, x.foto)), mini: await cifra(k, await decifra(vecchia, x.mini)) })
  // la cifratura va fatta prima: dentro la transazione si possono solo scrivere i dati
  const verifica = await cifra(k, new TextEncoder().encode(FRASE))
  await dbAlbum.transaction('rw', dbAlbum.config, dbAlbum.foto, async () => {
    await dbAlbum.config.put({ id: 'album', sale, verifica, creata: Date.now() })
    await dbAlbum.foto.bulkPut(nuove)
  })
  return k
}
