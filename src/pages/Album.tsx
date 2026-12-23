import { ChevronLeft, ChevronRight, Download, ImagePlus, KeyRound, Lock, Play, Trash2, Upload } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Finestra } from '../components/ui/Finestra'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import {
  aggiungiFoto,
  caricaCopia,
  cambiaCodice,
  CODICE_MINIMO,
  codiceValido,
  creaAlbum,
  creaCopia,
  elencoFoto,
  eVideo,
  leggiConfig,
  provaCodice,
  togliFoto,
  urlFoto,
  type FotoAlbum,
} from '../lib/album/album'

// mentre scegli le foto o salvi la copia il telefono può «nascondere» la pagina: in quel momento non va richiusa
let inScelta = false
const scelgo = () => {
  inScelta = true
}
const finitoDiScegliere = () => setTimeout(() => (inScelta = false), 800)

const durata = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

/** Album: le foto restano cifrate e solo su questo telefono. */
export default function Album() {
  const [chiave, setChiave] = useState<CryptoKey | null>(null)
  const naviga = useNavigate()
  // si richiude da sola appena esci dall'app o cambi pagina
  useEffect(() => {
    const via = () => {
      if (document.visibilityState === 'visible') finitoDiScegliere()
      else if (!inScelta) {
        setChiave(null)
        naviga('/', { replace: true })
      }
    }
    document.addEventListener('visibilitychange', via)
    return () => document.removeEventListener('visibilitychange', via)
  }, [naviga])

  return (
    <div className="grid gap-4">
      <IntestazionePagina titolo="Album" sottotitolo="Foto e video cifrati col tuo codice. Restano solo su questo telefono." />
      {chiave ? <Galleria chiave={chiave} onChiave={setChiave} onChiudi={() => naviga('/', { replace: true })} /> : <Sblocca onApri={setChiave} />}
    </div>
  )
}

function Sblocca({ onApri }: { onApri: (k: CryptoKey) => void }) {
  const config = useConfig()
  const [codice, setCodice] = useState('')
  const [conferma, setConferma] = useState('')
  const [errore, setErrore] = useState('')
  const [attesa, setAttesa] = useState(false)
  if (config === undefined) return null
  const nuova = config === null

  const invia = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrore('')
    if (!codiceValido(codice)) return setErrore(`Il codice deve avere almeno ${CODICE_MINIMO} cifre.`)
    if (nuova && codice !== conferma) return setErrore('I due codici non sono uguali.')
    setAttesa(true)
    const k = nuova ? await creaAlbum(codice) : await provaCodice(codice, config)
    setAttesa(false)
    if (!k) {
      setCodice('')
      return setErrore('Codice sbagliato.')
    }
    onApri(k)
  }

  return (
    <Card className="mx-auto grid w-full max-w-sm gap-3">
      <form onSubmit={(e) => void invia(e)} className="grid gap-3">
        <p className="flex items-center gap-2 font-semibold">
          <Lock className="size-5 text-acct" aria-hidden="true" />
          {nuova ? 'Scegli il codice' : 'Inserisci il codice'}
        </p>
        {nuova && <p className="text-[13px] text-mut">Almeno {CODICE_MINIMO} cifre. Ricordatelo bene: se lo dimentichi le foto non si possono più aprire, da nessuno.</p>}
        <CampoCodice etichetta="Codice" valore={codice} onCambia={setCodice} autoFocus />
        {nuova && <CampoCodice etichetta="Ripeti il codice" valore={conferma} onCambia={setConferma} />}
        {errore && <p className="text-sm text-rosso">{errore}</p>}
        <Bottone variante="primario" type="submit" disabled={attesa}>
          {attesa ? 'Un attimo…' : nuova ? 'Crea l’album' : 'Apri'}
        </Bottone>
      </form>
    </Card>
  )
}

function CampoCodice({ etichetta, valore, onCambia, autoFocus }: { etichetta: string; valore: string; onCambia: (v: string) => void; autoFocus?: boolean }) {
  return (
    <label className="grid gap-1 text-sm text-mut">
      {etichetta}
      <input
        type="password"
        inputMode="numeric"
        autoComplete="off"
        autoFocus={autoFocus}
        value={valore}
        onChange={(e) => onCambia(e.target.value.replace(/\D/g, ''))}
        className="rounded-xl border border-line bg-s2 px-3 py-2.5 text-center font-titolo text-2xl tracking-[0.4em] text-ink"
      />
    </label>
  )
}

function useConfig() {
  const [c, setC] = useState<Awaited<ReturnType<typeof leggiConfig>> | null | undefined>(undefined)
  useEffect(() => {
    void leggiConfig().then((x) => setC(x ?? null))
  }, [])
  return c
}

function Galleria({ chiave, onChiave, onChiudi }: { chiave: CryptoKey; onChiave: (k: CryptoKey) => void; onChiudi: () => void }) {
  const [foto, setFoto] = useState<FotoAlbum[] | null>(null)
  const [mini, setMini] = useState<Record<string, string>>({})
  const [aperta, setAperta] = useState<number | null>(null)
  const [stato, setStato] = useState('')
  const [finestra, setFinestra] = useState<'copia' | 'codice' | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const urls = useRef<string[]>([])

  const ricarica = useCallback(async () => setFoto(await elencoFoto()), [])
  useEffect(() => {
    void ricarica()
  }, [ricarica])

  // decifra le miniature; libera la memoria quando si chiude
  useEffect(() => {
    if (!foto) return
    let vivo = true
    const fatte: string[] = []
    void (async () => {
      for (const f of foto) {
        if (mini[f.id]) continue
        const u = await urlFoto(chiave, f.mini, f.tipo).catch(() => '')
        fatte.push(u)
        if (!vivo) return
        setMini((m) => ({ ...m, [f.id]: u }))
      }
    })()
    return () => {
      vivo = false
      urls.current.push(...fatte)
    }
  }, [foto, chiave]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => urls.current.forEach((u) => u && URL.revokeObjectURL(u)), [])

  const carica = async (files: FileList | null) => {
    finitoDiScegliere()
    if (!files?.length) return
    const lista = [...files]
    let n = 0
    const saltati: string[] = []
    for (const [i, f] of lista.entries()) {
      setStato(`Salvo ${i + 1} di ${lista.length}…${f.type.startsWith('video/') ? ' (i video lunghi ci mettono un po’)' : ''}`)
      try {
        await aggiungiFoto(chiave, f)
        n++
      } catch (e) {
        saltati.push(e instanceof Error && e.message.includes('troppo grande') ? `${f.name}: ${e.message}` : `${f.name}: non riesco a leggerlo.`)
      }
      // aggiorna la griglia man mano
      if (lista.length > 3 && i % 3 === 2) await ricarica()
    }
    setStato(
      (n ? `${n === 1 ? '1 elemento salvato' : `${n} elementi salvati`} nell’album. Ora puoi cancellarli dalla galleria del telefono.` : 'Niente salvato.') +
        (saltati.length ? ` Saltati: ${saltati.join(' ')}` : ''),
    )
    if (input.current) input.current.value = ''
    await ricarica()
  }

  if (!foto) return null
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <label className={classiBottone('primario')}>
          <ImagePlus className="size-5" aria-hidden="true" /> Aggiungi foto e video
          <input ref={input} type="file" accept="image/*,video/*" multiple className="sr-only" onClick={scelgo} onChange={(e) => void carica(e.target.files)} />
        </label>
        <Bottone onClick={() => setFinestra('copia')}>
          <Download className="size-5" aria-hidden="true" /> Copia di sicurezza
        </Bottone>
        <Bottone onClick={() => setFinestra('codice')}>
          <KeyRound className="size-5" aria-hidden="true" /> Cambia codice
        </Bottone>
        <Bottone variante="trasparente" onClick={onChiudi}>
          <Lock className="size-5" aria-hidden="true" /> Chiudi
        </Bottone>
      </div>
      {stato && <p className="text-sm text-mut" role="status">{stato}</p>}
      {foto.length === 0 ? (
        <Card className="text-center text-mut">Ancora niente. Premi «Aggiungi foto e video»: nella galleria puoi sceglierne tanti insieme.</Card>
      ) : (
        <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
          {foto.map((f, i) => (
            <li key={f.id}>
              <button type="button" onClick={() => setAperta(i)} aria-label={`Apri ${eVideo(f) ? 'il video' : 'la foto'} ${i + 1}`} className="relative block aspect-square w-full overflow-hidden rounded-lg bg-s2">
                {mini[f.id] && <img src={mini[f.id]} alt="" className="size-full object-cover" />}
                {eVideo(f) && (
                  <span className="absolute right-1 bottom-1 flex items-center gap-0.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    <Play className="size-3 fill-white" aria-hidden="true" />
                    {f.durata ? durata(f.durata) : ''}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[13px] text-mut">{foto.length} tra foto e video · si richiude da sola quando esci dall’app. Fai ogni tanto la copia di sicurezza: se cancelli i dati del browser o cambi telefono, le foto si recuperano solo da lì.</p>
      {aperta !== null && foto[aperta] && (
        <Visore
          chiave={chiave}
          foto={foto}
          indice={aperta}
          onIndice={setAperta}
          onTogli={async (id) => {
            await togliFoto(id)
            setAperta(null)
            await ricarica()
          }}
        />
      )}
      {finestra === 'copia' && <FinestraCopia chiave={chiave} onChiudi={() => setFinestra(null)} onCaricate={() => void ricarica()} />}
      {finestra === 'codice' && (
        <FinestraCodice
          chiave={chiave}
          onChiudi={() => setFinestra(null)}
          onNuova={(k) => {
            setMini({})
            onChiave(k)
            setFinestra(null)
            setStato('Codice cambiato.')
            void ricarica()
          }}
        />
      )}
    </>
  )
}

function Visore({ chiave, foto, indice, onIndice, onTogli }: { chiave: CryptoKey; foto: FotoAlbum[]; indice: number; onIndice: (i: number | null) => void; onTogli: (id: string) => Promise<void> }) {
  const f = foto[indice]
  const [url, setUrl] = useState('')
  useEffect(() => {
    let u = ''
    let vivo = true
    void urlFoto(chiave, f.foto, f.tipo).then((x) => {
      u = x
      if (vivo) setUrl(x)
      else URL.revokeObjectURL(x)
    })
    return () => {
      vivo = false
      setUrl('')
      if (u) URL.revokeObjectURL(u)
    }
  }, [chiave, f])
  return (
    <Finestra titolo={`${eVideo(f) ? 'Video' : 'Foto'} ${indice + 1} di ${foto.length}`} onChiudi={() => onIndice(null)}>
      <div className="grid gap-3">
        <div className="grid min-h-60 place-items-center overflow-hidden rounded-xl bg-black">{url ? eVideo(f) ? <video src={url} controls playsInline autoPlay className="max-h-[65dvh] w-full" /> : <img src={url} alt={`Foto ${indice + 1}`} className="max-h-[65dvh] w-auto" /> : <p className="text-mut">{eVideo(f) ? 'Apro il video…' : 'Apro la foto…'}</p>}</div>
        <div className="flex items-center justify-between gap-2">
          <Bottone aria-label="Foto precedente" disabled={indice === 0} onClick={() => onIndice(indice - 1)}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Bottone>
          <Bottone variante="trasparente" onClick={() => confirm(eVideo(f) ? 'Eliminare questo video dall’album?' : 'Eliminare questa foto dall’album?') && void onTogli(f.id)}>
            <Trash2 className="size-5" aria-hidden="true" /> Elimina
          </Bottone>
          <Bottone aria-label="Foto successiva" disabled={indice === foto.length - 1} onClick={() => onIndice(indice + 1)}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </Bottone>
        </div>
      </div>
    </Finestra>
  )
}

function FinestraCopia({ chiave, onChiudi, onCaricate }: { chiave: CryptoKey; onChiudi: () => void; onCaricate: () => void }) {
  const [msg, setMsg] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [codice, setCodice] = useState('')

  const salva = async () => {
    setMsg('Preparo il file…')
    const blob = await creaCopia()
    const nome = `album-${new Date().toISOString().slice(0, 10)}.album`
    const f = new File([blob], nome, { type: 'application/octet-stream' })
    // su iPhone si apre il menu Condividi: scegli «Salva su File» (iCloud Drive)
    if (navigator.canShare?.({ files: [f] })) {
      scelgo()
      try {
        await navigator.share({ files: [f] })
        finitoDiScegliere()
        return setMsg('Fatto. Tieni il file al sicuro: senza il codice non si apre.')
      } catch {
        finitoDiScegliere()
        return setMsg('')
      }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = nome
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    setMsg('File scaricato. Tienilo al sicuro: senza il codice non si apre.')
  }

  const rimetti = async () => {
    if (!file) return
    setMsg('Rimetto foto e video…')
    try {
      const n = await caricaCopia(file, codice, chiave)
      setMsg(n ? `Rimessi ${n} tra foto e video.` : 'Niente di nuovo: era già tutto qui.')
      onCaricate()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Non sono riuscito a leggere la copia.')
    }
  }

  return (
    <Finestra titolo="Copia di sicurezza" onChiudi={onChiudi}>
      <div className="grid gap-4">
        <div className="grid gap-2">
          <p className="text-sm text-mut">Salva un file con tutte le foto e i video, ancora cifrati. Con tanti video il file può essere grande. Su iPhone scegli «Salva su File» e mettilo su iCloud Drive.</p>
          <Bottone variante="primario" onClick={() => void salva()}>
            <Download className="size-5" aria-hidden="true" /> Salva la copia
          </Bottone>
        </div>
        <div className="grid gap-2 border-t border-line pt-4">
          <p className="text-sm text-mut">Hai cambiato telefono o perso le foto? Scegli il file della copia e scrivi il codice che avevi quando l’hai fatta.</p>
          <label className={classiBottone()}>
            <Upload className="size-5" aria-hidden="true" /> {file ? file.name : 'Scegli il file'}
            <input type="file" className="sr-only" onClick={scelgo} onChange={(e) => (finitoDiScegliere(), setFile(e.target.files?.[0] ?? null))} />
          </label>
          {file && (
            <>
              <CampoCodice etichetta="Codice della copia" valore={codice} onCambia={setCodice} />
              <Bottone onClick={() => void rimetti()} disabled={!codiceValido(codice)}>
                Rimetti le foto
              </Bottone>
            </>
          )}
        </div>
        {msg && (
          <p className="text-sm" role="status">
            {msg}
          </p>
        )}
      </div>
    </Finestra>
  )
}

function FinestraCodice({ chiave, onChiudi, onNuova }: { chiave: CryptoKey; onChiudi: () => void; onNuova: (k: CryptoKey) => void }) {
  const [nuovo, setNuovo] = useState('')
  const [conferma, setConferma] = useState('')
  const [msg, setMsg] = useState('')
  const invia = async () => {
    if (!codiceValido(nuovo)) return setMsg(`Almeno ${CODICE_MINIMO} cifre.`)
    if (nuovo !== conferma) return setMsg('I due codici non sono uguali.')
    setMsg('Cambio il codice…')
    onNuova(await cambiaCodice(chiave, nuovo))
  }
  return (
    <Finestra titolo="Cambia codice" onChiudi={onChiudi}>
      <div className="grid gap-3">
        <CampoCodice etichetta="Nuovo codice" valore={nuovo} onCambia={setNuovo} autoFocus />
        <CampoCodice etichetta="Ripeti il nuovo codice" valore={conferma} onCambia={setConferma} />
        <p className="text-[13px] text-mut">Le copie di sicurezza già fatte restano col codice vecchio.</p>
        {msg && <p className="text-sm">{msg}</p>}
        <Bottone variante="primario" onClick={() => void invia()}>
          Cambia codice
        </Bottone>
      </div>
    </Finestra>
  )
}
