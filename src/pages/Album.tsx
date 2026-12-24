import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Copy, Download, ImagePlus, KeyRound, Lock, Play, Trash2, Upload } from 'lucide-react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Finestra } from '../components/ui/Finestra'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import {
  caricaCopia,
  cambiaCodice,
  CODICE_MINIMO,
  codiceValido,
  creaAlbum,
  completaVoci,
  creaCopia,
  dbAlbum,
  elencoVoci,
  eVideo,
  leggiConfig,
  provaCodice,
  togliFoto,
  urlFoto,
  type Voce,
} from '../lib/album/album'
import { rimasti, scordaRimasti, useCoda } from '../lib/album/coda'
import { trovaIdentici, trovaSimili, type Gruppo } from '../lib/album/doppioni'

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
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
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
    <Card className="mx-auto grid w-full max-w-sm grid-cols-[minmax(0,1fr)] gap-3">
      <form onSubmit={(e) => void invia(e)} className="grid grid-cols-[minmax(0,1fr)] gap-3">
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
    <label className="grid grid-cols-[minmax(0,1fr)] gap-1 text-sm text-mut">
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
  const foto = useLiveQuery(elencoVoci)
  const coda = useCoda()
  const [aperta, setAperta] = useState<string | null>(null)
  const [stato, setStato] = useState('')
  const [sistemo, setSistemo] = useState('Apro l’album…')
  const [interrotti, setInterrotti] = useState(() => (useCoda.getState().attiva ? 0 : rimasti()))
  const [trovati, setTrovati] = useState(0)
  const [finestra, setFinestra] = useState<'copia' | 'codice' | 'doppioni' | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const chiudiFinestra = useCallback(() => setFinestra(null), [])
  const chiudiVisore = useCallback(() => setAperta(null), [])

  // la prima volta crea le schede leggere delle foto che c'erano già
  useEffect(() => {
    void completaVoci((i, n) => setSistemo(`Sistemo l’album, solo per questa volta: ${i + 1} di ${n}…`))
      .then(() => setSistemo(''))
      .catch(() => setSistemo('Non riesco a leggere tutto l’album: chiudilo e riaprilo.'))
  }, [])

  // all'apertura e a fine caricamento cerca da solo i file identici
  useEffect(() => {
    if (sistemo || coda.attiva) return
    let vivo = true
    void trovaIdentici(chiave, () => !vivo)
      .then((g) => vivo && setTrovati(g.reduce((n, x) => n + x.voci.length - 1, 0)))
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [chiave, sistemo, coda.attiva, foto?.length])

  const carica = (files: FileList | null) => {
    finitoDiScegliere()
    if (!files?.length) return
    setStato('')
    setInterrotti(0)
    coda.aggiungi(chiave, [...files])
    if (input.current) input.current.value = ''
  }

  const indice = foto?.findIndex((f) => f.id === aperta) ?? -1
  if (!foto) return null
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <label className={classiBottone('primario')}>
          <ImagePlus className="size-5" aria-hidden="true" /> Aggiungi foto e video
          <input ref={input} type="file" accept="image/*,video/*" multiple className="sr-only" onClick={scelgo} onChange={(e) => carica(e.target.files)} />
        </label>
        <Bottone onClick={() => setFinestra('doppioni')} disabled={coda.attiva || !!sistemo}>
          <Copy className="size-5" aria-hidden="true" /> Cerca doppioni
        </Bottone>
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
      {coda.attiva && (
        <Card className="grid gap-2">
          <p className="text-sm font-semibold" role="status">
            Salvo {Math.min(coda.fatti + 1, coda.totale)} di {coda.totale}…
          </p>
          <progress className="h-2 w-full accent-acc" value={coda.fatti} max={coda.totale} aria-label="Avanzamento" />
          <p className="text-[13px] text-mut">Puoi girare nelle altre pagine dell’app: continua da solo. Se esci dall’app il telefono lo mette in pausa e riprende quando torni. Non chiuderla del tutto.</p>
        </Card>
      )}
      {!coda.attiva && interrotti > 0 && (
        <Card className="grid gap-2">
          <p className="text-sm">L’altra volta il caricamento si è interrotto: ne mancavano {interrotti}. Scegli di nuovo le stesse foto: quelle già salvate le salto.</p>
          <Bottone
            piccolo
            className="justify-self-start"
            onClick={() => {
              scordaRimasti()
              setInterrotti(0)
            }}
          >
            Ho capito
          </Bottone>
        </Card>
      )}
      {trovati > 0 && !coda.attiva && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold">{trovati === 1 ? 'C’è 1 doppione' : `Ci sono ${trovati} doppioni`} nell’album.</p>
          <Bottone variante="primario" piccolo onClick={() => setFinestra('doppioni')}>
            <Trash2 aria-hidden="true" /> Cancella doppioni
          </Bottone>
        </Card>
      )}
      {(sistemo || stato || (!coda.attiva && coda.esito)) && (
        <p className="text-sm text-mut" role="status">
          {sistemo || stato || coda.esito}
        </p>
      )}
      {foto.length === 0 ? sistemo || coda.attiva ? null : (
        <Card className="text-center text-mut">Ancora niente. Premi «Aggiungi foto e video»: nella galleria puoi sceglierne tanti insieme.</Card>
      ) : (
        <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
          {foto.map((f, i) => (
            <Casella key={f.id} id={f.id} video={eVideo(f)} secondi={f.durata} numero={i + 1} chiave={chiave} onApri={setAperta} />
          ))}
        </ul>
      )}
      <p className="text-[13px] text-mut">{foto.length} tra foto e video · si richiude da sola quando esci dall’app. Fai ogni tanto la copia di sicurezza: se cancelli i dati del browser o cambi telefono, le foto si recuperano solo da lì.</p>
      {indice >= 0 && (
        <Visore
          chiave={chiave}
          foto={foto}
          indice={indice}
          onVai={setAperta}
          onChiudi={chiudiVisore}
          onTogli={async (id) => {
            setAperta(null)
            await togliFoto([id])
          }}
        />
      )}
      {finestra === 'copia' && <FinestraCopia chiave={chiave} onChiudi={chiudiFinestra} />}
      {finestra === 'doppioni' && <FinestraDoppioni chiave={chiave} onChiudi={chiudiFinestra} />}
      {finestra === 'codice' && (
        <FinestraCodice
          chiave={chiave}
          onChiudi={chiudiFinestra}
          onNuova={(k) => {
            onChiave(k)
            setFinestra(null)
            setStato('Codice cambiato.')
          }}
        />
      )}
    </>
  )
}

/** La miniatura si legge e si decifra solo quando sta per entrare nello schermo. */
function useMiniatura(chiave: CryptoKey, id: string) {
  const posto = useRef<HTMLButtonElement>(null)
  const [url, setUrl] = useState('')
  useEffect(() => {
    let vivo = true
    let u = ''
    const oss = new IntersectionObserver(
      (e) => {
        if (!e.some((x) => x.isIntersecting)) return
        oss.disconnect()
        void dbAlbum.mini
          .get(id)
          .then((m) => (m && vivo ? urlFoto(chiave, m.mini) : ''))
          .then((x) => {
            if (!vivo) return x && URL.revokeObjectURL(x)
            u = x
            setUrl(x)
          })
          .catch(() => undefined)
      },
      { rootMargin: '600px' },
    )
    if (posto.current) oss.observe(posto.current)
    return () => {
      vivo = false
      oss.disconnect()
      if (u) URL.revokeObjectURL(u)
    }
  }, [chiave, id])
  return { posto, url }
}

const Casella = memo(function Casella({ id, video, secondi, numero, chiave, onApri }: { id: string; video: boolean; secondi?: number; numero: number; chiave: CryptoKey; onApri: (id: string) => void }) {
  const { posto, url } = useMiniatura(chiave, id)
  return (
    <li>
      <button ref={posto} type="button" onClick={() => onApri(id)} aria-label={`Apri ${video ? 'il video' : 'la foto'} ${numero}`} className="relative block aspect-square w-full overflow-hidden rounded-lg bg-s2">
        {url && <img src={url} alt="" decoding="async" className="size-full object-cover" />}
        {video && (
          <span className="absolute right-1 bottom-1 flex items-center gap-0.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">
            <Play className="size-3 fill-white" aria-hidden="true" />
            {secondi ? durata(secondi) : ''}
          </span>
        )}
      </button>
    </li>
  )
})

function FinestraDoppioni({ chiave, onChiudi }: { chiave: CryptoKey; onChiudi: () => void }) {
  const [gruppi, setGruppi] = useState<Gruppo[] | null>(null)
  const [via, setVia] = useState<Set<string>>(new Set())
  const [msg, setMsg] = useState('Cerco i doppioni…')
  const [cancello, setCancello] = useState(false)
  useEffect(() => {
    let vivo = true
    void (async () => {
      const identici = await trovaIdentici(chiave, () => !vivo)
      const simili = await trovaSimili(chiave, identici, (i, n) => vivo && setMsg(`Confronto le foto: ${i} di ${n}…`), () => !vivo)
      if (!vivo) return
      setGruppi([...identici, ...simili])
      // solo i file identici sono già segnati: quelli simili li scegli tu
      setVia(new Set(identici.flatMap((g) => g.voci.slice(1).map((v) => v.id))))
      setMsg('')
    })().catch(() => vivo && setMsg('Non sono riuscito a finire la ricerca: chiudi e riprova.'))
    return () => {
      vivo = false
    }
  }, [chiave])

  const tocca = (g: Gruppo, id: string) => {
    const s = new Set(via)
    if (s.has(id)) s.delete(id)
    else s.add(id)
    // almeno uno per gruppo resta sempre
    if (g.voci.every((v) => s.has(v.id))) return setMsg('Almeno una per gruppo deve restare.')
    setMsg('')
    setVia(s)
  }
  const cancella = async () => {
    if (!confirm(via.size === 1 ? 'Eliminare per sempre 1 doppione dall’album?' : `Eliminare per sempre ${via.size} doppioni dall’album?`)) return
    setCancello(true)
    try {
      await togliFoto([...via])
      setMsg(via.size === 1 ? '1 doppione cancellato.' : `${via.size} doppioni cancellati.`)
      setVia(new Set())
      setGruppi([])
    } catch {
      setMsg('Non sono riuscito a cancellarli: riprova.')
    }
    setCancello(false)
  }

  return (
    <Finestra titolo="Doppioni" onChiudi={onChiudi}>
      <div className="grid gap-4">
        {gruppi && gruppi.length === 0 && !msg && <p className="text-mut">Nessun doppione: tutto a posto.</p>}
        {gruppi && gruppi.length > 0 && <p className="text-sm text-mut">Tocca una foto per segnarla da cancellare o per tenerla. Quelle solo «simili» non sono segnate: controllale tu, potrebbero essere scatti diversi.</p>}
        {gruppi?.map((g) => (
          <section key={g.voci[0].id} className="grid gap-2">
            <h3 className="text-sm font-semibold">{g.tipo === 'identici' ? 'Identiche' : 'Molto simili'}</h3>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {g.voci.map((v) => (
                <Scelta key={v.id} voce={v} chiave={chiave} segnata={via.has(v.id)} onTocca={() => tocca(g, v.id)} />
              ))}
            </ul>
          </section>
        ))}
        {msg && (
          <p className="text-sm" role="status">
            {msg}
          </p>
        )}
        {gruppi && gruppi.length > 0 && (
          <Bottone variante="primario" className="sticky bottom-0" disabled={!via.size || cancello} onClick={() => void cancella()}>
            <Trash2 aria-hidden="true" /> Cancella doppioni ({via.size})
          </Bottone>
        )}
      </div>
    </Finestra>
  )
}

function Scelta({ voce, chiave, segnata, onTocca }: { voce: Voce; chiave: CryptoKey; segnata: boolean; onTocca: () => void }) {
  const { posto, url } = useMiniatura(chiave, voce.id)
  return (
    <li className="grid gap-1 text-center text-[12px]">
      <button ref={posto} type="button" aria-pressed={segnata} aria-label={segnata ? 'Da cancellare' : 'Da tenere'} onClick={onTocca} className={`relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-s2 ${segnata ? 'border-rosso' : 'border-transparent'}`}>
        {url && <img src={url} alt="" className={`size-full object-cover ${segnata ? 'opacity-45' : ''}`} />}
        {segnata && <Trash2 className="absolute top-1 right-1 size-5 rounded bg-black/70 p-0.5 text-white" aria-hidden="true" />}
      </button>
      <span className={segnata ? 'text-rosso' : 'text-mut'}>
        {segnata ? 'Cancello' : 'Tengo'} · {(voce.misura / 1048576).toFixed(1).replace('.', ',')} MB
      </span>
    </li>
  )
}

function Visore({ chiave, foto, indice, onVai, onChiudi, onTogli }: { chiave: CryptoKey; foto: Voce[]; indice: number; onVai: (id: string) => void; onChiudi: () => void; onTogli: (id: string) => Promise<void> }) {
  const f = foto[indice]
  const { id, tipo } = f
  const [url, setUrl] = useState('')
  useEffect(() => {
    let u = ''
    let vivo = true
    void dbAlbum.foto
      .get(id)
      .then((x) => (x && vivo ? urlFoto(chiave, x.foto, tipo) : ''))
      .then((x) => {
        if (!vivo) return x && URL.revokeObjectURL(x)
        u = x
        setUrl(x)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
      setUrl('')
      if (u) URL.revokeObjectURL(u)
    }
  }, [chiave, id, tipo])
  return (
    <Finestra titolo={`${eVideo(f) ? 'Video' : 'Foto'} ${indice + 1} di ${foto.length}`} onChiudi={onChiudi}>
      <div className="grid gap-3">
        <div className="grid min-h-60 place-items-center overflow-hidden rounded-xl bg-black">{url ? eVideo(f) ? <video src={url} controls playsInline autoPlay className="max-h-[65dvh] w-full" /> : <img src={url} alt={`Foto ${indice + 1}`} className="max-h-[65dvh] w-auto" /> : <p className="text-mut">{eVideo(f) ? 'Apro il video…' : 'Apro la foto…'}</p>}</div>
        <div className="flex items-center justify-between gap-2">
          <Bottone aria-label="Foto precedente" disabled={indice === 0} onClick={() => onVai(foto[indice - 1].id)}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Bottone>
          <Bottone variante="trasparente" onClick={() => confirm(eVideo(f) ? 'Eliminare questo video dall’album?' : 'Eliminare questa foto dall’album?') && void onTogli(f.id)}>
            <Trash2 className="size-5" aria-hidden="true" /> Elimina
          </Bottone>
          <Bottone aria-label="Foto successiva" disabled={indice === foto.length - 1} onClick={() => onVai(foto[indice + 1].id)}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </Bottone>
        </div>
      </div>
    </Finestra>
  )
}

function FinestraCopia({ chiave, onChiudi }: { chiave: CryptoKey; onChiudi: () => void }) {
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
