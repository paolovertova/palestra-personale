import clsx from 'clsx'
import { useState } from 'react'
import { db, type EsercizioPersonale } from '../../db/db'
import { ESERCIZI, GRUPPI } from '../../lib/esercizi/catalogo'
import { SCENE } from '../../lib/esercizi/corpo'
import { MODELLI, MUSCOLI } from '../../lib/esercizi/figure'
import { MOVIMENTI, NOMI_TIPO } from '../../lib/mobilita/movimenti'
import { Figura } from '../figure/Figura'
import { Bottone } from '../ui/Bottone'
import { Finestra } from '../ui/Finestra'
import { Segmentato } from '../ui/Segmentato'

const campo = 'min-h-11 w-full rounded-xl border border-line bg-s1 px-3'

/** Il nome leggibile di una figura: «come Lat machine». */
function nomeFigura(modello: string): string {
  const e = ESERCIZI.find((x) => x.modello === modello) ?? MOVIMENTI.find((x) => x.modello === modello)
  return e ? `Come «${e.nome}»` : modello
}

/** Finestra per aggiungere (o modificare) un esercizio di palestra o un movimento di mobilità tuo. */
export function NuovoEsercizio({ categoria, attuale, onChiudi }: { categoria: 'palestra' | 'mobilita'; attuale?: EsercizioPersonale; onChiudi: () => void }) {
  const [p, setP] = useState<EsercizioPersonale>(
    attuale ?? {
      id: `mio-${Date.now().toString(36)}`,
      nome: '',
      categoria,
      gruppo: categoria === 'palestra' ? 'Petto' : 'mobilita',
      principali: [],
      secondari: [],
      passi: [],
      ...(categoria === 'mobilita' ? { durata: 30, perLato: false } : {}),
    },
  )
  const [passi, setPassi] = useState(p.passi.join('\n'))
  const [aTempo, setATempo] = useState(categoria === 'mobilita' && !p.ripetizioni)
  const modello = p.attrezzo?.startsWith('figura:') ? p.attrezzo.slice(7) : ''
  const imposta = (x: Partial<EsercizioPersonale>) => setP((v) => ({ ...v, ...x }))

  const muscolo = (m: string) => {
    if (p.principali.includes(m)) imposta({ principali: p.principali.filter((x) => x !== m), secondari: categoria === 'palestra' ? [...p.secondari, m] : p.secondari })
    else if (p.secondari.includes(m)) imposta({ secondari: p.secondari.filter((x) => x !== m) })
    else imposta({ principali: [...p.principali, m] })
  }

  const salva = async () => {
    const pulito: EsercizioPersonale = {
      ...p,
      nome: p.nome.trim(),
      passi: passi.split('\n').map((x) => x.trim()).filter(Boolean),
      ...(categoria === 'mobilita' ? (aTempo ? { durata: p.durata ?? 30, ripetizioni: undefined } : { ripetizioni: p.ripetizioni ?? 10, durata: undefined }) : {}),
    }
    await db.esercizi.put(pulito)
    onChiudi()
  }

  // Le figure adatte: di palestra per gli esercizi, di mobilità per i movimenti
  const modelli = [...Object.keys(MODELLI), ...Object.keys(SCENE)].filter((m) => (categoria === 'palestra' ? ESERCIZI.some((e) => e.modello === m) : MOVIMENTI.some((x) => x.modello === m)))

  return (
    <Finestra titolo={attuale ? 'Modifica' : categoria === 'palestra' ? 'Nuovo esercizio' : 'Nuovo movimento'} onChiudi={onChiudi}>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void salva()
        }}
      >
        <label className="grid gap-1">
          <span className="text-sm text-mut">Nome</span>
          <input required value={p.nome} onChange={(e) => imposta({ nome: e.target.value })} className={campo} placeholder={categoria === 'palestra' ? 'es. Pectoral machine' : 'es. Allungamento del collo'} />
        </label>

        {categoria === 'palestra' ? (
          <label className="grid gap-1">
            <span className="text-sm text-mut">Gruppo</span>
            <select value={p.gruppo} onChange={(e) => imposta({ gruppo: e.target.value })} className={campo}>
              {GRUPPI.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
        ) : (
          <div className="grid gap-1">
            <span className="text-sm text-mut">Quando si fa</span>
            <Segmentato
              etichetta="Quando si fa"
              valore={p.gruppo as keyof typeof NOMI_TIPO}
              onCambia={(gruppo) => imposta({ gruppo })}
              opzioni={(Object.keys(NOMI_TIPO) as (keyof typeof NOMI_TIPO)[]).map((t) => ({ valore: t, etichetta: NOMI_TIPO[t] }))}
            />
          </div>
        )}

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm text-mut">Muscoli: tocca una volta per «principale» (rosso){categoria === 'palestra' ? ', due per «aiuta» (rosa), tre per togliere' : ', due per togliere'}</legend>
          <div className="flex flex-wrap gap-1.5">
            {MUSCOLI.map((m) => {
              const stato = p.principali.includes(m) ? 'p' : p.secondari.includes(m) ? 's' : ''
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={!!stato}
                  aria-label={`${m}${stato === 'p' ? ', principale' : stato === 's' ? ', aiuta' : ''}`}
                  onClick={() => muscolo(m)}
                  className={clsx('min-h-9 rounded-full border px-3 text-sm', stato === 'p' ? 'border-[#e5484d] bg-[#e5484d] text-white' : stato === 's' ? 'border-[#f59ea1] bg-[#f59ea1] text-black' : 'border-line bg-s2')}
                >
                  {m}
                </button>
              )
            })}
          </div>
        </fieldset>

        {categoria === 'mobilita' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Segmentato etichetta="Misura" valore={aTempo ? 't' : 'r'} onCambia={(v) => setATempo(v === 't')} opzioni={[{ valore: 't', etichetta: 'A tempo' }, { valore: 'r', etichetta: 'Ripetizioni' }]} />
            <label className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={300}
                value={aTempo ? (p.durata ?? 30) : (p.ripetizioni ?? 10)}
                onChange={(e) => imposta(aTempo ? { durata: Number(e.target.value) || 30 } : { ripetizioni: Number(e.target.value) || 10 })}
                className={clsx(campo, 'w-24')}
              />
              {aTempo ? 'secondi' : 'ripetizioni'}
            </label>
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" checked={!!p.perLato} onChange={(e) => imposta({ perLato: e.target.checked })} className="size-5 accent-[var(--acc)]" />
              Per lato (si fa a destra e a sinistra)
            </label>
          </div>
        )}

        <label className="grid gap-1">
          <span className="text-sm text-mut">Come si fa (un passaggio per riga)</span>
          <textarea value={passi} onChange={(e) => setPassi(e.target.value)} rows={4} className={clsx(campo, 'py-2')} />
        </label>

        <div className="grid gap-2">
          <span className="text-sm text-mut">Figura (puoi anche aggiungere una tua foto dopo)</span>
          <div className="flex items-center gap-3">
            <span className="size-20 shrink-0 overflow-hidden rounded-xl bg-fig-sfondo">
              <Figura modello={modello || undefined} muscoli={p} etichetta={p.nome || 'anteprima'} />
            </span>
            <select value={modello} onChange={(e) => imposta({ attrezzo: e.target.value ? `figura:${e.target.value}` : undefined })} className={campo} aria-label="Figura">
              <option value="">Figura generica</option>
              {modelli.map((m) => (
                <option key={m} value={m}>
                  {nomeFigura(m)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          {attuale && (
            <Bottone
              className="text-rosso"
              onClick={async () => {
                if (!confirm(`Eliminare «${attuale.nome}»? Gli allenamenti già fatti restano.`)) return
                await db.esercizi.delete(attuale.id)
                onChiudi()
              }}
            >
              Elimina
            </Bottone>
          )}
          <Bottone type="submit" variante="primario" disabled={!p.nome.trim()}>
            Salva
          </Bottone>
        </div>
      </form>
    </Finestra>
  )
}
