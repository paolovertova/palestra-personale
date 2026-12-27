import clsx from 'clsx'

export const NOMI_VOTO = ['', 'A pezzi', 'Malissimo', 'Male', 'Fatica', 'Così così', 'Discreto', 'Bene', 'Molto bene', 'Benissimo', 'Al massimo']
/** Dal rosso al verde: il colore pieno solo sul voto scelto. */
export const COLORI_VOTO = ['', '#ef4b4b', '#f0633f', '#f27b35', '#f4932f', '#f5ab2e', '#e6bb35', '#c3c440', '#93c653', '#5cc268', '#34c27e']

/** «Come ti sentivi?» da 1 a 10. Ritoccando il voto scelto si toglie. */
export function Voto({ voto, onVoto, nota }: { voto?: number; onVoto: (v: number | undefined, el: Element) => void; nota?: string }) {
  return (
    <div role="group" aria-label="Come ti sentivi, da 1 a 10">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-[15px] font-semibold">Come ti sentivi?</span>
        <span className="text-[13px] text-mut">{voto ? <b className="text-ink">{NOMI_VOTO[voto]}</b> : '1 a pezzi, 10 al massimo'}</span>
      </p>
      <div className="mt-2 grid grid-cols-5 gap-2">
        {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} su 10, ${NOMI_VOTO[n]}`}
            aria-pressed={voto === n}
            onClick={(e) => onVoto(voto === n ? undefined : n, e.currentTarget)}
            style={{ borderColor: COLORI_VOTO[n], ...(voto === n ? { background: COLORI_VOTO[n] } : {}) }}
            className={clsx('min-h-11 rounded-xl border-2 font-titolo text-lg font-extrabold tabular-nums transition-transform active:scale-90', voto === n ? 'scale-105 text-[#1b1409]' : 'bg-s1 text-ink')}
          >
            {n}
          </button>
        ))}
      </div>
      {nota && <p className="mt-2 text-[13px] text-mut">{nota}</p>}
    </div>
  )
}
