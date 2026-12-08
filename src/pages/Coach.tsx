import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { KeyRound, Send, Sparkles, Trash2, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { leggiPiano, salvaPiano } from '../lib/allenamento/piano'
import { chiediGemini, ErroreGemini, type Messaggio } from '../lib/assistente/gemini'
import { parla, stopVoce, voceDisponibile } from '../lib/assistente/voce'
import { cosaMigliorare, type Punto } from '../lib/coach/analisi'
import { caricaDati, profiloTesto } from '../lib/coach/dati'
import { DOMANDE, rispondi, type IdDomanda } from '../lib/coach/regole'
import { useImpostazioni } from '../store/impostazioni'

const CHIAVE_CHAT = 'palestra-chat'
const leggiChat = (): Messaggio[] => {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE_CHAT) ?? '[]') as Messaggio[]
  } catch {
    return []
  }
}

/** Applica da solo un consiglio al piano: per un esercizio fermo, una serie in più e meno ripetizioni. */
async function applica(p: Punto) {
  if (p.azione?.tipo !== 'schema') return
  const { esercizio, giorno } = p.azione
  const piano = await leggiPiano()
  await salvaPiano({
    ...piano,
    giorni: piano.giorni.map((g, i) => (i !== giorno ? g : { ...g, esercizi: g.esercizi.map((v) => (v.esercizio === esercizio ? { ...v, serie: v.serie + 1, rip: Math.max(5, v.rip - 2) } : v)) })),
  })
}

export default function Coach() {
  const imp = useImpostazioni()
  const dati = useLiveQuery(() => caricaDati(), [])
  const [chat, setChat] = useState<Messaggio[]>(leggiChat)
  const [testo, setTesto] = useState('')
  const [attesa, setAttesa] = useState(false)
  const [applicati, setApplicati] = useState<string[]>([])
  const [leggi, setLeggi] = useState(imp.voce)
  const fondo = useRef<HTMLDivElement>(null)
  const annulla = useRef<AbortController | null>(null)

  useEffect(() => {
    localStorage.setItem(CHIAVE_CHAT, JSON.stringify(chat.slice(-40)))
    fondo.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [chat])
  useEffect(() => () => {
    annulla.current?.abort()
    stopVoce()
  }, [])

  const risposta = (t: string) => {
    setChat((c) => [...c, { da: 'coach', testo: t }])
    if (leggi) parla(t)
  }

  const chiedi = async (domanda: string, id?: IdDomanda) => {
    if (!domanda.trim() || attesa) return
    const d = dati ?? (await caricaDati())
    const storia = chat.slice(-8)
    setChat((c) => [...c, { da: 'io', testo: domanda }])
    setTesto('')
    // prima le regole dell'app (sempre disponibili, anche senza chiave)
    const pronta = rispondi(d, id ?? domanda)
    if (pronta && (id || !imp.chiaveGemini)) return risposta(pronta)
    if (!imp.chiaveGemini)
      return risposta('Per le domande libere mi serve una chiave gratuita di Google Gemini: la metti in Impostazioni (ci vogliono 2 minuti). Intanto prova le domande pronte qui sopra.')
    setAttesa(true)
    annulla.current = new AbortController()
    try {
      const t = await chiediGemini({ chiave: imp.chiaveGemini, modello: imp.modelloGemini, domanda, storia, profilo: profiloTesto(d, imp.nome, imp.eta), segnale: annulla.current.signal })
      risposta(t)
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      risposta(pronta || (e instanceof ErroreGemini ? e.message : 'Non riesco a contattare Gemini adesso. Riprova tra poco.'))
    } finally {
      setAttesa(false)
    }
  }

  const punti = dati ? cosaMigliorare(dati) : []

  return (
    <>
      <IntestazionePagina
        titolo="Coach"
        sottotitolo="Chiedimi dei tuoi allenamenti: conosco il piano, i pesi, le corse e come stai."
        azioni={
          voceDisponibile() ? (
            <Bottone
              aria-pressed={leggi}
              onClick={() => {
                if (leggi) stopVoce()
                setLeggi(!leggi)
              }}
            >
              {leggi ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />} {leggi ? 'Voce accesa' : 'Voce spenta'}
            </Bottone>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="grid content-start gap-4">
          <Card>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Sparkles className="size-5 text-acct" aria-hidden="true" /> Cosa migliorare
            </h2>
            {punti.length === 0 ? (
              <p className="mt-2 text-mut">Per ora niente da segnalare: continua così!</p>
            ) : (
              <ol className="mt-3 grid gap-2">
                {punti.map((p, i) => (
                  <li key={p.testo} className="rounded-xl bg-s2 p-3 text-[15px]">
                    <span className="font-semibold">{i + 1}.</span> {p.testo}
                    <div className="mt-2 flex flex-wrap gap-2">
                      {p.link && (
                        <Link to={p.link.percorso} className={classiBottone('normale', true)}>
                          {p.link.nome}
                        </Link>
                      )}
                      {p.azione &&
                        (applicati.includes(p.testo) ? (
                          <span className="text-sm font-semibold text-acct">Fatto: piano aggiornato ✓</span>
                        ) : (
                          <Bottone
                            piccolo
                            variante="primario"
                            onClick={async () => {
                              await applica(p)
                              setApplicati((a) => [...a, p.testo])
                            }}
                          >
                            Applica al piano
                          </Bottone>
                        ))}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          {!imp.chiaveGemini && (
            <Card className="flex items-start gap-3">
              <KeyRound className="mt-0.5 size-6 shrink-0 text-acct" aria-hidden="true" />
              <div>
                <p className="font-semibold">Domande libere con Gemini</p>
                <p className="mt-1 text-[15px] text-mut">Le domande pronte funzionano sempre. Per chiedere qualsiasi cosa serve una chiave gratuita di Google AI Studio.</p>
                <Link to="/impostazioni" className={clsx(classiBottone('normale', true), 'mt-2')}>
                  Aggiungi la chiave
                </Link>
              </div>
            </Card>
          )}
        </div>

        <Card className="flex min-h-[60dvh] flex-col p-0">
          <div className="flex-1 overflow-y-auto p-4" aria-live="polite">
            {chat.length === 0 && <p className="py-6 text-center text-mut">Fai una domanda o tocca una di quelle pronte.</p>}
            <ul className="grid gap-3">
              {chat.map((m, i) => (
                <li key={i} className={clsx('max-w-[88%] rounded-2xl px-4 py-2.5 text-[15px] whitespace-pre-line', m.da === 'io' ? 'justify-self-end bg-acc text-acc-ink' : 'justify-self-start bg-s2')}>
                  <span className="sr-only">{m.da === 'io' ? 'Tu: ' : 'Coach: '}</span>
                  {m.testo}
                </li>
              ))}
              {attesa && (
                <li className="justify-self-start rounded-2xl bg-s2 px-4 py-3" aria-label="Il coach sta scrivendo">
                  <span className="punto-pensa" />
                  <span className="punto-pensa" />
                  <span className="punto-pensa" />
                </li>
              )}
            </ul>
            <div ref={fondo} />
          </div>
          <div className="border-t border-line p-3">
            <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
              {(Object.keys(DOMANDE) as IdDomanda[]).map((id) => (
                <button key={id} type="button" disabled={attesa} onClick={() => void chiedi(DOMANDE[id], id)} className="min-h-10 shrink-0 rounded-full border border-line bg-s1 px-3.5 text-sm font-medium disabled:opacity-50">
                  {DOMANDE[id]}
                </button>
              ))}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void chiedi(testo)
              }}
            >
              <label className="sr-only" htmlFor="domanda">
                La tua domanda
              </label>
              <input id="domanda" value={testo} onChange={(e) => setTesto(e.target.value)} placeholder="es. Come miglioro il ritmo nei 10 km?" className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-s1 px-3" />
              <Bottone type="submit" variante="primario" aria-label="Invia" disabled={!testo.trim() || attesa}>
                <Send aria-hidden="true" />
              </Bottone>
              {chat.length > 0 && (
                <Bottone aria-label="Cancella la conversazione" onClick={() => confirm('Cancellare la conversazione?') && setChat([])}>
                  <Trash2 aria-hidden="true" />
                </Bottone>
              )}
            </form>
          </div>
        </Card>
      </div>
    </>
  )
}
