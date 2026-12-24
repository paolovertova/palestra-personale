import type { Esercizio } from '../../lib/esercizi/catalogo'
import { duePosizioni } from '../../lib/esercizi/disegni'
import { siMuove } from '../ui/movimento'
import { Figura } from './Figura'

/** L'esercizio che si muove: partenza e arrivo si alternano, come un cartone animato. */
export function InMovimento({ e }: { e: Esercizio }) {
  const figura = (p: 'A' | 'B') => <Figura id={e.id} modello={e.modello} posizione={p} muscoli={e} etichetta={`${e.nome}: ${p === 'A' ? 'partenza' : 'arrivo'}`} className="aspect-[4/3]" />
  if (!duePosizioni(e.id, e.modello)) return <div className="overflow-hidden rounded-2xl">{figura('B')}</div>
  if (!siMuove())
    return (
      <div className="grid grid-cols-2 gap-2">
        {(['A', 'B'] as const).map((p) => (
          <figure key={p} className="overflow-hidden rounded-2xl">
            {figura(p)}
            <figcaption className="py-1 text-center text-[13px] text-mut">{p === 'A' ? '1. Partenza' : '2. Arrivo'}</figcaption>
          </figure>
        ))}
      </div>
    )
  return (
    <div className="figura-sfondo relative overflow-hidden rounded-2xl">
      {(['A', 'B'] as const).map((p) => (
        <figure key={p} className={p === 'A' ? 'posa-a' : 'posa-b absolute inset-0'}>
          {figura(p)}
          <figcaption className="absolute bottom-2.5 left-2.5 rounded-full bg-black/45 px-3 py-1 text-[13px] font-semibold text-white">{p === 'A' ? '1. Partenza' : '2. Arrivo'}</figcaption>
        </figure>
      ))}
    </div>
  )
}
