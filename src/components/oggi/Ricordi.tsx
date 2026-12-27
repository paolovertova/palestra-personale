import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { db } from '../../db/db'
import { dataBreve, dataLunga, numero } from '../../lib/allenamento/piano'
import { tutteLeCamminate } from '../../lib/diario/camminate'
import { fotoDi, ricordi, type Ricordo } from '../../lib/diario/ricordi'
import { comprimiFoto } from '../../lib/strumenti/foto'
import { Bottone, classiBottone } from '../ui/Bottone'
import { scoppio } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'

const tutti = async () => {
  const [foto, corse, camminate] = await Promise.all([db.foto.where('tipo').equals('uscita').toArray(), db.corse.toArray(), tutteLeCamminate()])
  return ricordi(foto, corse, camminate)
}
const titoloDi = (r: Ricordo) => `${r.che === 'corsa' ? 'Corsa' : 'Camminata'}${r.km ? `, ${numero(r.km)} km` : ''}`

/** Le foto di un'uscita in piccolo e il tasto per aggiungerne: dal telefono si scatta o si sceglie dalla libreria. */
export function FotoUscita({ rif, data, className }: { rif: string; data: string; className?: string }) {
  const foto = useLiveQuery(() => fotoDi(rif), [rif])
  const [aperta, setAperta] = useState('')
  const [errore, setErrore] = useState('')
  if (!foto) return null
  const aggiungi = async (campo: HTMLInputElement) => {
    const file = [...(campo.files ?? [])]
    const tasto = campo.parentElement ?? undefined
    campo.value = '' // così puoi riscegliere la stessa foto
    setErrore('')
    try {
      for (const [i, f] of file.entries()) await db.foto.put({ id: `uscita-${Date.now()}-${i}`, tipo: 'uscita', rif, data, immagine: await comprimiFoto(f, 1200) })
      if (file.length) scoppio('📸', tasto)
    } catch (e) {
      setErrore(e instanceof Error && e.message.startsWith('Questa immagine') ? e.message : 'Non sono riuscito a salvare la foto: forse lo spazio del telefono è finito.')
    }
  }
  return (
    <div className={clsx('flex flex-wrap items-center gap-2', className)}>
      {foto.map((f) => (
        <button key={f.id} type="button" aria-label="Apri la foto" onClick={() => setAperta(f.id)} className="size-12 overflow-hidden rounded-xl border-2 border-white shadow-card">
          <img src={f.immagine} alt="" className="size-full object-cover" />
        </button>
      ))}
      <label className={clsx(classiBottone('normale'), 'relative cursor-pointer focus-within:outline-2 focus-within:outline-acc')}>
        <Camera aria-hidden="true" /> {foto.length ? 'Altra foto' : 'Aggiungi una foto'}
        <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void aggiungi(e.target)} />
      </label>
      {errore && (
        <p role="alert" className="w-full text-[14px] font-semibold text-rosso">
          {errore}
        </p>
      )}
      {aperta && <Guarda id={aperta} onChiudi={() => setAperta('')} />}
    </div>
  )
}

/** Le foto di tutte le uscite come stampe su un album, un po' storte. Senza foto non compare. */
export function AlbumUscite() {
  const r = useLiveQuery(tutti, [])
  const [aperta, setAperta] = useState('')
  const [quante, setQuante] = useState(12)
  if (!r?.length) return null
  return (
    <section aria-labelledby="titolo-album" className="mt-8">
      <h2 id="titolo-album" className="mb-4 text-2xl font-bold">
        Il tuo album
      </h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-5 px-1 sm:grid-cols-3 lg:grid-cols-4">
        {r.slice(0, quante).map((x, i) => (
          <li key={x.foto.id}>
            <button type="button" onClick={() => setAperta(x.foto.id)} style={{ rotate: `${[-2, 1.5, 1, -1.5, 2, -1][i % 6]}deg` }} className="block w-full rounded-md bg-[#fbf7ef] p-2 pb-3 text-left text-[#2b2622] shadow-card transition-transform active:scale-95">
              <img src={x.foto.immagine} alt="" loading="lazy" className="aspect-square w-full rounded-sm object-cover" />
              <span className="mt-2 block truncate text-[15px] leading-tight font-bold">{x.foto.nota || titoloDi(x)}</span>
              <span className="block truncate text-[13px] text-[#6b6259]">
                {dataBreve(x.foto.data)}
                {x.foto.nota && x.km ? ` · ${numero(x.km)} km` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {r.length > quante && (
        <Bottone className="mt-5" onClick={() => setQuante(quante + 12)}>
          Vedi altre foto
        </Bottone>
      )}
      {aperta && <Guarda id={aperta} onChiudi={() => setAperta('')} />}
    </section>
  )
}

/** Una foto in grande, con una riga per scrivere dov'eri. */
export function Guarda({ id, onChiudi }: { id: string; onChiudi: () => void }) {
  const r = useLiveQuery(async () => (await tutti()).find((x) => x.foto.id === id), [id])
  if (!r) return null
  return (
    <Finestra titolo={titoloDi(r)} onChiudi={onChiudi}>
      <div className="grid gap-3">
        <img src={r.foto.immagine} alt={r.foto.nota || titoloDi(r)} className="mx-auto max-h-[55dvh] rounded-2xl object-contain" />
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] text-mut first-letter:uppercase">{dataLunga(r.foto.data)}</p>
          <Bottone
            piccolo
            onClick={() => {
              if (!confirm('Eliminare questa foto dall’app?')) return
              void db.foto.delete(id)
              onChiudi()
            }}
          >
            <Trash2 aria-hidden="true" /> Elimina
          </Bottone>
        </div>
        <label className="grid gap-1">
          <span className="text-sm text-mut">Dov’eri?</span>
          <input defaultValue={r.foto.nota} maxLength={60} onChange={(e) => void db.foto.update(id, { nota: e.target.value.trim() })} placeholder="es. lungo il fiume" className="min-h-11 w-full rounded-xl border border-line bg-s1 px-3" />
        </label>
      </div>
    </Finestra>
  )
}
