import { create } from 'zustand'
import { aggiungiFoto, appDavanti, dbAlbum } from './album'

/**
 * La coda dei caricamenti vive fuori dalla pagina: continua se cambi pagina o se l'album si richiude.
 * Uscendo dall'app il telefono la mette in pausa (non c'è modo di evitarlo da un'app web su iPhone): riprende quando torni.
 * Se l'app viene chiusa del tutto, resta scritto quanti ne mancavano.
 */
interface StatoCoda {
  attiva: boolean
  fatti: number
  totale: number
  esito: string
  aggiungi: (chiave: CryptoKey, files: File[]) => void
}

const RIMASTI = 'locale:album-rimasti'
export const rimasti = () => Number(localStorage.getItem(RIMASTI) ?? 0)
export const scordaRimasti = () => localStorage.removeItem(RIMASTI)

const attesa: { chiave: CryptoKey; file: File }[] = []

const spazioFinito = (e: unknown) => {
  const x = e as { name?: string; inner?: { name?: string } } | null
  return x?.name === 'QuotaExceededError' || x?.inner?.name === 'QuotaExceededError'
}

/** Prova a salvare; se il telefono ha sospeso l'app a metà, aspetta che torni davanti, riapre il database e riprova. */
async function salva(chiave: CryptoKey, file: File) {
  for (let volta = 0; ; volta++) {
    let uscita = document.visibilityState !== 'visible'
    const via = () => {
      uscita = true
    }
    document.addEventListener('visibilitychange', via)
    try {
      return await aggiungiFoto(chiave, file)
    } catch (e) {
      const database = /database|InvalidState|Abort|Transaction/i.test(`${(e as Error)?.name} ${(e as Error)?.message}`)
      if (spazioFinito(e) || volta >= 2 || !(uscita || database)) throw e
      await appDavanti()
      dbAlbum.close({ disableAutoOpen: false })
      await dbAlbum.open()
    } finally {
      document.removeEventListener('visibilitychange', via)
    }
  }
}

/** Tiene acceso lo schermo mentre salva: se si spegne, il telefono mette in pausa. */
function schermoAcceso() {
  let blocco: WakeLockSentinel | undefined
  let finito = false
  const chiedi = () => {
    if (document.visibilityState !== 'visible') return
    void navigator.wakeLock
      ?.request('screen')
      .then((b) => {
        if (finito) void b.release()
        else blocco = b
      })
      .catch(() => undefined)
  }
  chiedi()
  document.addEventListener('visibilitychange', chiedi)
  return () => {
    finito = true
    document.removeEventListener('visibilitychange', chiedi)
    void blocco?.release().catch(() => undefined)
  }
}

export const useCoda = create<StatoCoda>()((set, get) => {
  const lavora = async () => {
    const spegni = schermoAcceso()
    let nuove = 0
    let doppioni = 0
    let pieno = 0
    const saltati: string[] = []
    while (attesa.length) {
      localStorage.setItem(RIMASTI, String(attesa.length))
      const { chiave, file } = attesa[0]
      try {
        if ((await salva(chiave, file)) === 'doppione') doppioni++
        else nuove++
      } catch (e) {
        if (spazioFinito(e)) {
          pieno = attesa.length
          attesa.length = 0
          break
        }
        saltati.push(e instanceof Error && e.message.includes('troppo grande') ? `${file.name}: ${e.message}` : `${file.name}: non riesco a leggerlo.`)
      }
      attesa.shift()
      set({ fatti: get().fatti + 1 })
      // un respiro tra uno e l'altro, così l'app risponde ai tocchi
      await new Promise((ok) => setTimeout(ok, 0))
    }
    scordaRimasti()
    spegni()
    const frasi = [nuove ? `${nuove === 1 ? '1 elemento salvato' : `${nuove} elementi salvati`} nell’album.` : 'Niente di nuovo salvato.']
    if (doppioni) frasi.push(doppioni === 1 ? '1 era già nell’album: non l’ho aggiunto di nuovo.' : `${doppioni} erano già nell’album: non li ho aggiunti di nuovo.`)
    if (pieno) frasi.push(`Lo spazio sul telefono è finito: ${pieno} non salvati. Non cancellarli dalla galleria.`)
    if (saltati.length) frasi.push(`Saltati, non cancellarli dalla galleria: ${saltati.join(' ')}`)
    if (nuove && !pieno && !saltati.length) frasi.push('Ora puoi cancellarli dalla galleria del telefono.')
    set({ attiva: false, esito: frasi.join(' ') })
  }
  return {
    attiva: false,
    fatti: 0,
    totale: 0,
    esito: '',
    aggiungi: (chiave, files) => {
      if (!files.length) return
      attesa.push(...files.map((file) => ({ chiave, file })))
      if (get().attiva) return set({ totale: get().totale + files.length })
      set({ attiva: true, fatti: 0, totale: files.length, esito: '' })
      void lavora()
    },
  }
})
