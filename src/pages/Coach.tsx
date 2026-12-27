import { cassetto, ROSA } from '../app/versione'
import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ClipboardList, Dumbbell, Footprints, KeyRound, Moon, PersonStanding, Pill, Scale, Send, Trash2, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Testata } from '../components/scene/Testata'
import { GraficoChat } from '../components/grafici/GraficoChat'
import { chiediGemini, ErroreGemini, ISTRUZIONI, type Messaggio } from '../lib/assistente/gemini'
import { parla, stopVoce, voceDisponibile } from '../lib/assistente/voce'
import { caricaDati, profiloTesto } from '../lib/coach/dati'
import { elencoGrafici, estraiGrafici, graficiDaDomanda } from '../lib/coach/grafici'
import { CON_GRAFICO, DOMANDE, rispondi, type IdDomanda } from '../lib/coach/regole'
import { useImpostazioni } from '../store/impostazioni'

const CHIAVE_CHAT = cassetto('palestra-chat')
const leggiChat = (): Messaggio[] => {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE_CHAT) ?? '[]') as Messaggio[]
  } catch {
    return []
  }
}

/** Icona e colore di ogni domanda pronta. */
const TINTE: Record<IdDomanda, [typeof Send, string]> = {
  resoconto: [ClipboardList, '#5cc4ff'],
  km: [Footprints, '#ff935c'],
  peso: [Scale, '#b394ff'],
  sonno: [Moon, '#ffd36a'],
  integratori: [Pill, '#3fdcae'],
  carichi: [Dumbbell, '#5c8bff'],
  stretching: [PersonStanding, '#ff86b4'],
}

export default function Coach() {
  const imp = useImpostazioni()
  const dati = useLiveQuery(() => caricaDati(), [])
  const [chat, setChat] = useState<Messaggio[]>(leggiChat)
  const [testo, setTesto] = useState('')
  const [attesa, setAttesa] = useState(false)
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

  const risposta = (t: string, grafici: string[] = []) => {
    setChat((c) => [...c, { da: 'coach', testo: t, ...(grafici.length ? { grafici } : {}) }])
    if (leggi && t) parla(t)
  }

  const chiedi = async (domanda: string, id?: IdDomanda) => {
    if (!domanda.trim() || attesa) return
    const d = dati ?? (await caricaDati())
    const storia = chat.slice(-8)
    setChat((c) => [...c, { da: 'io', testo: domanda }])
    setTesto('')
    // prima le regole dell'app (sempre disponibili, anche senza chiave)
    const conGrafico = id ? CON_GRAFICO[id] : undefined
    if (conGrafico) return risposta(conGrafico.testo || rispondi(d, id!), conGrafico.grafici)
    const pronta = rispondi(d, id ?? domanda)
    // i grafici che la domanda chiede, riconosciuti dall'app
    const chiesti = graficiDaDomanda(d, domanda)
    if (pronta && (id || !imp.chiaveGemini)) return risposta(pronta)
    if (!imp.chiaveGemini)
      return chiesti.length
        ? risposta('Ecco:', chiesti)
        : risposta('Per le domande libere mi serve una chiave gratuita di Google Gemini: la metti in Impostazioni (ci vogliono 2 minuti). Intanto prova le domande pronte qui sotto.')
    setAttesa(true)
    annulla.current = new AbortController()
    try {
      const t = await chiediGemini({
        chiave: imp.chiaveGemini,
        modello: imp.modelloGemini,
        domanda,
        storia,
        profilo: profiloTesto(d, imp.nome, imp.eta),
        istruzioni: `${ISTRUZIONI}${ROSA ? '\nLa persona è una donna: parlale al femminile.' : ''}\nQuando ti chiede dati, andamenti o grafici, puoi aggiungere alla risposta uno o più di questi segnaposto (su una riga da soli): l'app li sostituisce con il grafico fatto dai dati veri. Usa solo questi:\n${elencoGrafici(d)}`,
        segnale: annulla.current.signal,
      })
      const r = estraiGrafici(t)
      // se ha chiesto un grafico e Gemini non l'ha messo, lo aggiunge l'app
      risposta(r.testo, r.grafici.length ? r.grafici : /grafic|andament|fammi vedere|mostrami/i.test(domanda) ? chiesti : [])
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      risposta(pronta || (e instanceof ErroreGemini ? e.message : 'Non riesco a contattare Gemini adesso. Riprova tra poco.'))
    } finally {
      setAttesa(false)
    }
  }

  return (
    <>
      <Testata
        scena="coach"
        titolo="Coach"
        sottotitolo="Chiedimi dati, riepiloghi e grafici: allenamenti, corse, peso, sonno, cibo e integratori."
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

        <Card className="flex min-h-[50dvh] flex-col p-0!">
          <div className="flex-1 overflow-y-auto p-4" aria-live="polite">
            {chat.length === 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                <p className="col-span-2 mb-1 font-titolo text-xl font-bold">Cosa vuoi sapere?</p>
                {(Object.keys(DOMANDE) as IdDomanda[]).map((id) => {
                  const [Icona, colore] = TINTE[id]
                  return (
                    <button key={id} type="button" disabled={attesa} onClick={() => void chiedi(DOMANDE[id], id)} className="grid min-h-26 content-between last:col-span-2 last:min-h-0 gap-3 rounded-2xl border border-white/10 p-3.5 text-left text-[15px] leading-snug font-semibold transition-transform active:scale-[.97]" style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${colore} 34%, var(--s1)), color-mix(in srgb, ${colore} 9%, var(--s1)))` }}>
                      <Icona className="size-6" style={{ color: colore }} aria-hidden="true" />
                      {DOMANDE[id]}
                    </button>
                  )
                })}
              </div>
            )}
            <ul className="grid gap-3">
              {chat.map((m, i) => (
                <li key={i} className={clsx('max-w-[88%] rounded-2xl px-4 py-2.5 text-[15px] whitespace-pre-line', m.da === 'io' ? 'justify-self-end bg-acc text-acc-ink' : 'justify-self-start bg-s2', m.grafici?.length && 'w-full max-w-full')}>
                  <span className="sr-only">{m.da === 'io' ? 'Tu: ' : 'Coach: '}</span>
                  {m.testo}
                  {dati &&
                    m.grafici?.map((g) => (
                      <GraficoChat key={g} d={dati} id={g} />
                    ))}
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
            <div className={clsx('senza-barra mb-2 flex gap-1.5 overflow-x-auto pb-1', chat.length === 0 && 'hidden')}>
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
              <input id="domanda" value={testo} onChange={(e) => setTesto(e.target.value)} placeholder="es. Fammi vedere il grafico della panca" className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-s1 px-3" />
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
