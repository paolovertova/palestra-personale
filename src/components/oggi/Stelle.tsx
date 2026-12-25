import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { appuntamentiStella, attivitaDelGiorno, cambiaStella, conAttivita, EMOJI_STELLA, leggiAttivita, salvaAttivita, senzaAttivita, tutteLeStelle, type AttivitaStella } from '../../lib/diario/stelle'
import { IconaStella, StellaOro } from '../scene/Stella'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { scoppioStella } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'

/** Le tessere delle attività stella di un giorno: un tocco e si accendono d'oro. Mai obbligatorie. */
export function TessereStella({ data }: { data: string }) {
  const lista = useLiveQuery(leggiAttivita, [])
  const tutte = useLiveQuery(tutteLeStelle, [])
  const [apri, setApri] = useState(false)
  const [appena, setAppena] = useState('')
  if (!lista || !tutte) return null
  const fatte = tutte[data] ?? []
  return (
    <>
      <div className="grid grid-cols-4 gap-2">
        {[...attivitaDelGiorno(lista, fatte), ...appuntamentiStella(fatte)].map((a) => {
          const si = fatte.includes(a.id)
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={si}
              onClick={(e) => {
                if (!si) scoppioStella(e.currentTarget)
                setAppena(si ? '' : a.id)
                void cambiaStella(data, a.id)
              }}
              className={clsx('relative grid min-h-24 content-center justify-items-center gap-1.5 rounded-2xl px-1 py-2.5 transition-[scale] duration-150 active:scale-94', si ? 'stella-accesa' : 'bg-s2')}
            >
              <IconaStella id={a.id} emoji={a.emoji} className="size-11" />
              <span className={clsx('w-full text-center text-[13px] leading-tight font-semibold line-clamp-3 [overflow-wrap:anywhere]', si && 'text-[var(--stella-testo)]')}>{a.nome}</span>
              {si && <StellaOro className={clsx('absolute -top-1.5 -right-1 size-6 drop-shadow', appena === a.id && 'stella-arriva')} />}
            </button>
          )
        })}
        <button type="button" onClick={() => setApri(true)} className="grid min-h-24 content-center justify-items-center gap-1.5 rounded-2xl border border-dashed border-line px-1 text-[13px] font-semibold text-mut active:scale-94">
          <Plus className="size-6" aria-hidden="true" /> Altra
        </button>
      </div>
      {apri && <LeTueAttivita lista={lista} onChiudi={() => setApri(false)} />}
    </>
  )
}

function LeTueAttivita({ lista, onChiudi }: { lista: AttivitaStella[]; onChiudi: () => void }) {
  const [nome, setNome] = useState('')
  const [emoji, setEmoji] = useState(EMOJI_STELLA[0])
  return (
    <Finestra titolo="Le tue attività stella" onChiudi={onChiudi}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!nome.trim()) return
          void salvaAttivita(conAttivita(lista, nome, emoji, `s${Date.now().toString(36)}`))
          onChiudi()
        }}
      >
        <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={18} aria-label="Nome dell’attività" placeholder="Cosa ti piace fare?" className="min-h-11 w-full min-w-0 rounded-xl border border-line bg-s2 px-3" />
        <div role="group" aria-label="Disegno" className="grid grid-cols-5 gap-2">
          {EMOJI_STELLA.map((x) => (
            <button key={x} type="button" aria-pressed={emoji === x} aria-label={`Disegno ${x}`} onClick={() => setEmoji(x)} className={clsx('grid h-12 place-items-center rounded-xl text-2xl', emoji === x ? 'stella-accesa' : 'bg-s2')}>
              {x}
            </button>
          ))}
        </div>
        <Bottone type="submit" variante="primario" disabled={!nome.trim()}>
          <Plus aria-hidden="true" /> Aggiungi
        </Bottone>
      </form>
      <ul className="mt-5 grid gap-1">
        {lista.filter((a) => !a.tolta).map((a) => (
          <li key={a.id} className="flex items-center gap-3">
            <IconaStella id={a.id} emoji={a.emoji} className="size-8 shrink-0" />
            <span className="min-w-0 flex-1 font-semibold">{a.nome}</span>
            <button type="button" aria-label={`Togli ${a.nome}`} onClick={() => void salvaAttivita(senzaAttivita(lista, a.id))} className="grid size-11 place-items-center rounded-xl text-mut hover:bg-s2 hover:text-ink">
              <Trash2 className="size-5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-mut">Se ne togli una, le stelle già prese restano nel calendario.</p>
    </Finestra>
  )
}

/** La card in Oggi. */
export function Stelle({ data }: { data: string }) {
  return (
    <Card>
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <StellaOro className="size-6" /> Stelle bonus
      </h2>
      <p className="mt-0.5 mb-3 text-[14px] text-mut">Solo se ti va.</p>
      <TessereStella data={data} />
    </Card>
  )
}
