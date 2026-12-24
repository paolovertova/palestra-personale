import { useState } from 'react'
import { leggiNumeroPassi, salvaObiettivoPassi, salvaPassi } from '../../lib/diario/passi'
import { Bottone } from '../ui/Bottone'
import { Finestra } from '../ui/Finestra'

const campo = 'min-h-11 w-full min-w-0 rounded-xl border border-line bg-s2 px-3'

/** Scrivi i passi di oggi (li leggi sul telefono o sull'orologio) e, se vuoi, cambi l'obiettivo. */
export function FinestraPassi({ data, passi, obiettivo, onChiudi }: { data: string; passi: number; obiettivo: number; onChiudi: () => void }) {
  const [fatti, setFatti] = useState(passi ? String(passi) : '')
  const [meta, setMeta] = useState(String(obiettivo))
  const n = fatti.trim() ? leggiNumeroPassi(fatti) : 0
  const m = leggiNumeroPassi(meta)
  return (
    <Finestra titolo="Passi di oggi" onChiudi={onChiudi}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (n === null || !m) return
          void salvaPassi(data, n)
          if (m !== obiettivo) void salvaObiettivoPassi(m)
          onChiudi()
        }}
      >
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Quanti passi hai fatto</span>
          <input inputMode="numeric" value={fatti} onChange={(e) => setFatti(e.target.value)} placeholder="es. 6500" className={campo} />
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Obiettivo al giorno</span>
          <input inputMode="numeric" value={meta} onChange={(e) => setMeta(e.target.value)} className={campo} />
        </label>
        <p className="text-[13px] text-mut">Il numero lo trovi sul telefono o sull’orologio: l’app non può leggerlo da sola.</p>
        <Bottone type="submit" variante="primario" disabled={n === null || !m}>
          Salva
        </Bottone>
      </form>
    </Finestra>
  )
}
