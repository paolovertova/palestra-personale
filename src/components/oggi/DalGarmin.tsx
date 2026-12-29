import { useLiveQuery } from 'dexie-react-hooks'
import { Footprints, HeartPulse, Moon, Star, Watch } from 'lucide-react'
import { useState } from 'react'
import { leggiAppunti, leggiCampo, leggiSalute, salvaAMano, salvaSalute, scriviOre } from '../../lib/diario/salute'
import { Bottone } from '../ui/Bottone'
import { festeggia } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'

/** Passi e sonno del Garmin: il Comando Rapido li copia da Salute, il tasto li prende dagli appunti. */
export function DalGarmin({ data }: { data: string }) {
  const s = useLiveQuery(() => leggiSalute(data), [data])
  const [aiuto, setAiuto] = useState<'vuoto' | 'permesso' | null>(null)
  const [mano, setMano] = useState(false)
  const [scritto, setScritto] = useState('')

  const prendi = async (testo: string) => {
    const letto = leggiAppunti(testo, data)
    if (!letto) return setAiuto('vuoto')
    const sonnoNuovo = await salvaSalute(letto)
    setAiuto(null)
    setScritto('')
    festeggia(!sonnoNuovo ? 'Passi presi. Il sonno è ancora quello di ieri: apri Garmin Connect' : letto.data === data ? 'Presi dal Garmin! ⌚' : 'Erano di un altro giorno: li ho messi lì')
  }
  const tocca = async () => {
    let testo: string
    try {
      testo = await navigator.clipboard.readText()
    } catch {
      return setAiuto('permesso')
    }
    await prendi(testo)
  }

  const voci = [
    { icona: Footprints, colore: '#5cc8ff', nome: 'Passi', valore: s?.passi?.toLocaleString('it-IT', { useGrouping: 'always' }) },
    { icona: Moon, colore: '#b9a5ff', nome: 'Sonno', valore: s?.sonnoOre && scriviOre(s.sonnoOre) },
    { icona: Star, colore: '#ffcf5a', nome: 'Punteggio sonno', valore: s?.punteggio },
    { icona: HeartPulse, colore: '#ff7d92', nome: 'HRV', valore: s?.hrv && `${s.hrv} ms` },
  ].filter((v) => v.valore !== undefined)

  return (
    <div className="mt-5 rounded-2xl bg-s2 p-3">
      {voci.length > 0 && (
        <dl className="mb-3 grid grid-cols-2 gap-x-3 gap-y-3 px-1 pt-1 sm:grid-cols-4">
          {voci.map(({ icona: Icona, colore, nome, valore }) => (
            <div key={nome} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 max-[359px]:gap-x-1.5">
              <Icona className="row-span-2 size-6" style={{ color: colore }} aria-hidden="true" />
              <dt className="order-2 col-start-2 text-[12px] leading-tight text-mut">{nome}</dt>
              <dd className="order-1 col-start-2 font-titolo text-[18px] leading-tight font-bold whitespace-nowrap max-[359px]:text-[15px] tabular-nums">{valore}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-wrap gap-2 [&>button]:flex-1">
        <Bottone className="whitespace-nowrap" onClick={() => void tocca()}>
          <Watch aria-hidden="true" /> Prendi dal Garmin
        </Bottone>
        <Bottone variante="trasparente" className="whitespace-nowrap" onClick={() => setMano(true)}>
          Punteggio e HRV
        </Bottone>
      </div>
      {mano && (
        <Finestra titolo="Punteggio sonno e HRV" onChiudi={() => setMano(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              void salvaAMano(data, { punteggio: leggiCampo(String(f.get('punteggio')), 100), hrv: leggiCampo(String(f.get('hrv')), 300) }).then(() => setMano(false))
            }}
          >
            <p className="mb-4 text-[15px] text-mut">Garmin non li manda all’app Salute: li copi tu dalla Home di Garmin Connect.</p>
            <div className="grid grid-cols-2 gap-3">
              {([['punteggio', 'Punteggio sonno', 100, s?.punteggio], ['hrv', 'HRV, in ms', 300, s?.hrv]] as const).map(([id, nome, max, valore]) => (
                <label key={id} className="grid min-w-0 gap-1.5">
                  <span className="text-sm font-semibold">{nome}</span>
                  <input name={id} type="number" inputMode="numeric" min={1} max={max} defaultValue={valore} className="min-h-14 min-w-0 rounded-xl border border-line bg-s1 px-3 text-center font-titolo text-2xl font-bold" />
                </label>
              ))}
            </div>
            <Bottone type="submit" variante="primario" className="mt-4 w-full">
              Salva
            </Bottone>
          </form>
        </Finestra>
      )}
      {aiuto && (
        <Finestra titolo="Prendi dal Garmin" onChiudi={() => setAiuto(null)}>
          <p className="text-[15px]">
            {aiuto === 'vuoto' ? 'Qui non trovo passi e sonno. Fai partire prima il Comando Rapido, poi torna e premi di nuovo il tasto.' : 'Il telefono non mi ha lasciato leggere quello che hai copiato. Premi di nuovo il tasto e scegli «Incolla», oppure incollalo qui sotto.'}
          </p>
          <label className="mt-4 grid gap-1.5">
            <span className="text-sm text-mut">Oppure incolla qui</span>
            <textarea value={scritto} onChange={(e) => setScritto(e.target.value)} rows={3} className="min-h-11 rounded-xl border border-line bg-s1 p-3" />
          </label>
          <Bottone variante="primario" className="mt-3 w-full" disabled={!scritto.trim()} onClick={() => void prendi(scritto)}>
            Metti nell’app
          </Bottone>
        </Finestra>
      )}
    </div>
  )
}
