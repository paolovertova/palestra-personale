import { ClipboardList, ClipboardPaste, Cloud, Dumbbell, HardDrive, type LucideIcon, MessageCircle, RotateCcw, Scale, User } from 'lucide-react'
import { Link } from 'react-router'
import { useState, type ReactNode } from 'react'
import { PannelloBackup } from '../components/cloud/PannelloBackup'
import { PannelloCloud } from '../components/cloud/PannelloCloud'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Testata } from '../components/scene/Testata'
import { Interruttore } from '../components/ui/Interruttore'
import { Segmentato } from '../components/ui/Segmentato'
import { modelloValido, provaChiave } from '../lib/assistente/gemini'
import { parla, voceDisponibile } from '../lib/assistente/voce'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { giorno, numero } from '../lib/allenamento/piano'
import { preparaAudio, provaConto } from '../lib/strumenti/suoni'
import { ROSA } from '../app/versione'
import { CREDITI_DISEGNI, LICENZA_DISEGNI } from '../lib/esercizi/disegni'
import { limita, useImpostazioni } from '../store/impostazioni'

export default function Impostazioni() {
  const s = useImpostazioni()
  // il peso è l'ultimo segnato in «Peso e misure»; cambiarlo qui lo segna con la data di oggi
  const peso = useLiveQuery(async () => (await db.misure.toArray()).filter((m) => m.peso).sort((a, b) => b.id.localeCompare(a.id))[0]?.peso ?? 0, []) ?? 0
  const salvaPeso = async (v: number) => {
    if (!v || v < 30 || v > 250) return
    const oggi = giorno()
    const prima = await db.misure.get(oggi)
    await db.misure.put({ ...prima, id: oggi, peso: Math.round(v * 10) / 10 })
  }

  return (
    <>
      <Testata scena="palestra" titolo="Impostazioni" sottotitolo="Senza cloud tutto resta su questo dispositivo." />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <Sezione icona={User} colore="#1f78c4" titolo="Profilo">
            <Testo id="nome" etichetta="Il tuo nome" valore={s.nome} onCambia={(v) => s.imposta('nome', v)} />
            <CampoNumero id="altezza" etichetta="Altezza" unita="cm" valore={s.altezza} onCambia={(v) => s.imposta('altezza', v ? limita(Math.round(v), 120, 230) : 0)} />
            <CampoNumero id="peso" etichetta="Peso" unita="kg" valore={peso} aiuto="Lo segno anche in Peso e misure, con la data di oggi." onCambia={(v) => void salvaPeso(v)} />
          </Sezione>

          <Sezione icona={ClipboardList} colore="#d9622a" titolo="Il mio piano">
            <div className="py-2.5">
              <p className="mb-3 text-[15px] text-mut">Per cambiare il piano incolla quello nuovo (anche quello preparato in chat): lo leggo e lo metto io nei giorni giusti.</p>
              <Link to="/piano/importa" className={classiBottone('primario')}>
                <ClipboardPaste aria-hidden="true" /> Incolla il piano
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <span>
                <span className="block font-medium">Peso e misure</span>
                <span className="block text-[13px] text-mut">I grafici sono in Progressi</span>
              </span>
              <Link to="/corpo" className={classiBottone('normale', true)}>
                <Scale aria-hidden="true" /> Apri
              </Link>
            </div>
          </Sezione>

          <Sezione icona={Dumbbell} colore="#7a5ae0" titolo="Allenamento">
            <Interruttore etichetta="Serie di riscaldamento" descrizione="Propone 2 serie leggere prima dei pesi sopra i 20 kg" attivo={s.riscaldamento} onCambia={(v) => s.imposta('riscaldamento', v)} />
            <Interruttore etichetta="Timer di recupero automatico" descrizione="Parte da solo quando spunti una serie" attivo={s.timerAutomatico} onCambia={(v) => s.imposta('timerAutomatico', v)} />
            <Interruttore
              etichetta="Suoni"
              descrizione="3, 2, 1, via a fine recupero (e vibrazione su Android)"
              attivo={s.suoni}
              onCambia={(v) => {
                s.imposta('suoni', v)
                if (v) {
                  preparaAudio()
                  provaConto()
                }
              }}
            />
            {s.suoni && (
              <Bottone
                piccolo
                className="mb-2"
                onClick={() => {
                  preparaAudio()
                  provaConto()
                }}
              >
                Prova il 3, 2, 1
              </Bottone>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <span>
                <span className="block font-medium">Bilanciere</span>
                <span className="block text-[13px] text-mut">Per il calcolo dei dischi</span>
              </span>
              <Segmentato
                etichetta="Peso del bilanciere"
                valore={String(s.bilanciere) as '20' | '15' | '10'}
                onCambia={(v) => s.imposta('bilanciere', Number(v))}
                opzioni={[
                  { valore: '20', etichetta: '20 kg' },
                  { valore: '15', etichetta: '15 kg' },
                  { valore: '10', etichetta: '10 kg' },
                ]}
              />
            </div>
          </Sezione>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <Sezione icona={MessageCircle} colore="#178a62" titolo="Coach" id="coach">
            {voceDisponibile() && (
              <Interruttore
                etichetta="Coach a voce"
                descrizione="Legge le risposte, i consigli e guida lo stretching (funziona anche senza Internet)"
                attivo={s.voce}
                onCambia={(v) => {
                  s.imposta('voce', v)
                  if (v) parla('Ciao, sono il tuo coach. Da adesso ti parlo a voce alta.')
                }}
              />
            )}
            <ChiaveGemini />
          </Sezione>

          <Sezione icona={Cloud} colore="#2f6fd0" titolo="Cloud e sincronizzazione">
            <PannelloCloud />
          </Sezione>

          <Sezione icona={HardDrive} colore="#a8436f" titolo="Dati">
            <PannelloBackup />
            <div className="py-2.5">
              <Bottone piccolo onClick={() => confirm('Rimettere le impostazioni iniziali? I tuoi allenamenti restano.') && s.ripristina()}>
                <RotateCcw aria-hidden="true" /> Ripristina le impostazioni
              </Bottone>
            </div>
            <p className="pt-2.5 text-[13px] text-mut">Versione {import.meta.env.VITE_VERSIONE ?? 'di sviluppo'}</p>
            <p className="text-[13px] text-mut">
              <a href={LICENZA_DISEGNI} target="_blank" rel="noreferrer" className="underline">{CREDITI_DISEGNI}</a>
              {!ROSA && <span className="mt-2 block">Montagna: rilievo e foto © swisstopo. Montagne attorno: contiene dati Copernicus Sentinel 2022 modificati; prodotto con Copernicus WorldDEM-30 © DLR e.V. 2010-2014 e © Airbus Defence and Space GmbH 2014-2018, forniti nell’ambito di Copernicus dall’Unione Europea e dall’ESA, tutti i diritti riservati.</span>}
            </p>
          </Sezione>
        </div>
      </div>
    </>
  )
}

function ChiaveGemini() {
  const s = useImpostazioni()
  const [chiave, setChiave] = useState(s.chiaveGemini)
  const [esito, setEsito] = useState<string | null>(null)
  const [provo, setProvo] = useState(false)
  const salva = async () => {
    const k = chiave.trim()
    if (!k) {
      s.imposta('chiaveGemini', '')
      return setEsito('Chiave tolta: il coach risponde solo alle domande pronte.')
    }
    setProvo(true)
    setEsito(null)
    const r = await provaChiave(k, modelloValido(s.modelloGemini))
    setProvo(false)
    if (r.valida) s.imposta('chiaveGemini', k)
    setEsito(r.messaggio)
  }
  return (
    <div className="py-2.5">
      <label htmlFor="gemini" className="mb-1 block font-medium">
        Chiave di Google Gemini (facoltativa, gratis)
      </label>
      <p className="mb-2 text-[13px] text-mut">
        Serve per le domande scritte liberamente al Coach. Creala su{' '}
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="font-semibold text-acct">
          aistudio.google.com/apikey
        </a>{' '}
        («Create API key») e incollala qui. Resta solo su questo dispositivo. Le domande e un riassunto dei tuoi allenamenti vengono inviati a Google; con il piano gratuito Google può usarli per migliorare i suoi servizi.
      </p>
      <div className="flex gap-2">
        <input
          id="gemini"
          type="password"
          name="chiave-gemini"
          value={chiave}
          onChange={(e) => setChiave(e.target.value)}
          placeholder="Incolla qui la chiave"
          autoComplete="new-password"
          spellCheck={false}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-s2 px-3"
        />
        <Bottone variante="primario" disabled={provo || chiave.trim() === s.chiaveGemini} onClick={() => void salva()}>
          {provo ? 'Provo…' : 'Salva'}
        </Bottone>
      </div>
      {esito && (
        <p className="mt-1.5 text-[13px] text-mut" aria-live="polite">
          {esito}
        </p>
      )}
    </div>
  )
}

function Sezione({ titolo, icona: Icona, colore, children, id }: { titolo: string; icona: LucideIcon; colore: string; children: ReactNode; id?: string }) {
  return (
    <Card id={id} className="scroll-mt-20">
      <h2 className="mb-2 flex items-center gap-3 text-lg font-bold">
        <span className="grid size-10 place-items-center rounded-2xl text-white" style={{ background: colore }} aria-hidden="true">
          <Icona className="size-5" />
        </span>
        {titolo}
      </h2>
      <div className="divide-y divide-line">{children}</div>
    </Card>
  )
}

function Testo({ id, etichetta, valore, onCambia }: { id: string; etichetta: string; valore: string; onCambia: (v: string) => void }) {
  return (
    <div className="py-2.5">
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {etichetta}
      </label>
      <input id={id} value={valore} onChange={(e) => onCambia(e.target.value)} className="min-h-11 w-full rounded-xl border border-line bg-s2 px-3" />
    </div>
  )
}

/** Un numero con la virgola (altezza, peso): si salva quando esci dal campo. */
function CampoNumero({ id, etichetta, unita, valore, onCambia, aiuto }: { id: string; etichetta: string; unita: string; valore: number; onCambia: (v: number) => void; aiuto?: string }) {
  const [testo, setTesto] = useState<string | null>(null)
  return (
    <div className="py-2.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-medium">
          {etichetta}
        </label>
        <span className="flex items-center gap-2">
          <input
            id={id}
            inputMode="decimal"
            value={testo ?? (valore ? numero(valore) : '')}
            placeholder="—"
            onChange={(e) => setTesto(e.target.value.replace(/[^\d,.]/g, ''))}
            onBlur={() => {
              if (testo !== null) onCambia(Number(testo.replace(',', '.')) || 0)
              setTesto(null)
            }}
            className="min-h-11 w-24 rounded-xl border border-line bg-s2 px-3 text-right tabular-nums"
          />
          <span className="w-6 text-sm text-mut">{unita}</span>
        </span>
      </div>
      {aiuto && <p className="mt-1.5 text-[13px] text-mut">{aiuto}</p>}
    </div>
  )
}
