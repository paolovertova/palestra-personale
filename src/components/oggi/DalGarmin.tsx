import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Footprints, HeartPulse, Moon, Star, Watch } from 'lucide-react'
import { useState } from 'react'
import { leggiAppunti, leggiCampo, leggiOre, leggiSalute, PASSI_AL_GIORNO, salvaAMano, salvaSalute, scriviOre, scriviPassi } from '../../lib/diario/salute'
import { Bottone } from '../ui/Bottone'
import { festeggia } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'

/** I passi di oggi verso l'obiettivo. */
function Passi({ n, malato }: { n?: number; malato: boolean }) {
  const passi = n ?? 0
  const fatto = passi >= PASSI_AL_GIORNO
  return (
    <div className="mb-4 px-1 pt-1">
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <Footprints className="size-6 self-center text-[#5cc8ff]" aria-hidden="true" />
        <b className="font-titolo text-[22px] leading-tight font-extrabold tabular-nums">{scriviPassi(passi)}</b>
        <span className="text-[14px] text-mut">di {scriviPassi(PASSI_AL_GIORNO)} passi</span>
        {fatto && <Check className="ml-auto size-6 self-center text-[var(--g-costanza)]" strokeWidth={3.5} aria-label="Obiettivo fatto" />}
      </p>
      <div role="progressbar" aria-label="Passi di oggi" aria-valuenow={Math.min(passi, PASSI_AL_GIORNO)} aria-valuemin={0} aria-valuemax={PASSI_AL_GIORNO} className="mt-2 h-3 overflow-hidden rounded-full bg-s3">
        <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.min(100, (passi / PASSI_AL_GIORNO) * 100)}%`, background: fatto ? 'var(--g-costanza)' : 'linear-gradient(90deg,#2f9bff,#5cc8ff)' }} />
      </div>
      <p className="mt-1.5 text-[13px] text-mut">{malato ? 'Oggi pensa a guarire: i passi non contano.' : n === undefined ? 'Prendili dal Garmin per vederli qui.' : fatto ? 'Obiettivo di oggi fatto!' : `Te ne mancano ${scriviPassi(PASSI_AL_GIORNO - passi)}.`}</p>
    </div>
  )
}

/** Passi e sonno del Garmin: il Comando Rapido li copia da Salute, il tasto li prende dagli appunti. */
export function DalGarmin({ data, malato }: { data: string; malato: boolean }) {
  const s = useLiveQuery(() => leggiSalute(data), [data])
  const [aiuto, setAiuto] = useState<'vuoto' | 'permesso' | null>(null)
  const [mano, setMano] = useState(false)
  const [scritto, setScritto] = useState('')

  const prendi = async (testo: string) => {
    const letto = leggiAppunti(testo, data)
    if (!letto) return setAiuto('vuoto')
    const arrivato = letto.data === data && !malato && (letto.passi ?? 0) >= PASSI_AL_GIORNO && (s?.passi ?? 0) < PASSI_AL_GIORNO
    const sonnoNuovo = await salvaSalute(letto)
    setAiuto(null)
    setScritto('')
    festeggia(arrivato ? `${scriviPassi(PASSI_AL_GIORNO)} passi: obiettivo fatto! 👟` : !sonnoNuovo ? 'Passi presi. Il sonno è ancora quello di ieri: apri Garmin Connect' : letto.data === data ? 'Presi dal Garmin! ⌚' : 'Erano di un altro giorno: li ho messi lì')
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

  const minuti = s?.sonnoOre && Math.round(s.sonnoOre * 60)
  const voci = [
    { icona: Moon, colore: '#b9a5ff', nome: s?.sonnoMio ? 'Sonno, scritto da te' : 'Sonno', valore: s?.sonnoOre && scriviOre(s.sonnoOre) },
    { icona: Star, colore: '#ffcf5a', nome: 'Punteggio sonno', valore: s?.punteggio },
    { icona: HeartPulse, colore: '#ff7d92', nome: 'HRV', valore: s?.hrv && `${s.hrv} ms` },
  ].filter((v) => v.valore !== undefined)

  return (
    <div className="mt-5 rounded-2xl bg-s2 p-3">
      <Passi n={s?.passi} malato={malato} />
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
          Scrivi a mano
        </Bottone>
      </div>
      {mano && (
        <Finestra titolo="Sonno e HRV a mano" onChiudi={() => setMano(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              void salvaAMano(data, { sonnoOre: leggiOre(String(f.get('ore')), String(f.get('minuti'))), punteggio: leggiCampo(String(f.get('punteggio')), 100), hrv: leggiCampo(String(f.get('hrv')), 300) }).then(() => setMano(false))
            }}
          >
            <p className="mb-4 text-[15px] text-mut">Se il Garmin sbaglia, scrivi tu quanto hai dormito: resta il tuo. Un campo vuoto si toglie; se togli le ore, tornano quelle del Garmin.</p>
            <div className="grid grid-cols-2 gap-3">
              {([['ore', 'Ore di sonno', 0, 18, minuti && Math.floor(minuti / 60)], ['minuti', 'Minuti', 0, 59, minuti && minuti % 60], ['punteggio', 'Punteggio sonno', 1, 100, s?.punteggio], ['hrv', 'HRV, in ms', 1, 300, s?.hrv]] as const).map(([id, nome, min, max, valore]) => (
                <label key={id} className="grid min-w-0 gap-1.5">
                  <span className="text-sm font-semibold">{nome}</span>
                  <input name={id} type="number" inputMode="numeric" min={min} max={max} defaultValue={valore} className="min-h-14 min-w-0 rounded-xl border border-line bg-s1 px-3 text-center font-titolo text-2xl font-bold" />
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
