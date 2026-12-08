import type { Riga } from './leggiTesto'
import { righeDaTesto } from './leggiTesto'

export interface Documento {
  righe: Riga[]
  /** Lo stesso contenuto in testo semplice (per Gemini e per l'anteprima). */
  testo: string
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Una cella di Excel in testo: le date come 03/11/2026, le durate come 31:20. */
function cella(v: unknown): string {
  if (v === null || v === undefined || typeof v === 'boolean') return ''
  if (v instanceof Date) {
    // Excel salva le ore senza data come 30/12/1899
    if (v.getUTCFullYear() < 1901) {
      const h = v.getUTCHours()
      return h ? `${h}:${pad(v.getUTCMinutes())}:${pad(v.getUTCSeconds())}` : `${v.getUTCMinutes()}:${pad(v.getUTCSeconds())}`
    }
    return `${pad(v.getUTCDate())}/${pad(v.getUTCMonth() + 1)}/${v.getUTCFullYear()}`
  }
  return String(v).trim()
}

export const comeTesto = (righe: Riga[]) =>
  righe
    .map((r) => r.filter(Boolean).join(' | '))
    .filter(Boolean)
    .join('\n')

async function leggiExcel(f: File): Promise<Riga[]> {
  const { default: leggi } = await import('read-excel-file/browser')
  const fogli = await leggi(f)
  const righe: Riga[] = []
  for (const foglio of fogli) {
    if (fogli.length > 1) righe.push([foglio.sheet])
    for (const r of foglio.data) righe.push(r.map(cella))
    righe.push([])
  }
  return righe
}

/** CSV con virgola, punto e virgola o tabulazione, e le virgolette. */
export function leggiCsv(t: string): Riga[] {
  const prima = t.split('\n', 1)[0]
  const sep = [';', '\t', ','].map((s) => [s, prima.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0]
  const righe: Riga[] = []
  let riga: string[] = []
  let campo = ''
  let tra = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (tra) {
      if (c === '"' && t[i + 1] === '"') {
        campo += '"'
        i++
      } else if (c === '"') tra = false
      else campo += c
    } else if (c === '"') tra = true
    else if (c === sep) {
      riga.push(campo)
      campo = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      riga.push(campo)
      righe.push(riga)
      riga = []
      campo = ''
    } else campo += c
  }
  if (campo || riga.length) righe.push([...riga, campo])
  return righe
}

interface Pezzo {
  t: string
  x: number
  y: number
  w: number
  h: number
}
interface RigaPdf {
  celle: { t: string; x: number }[]
  y: number
  h: number
}

/** Raggruppa i pezzi di testo di una pagina in righe e celle (uno spazio grande separa due colonne). */
export function righeDaPezzi(pezzi: Pezzo[]): RigaPdf[] {
  const righe: RigaPdf[] = []
  const ordinati = [...pezzi].sort((a, b) => b.y - a.y || a.x - b.x)
  let gruppo: Pezzo[] = []
  const chiudi = () => {
    if (!gruppo.length) return
    gruppo.sort((a, b) => a.x - b.x)
    const celle: { t: string; x: number }[] = []
    let fine = -Infinity
    for (const g of gruppo) {
      if (celle.length && g.x - fine < g.h * 1.2) celle[celle.length - 1].t += (g.x - fine > g.h * 0.15 ? ' ' : '') + g.t
      else celle.push({ t: g.t, x: g.x })
      fine = g.x + g.w
    }
    righe.push({ celle: celle.map((c) => ({ ...c, t: c.t.trim() })), y: gruppo[0].y, h: gruppo[0].h })
    gruppo = []
  }
  for (const pz of ordinati) {
    if (gruppo.length && Math.abs(gruppo[0].y - pz.y) > pz.h / 2) chiudi()
    gruppo.push(pz)
  }
  chiudi()
  return unisciACapo(righe)
}

/**
 * Nelle tabelle dei PDF il testo lungo va a capo dentro la cella: la riga sotto ha meno celle,
 * è molto vicina e ogni pezzo sta sotto una colonna della riga sopra. Quei pezzi tornano nella loro cella.
 */
function unisciACapo(righe: RigaPdf[]): RigaPdf[] {
  const ris: RigaPdf[] = []
  for (const r of righe) {
    const sopra = ris[ris.length - 1]
    const vicina = sopra && sopra.y - r.y <= r.h * 1.5
    const allineata = sopra && r.celle.every((c) => sopra.celle.some((s) => Math.abs(s.x - c.x) <= 3))
    if (sopra && vicina && allineata && sopra.celle.length >= 2 && r.celle.length < sopra.celle.length) {
      for (const c of r.celle) {
        const s = sopra.celle.find((x) => Math.abs(x.x - c.x) <= 3)!
        s.t = `${s.t} ${c.t}`
      }
      sopra.y = r.y
    } else ris.push({ ...r, celle: r.celle.map((c) => ({ ...c })) })
  }
  return ris
}

/** Il testo di un PDF, riga per riga e cella per cella. */
async function leggiPdf(f: File): Promise<Riga[]> {
  const pdfjs = await import('pdfjs-dist')
  const { default: worker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise
  const righe: Riga[] = []
  for (let p = 1; p <= doc.numPages; p++) {
    const { items } = await (await doc.getPage(p)).getTextContent()
    const pezzi = items
      .filter((x): x is typeof x & { str: string; transform: number[]; width: number } => 'str' in x && !!x.str.trim())
      .map((x) => ({ t: x.str, x: x.transform[4], y: x.transform[5], w: x.width, h: Math.abs(x.transform[3]) || 10 }))
    for (const r of righeDaPezzi(pezzi)) righe.push(r.celle.map((c) => c.t))
    righe.push([])
  }
  return righe
}

/** Legge un file di qualsiasi tipo supportato. */
export async function leggiFile(f: File): Promise<Documento> {
  const nome = f.name.toLowerCase()
  let righe: Riga[]
  if (/\.(xlsx|xlsm)$/.test(nome)) righe = await leggiExcel(f)
  else if (nome.endsWith('.xls') || nome.endsWith('.numbers')) throw new Error('Questo formato non lo leggo: salvalo come Excel (.xlsx) o CSV e riprova.')
  else if (nome.endsWith('.pdf')) righe = await leggiPdf(f)
  else if (nome.endsWith('.csv')) righe = leggiCsv(await f.text())
  else if (/\.(docx|doc|pages)$/.test(nome)) throw new Error('I documenti Word non li leggo: salvalo come PDF, oppure copia il testo e incollalo qui.')
  else righe = righeDaTesto(await f.text())
  return { righe, testo: comeTesto(righe) }
}

export const daTesto = (t: string): Documento => {
  const righe = righeDaTesto(t)
  return { righe, testo: t }
}
