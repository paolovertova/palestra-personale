import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Check, Scale } from 'lucide-react'
import { useState } from 'react'
import { db } from '../../db/db'
import { daGiorno, numero } from '../../lib/allenamento/piano'
import { controlloDelMese } from '../../lib/diario/fineMese'
import { comprimiFoto } from '../../lib/strumenti/foto'
import { useImpostazioni } from '../../store/impostazioni'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { scoppio } from '../ui/Festa'

const campo = 'min-h-12 w-full min-w-0 rounded-xl border border-line bg-s1 px-3 text-lg font-bold tabular-nums'
const leggi = (t: string) => Number(t.replace(',', '.'))

/** Il punto di partenza, e poi il peso e la foto una volta al mese: compare solo quando serve. */
export function FineMese({ data }: { data: string }) {
  const altezza = useImpostazioni((s) => s.altezza)
  const imposta = useImpostazioni((s) => s.imposta)
  const dati = useLiveQuery(async () => ({ misure: await db.misure.toArray(), foto: (await db.foto.where('tipo').equals('fisico').toArray()).map((f) => ({ data: f.data, tipo: f.tipo })) }), [])
  const [cm, setCm] = useState('')
  const [kg, setKg] = useState('')
  const [errore, setErrore] = useState('')
  if (!dati) return null
  const c = controlloDelMese(data, dati.misure, dati.foto)
  if (!c) return null
  const partenza = c.tipo === 'partenza'
  const chiediAltezza = partenza && !altezza
  const nomeMese = daGiorno(`${c.mese}-01`).toLocaleDateString('it-IT', { month: 'long' })
  const salva = async () => {
    const peso = leggi(kg)
    const alt = leggi(cm) < 3 ? leggi(cm) * 100 : leggi(cm)
    if (chiediAltezza && !(alt >= 120 && alt <= 230)) return setErrore('Controlla l’altezza: in centimetri, per esempio 180.')
    if (!c.peso && !(peso >= 35 && peso <= 250)) return setErrore('Controlla il peso: in chili, per esempio 80,5.')
    setErrore('')
    if (chiediAltezza) imposta('altezza', Math.round(alt))
    if (!c.peso) await db.misure.put({ ...(await db.misure.get(data)), id: data, peso: Math.round(peso * 10) / 10 })
    scoppio('⚖️')
  }
  const scatta = async (f: File | undefined) => {
    if (!f) return
    try {
      await db.foto.put({ id: `fisico-${Date.now()}`, tipo: 'fisico', data, immagine: await comprimiFoto(f, 1000, 0.8) })
      scoppio('📸')
    } catch {
      setErrore('Non riesco a leggere questa foto: riprova o scegline un’altra.')
    }
  }
  const ultimo = [...dati.misure].filter((m) => m.peso).sort((a, b) => b.id.localeCompare(a.id))[0]?.peso
  return (
    <Card>
      <h2 className="text-xl font-bold">{partenza ? 'Il tuo punto di partenza' : `Chiudi ${nomeMese}`}</h2>
      <p className="mt-1 text-[15px] text-mut">{partenza ? 'Peso e foto di oggi: a fine mese li confronti con i nuovi.' : 'Peso la mattina a digiuno, foto con la stessa luce e la stessa posa dell’altra volta.'}</p>
      <div className="mt-4 grid gap-2.5">
        {c.peso && !chiediAltezza ? (
          <p className="flex min-h-12 items-center gap-2 font-semibold">
            <Check className="size-5 text-[var(--g-costanza)]" strokeWidth={4} aria-hidden="true" /> Peso segnato{ultimo ? `: ${numero(ultimo)} kg` : ''}
          </p>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void salva()
            }}
          >
            {chiediAltezza && (
              <label className="grid min-w-0 flex-1 gap-1">
                <span className="text-[13px] text-mut">Altezza (cm)</span>
                <input inputMode="decimal" value={cm} onChange={(e) => setCm(e.target.value)} className={campo} />
              </label>
            )}
            {!c.peso && (
              <label className="grid min-w-0 flex-1 gap-1">
                <span className="text-[13px] text-mut">Peso (kg)</span>
                <input inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} className={campo} />
              </label>
            )}
            <Bottone type="submit" variante="primario" className="min-h-12 max-[359px]:px-3!" disabled={(chiediAltezza && !cm) || (!c.peso && !kg)}>
              <Scale aria-hidden="true" className="max-[359px]:hidden" /> Salva
            </Bottone>
          </form>
        )}
        {c.foto ? (
          <p className="flex min-h-12 items-center gap-2 font-semibold">
            <Check className="size-5 text-[var(--g-costanza)]" strokeWidth={4} aria-hidden="true" /> Foto fatta
          </p>
        ) : (
          <label className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-s2 px-4 font-semibold">
            <Camera className="size-5" aria-hidden="true" /> Scatta o scegli la foto
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => void scatta(e.target.files?.[0])} />
          </label>
        )}
      </div>
      {errore && (
        <p role="alert" className="mt-2 text-[15px] text-rosso">
          {errore}
        </p>
      )}
    </Card>
  )
}
