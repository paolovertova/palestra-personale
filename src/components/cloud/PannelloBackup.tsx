import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { creaBackup, ErroreBackup, nomeFileBackup, ripristinaBackup } from '../../lib/backup'
import { togliCorsaDoppia } from '../../lib/allenamento/pianoPaolo'
import { applicaSostituzioni } from '../../lib/allenamento/sostituzioni'
import { Bottone } from '../ui/Bottone'

/** Esporta tutti i dati in un file e li reimporta (anche su un altro dispositivo). */
export function PannelloBackup({ soloImporta }: { soloImporta?: boolean }) {
  const file = useRef<HTMLInputElement>(null)
  const [messaggio, setMessaggio] = useState<string | null>(null)
  const [attesa, setAttesa] = useState(false)

  const esporta = async () => {
    setAttesa(true)
    try {
      const b = await creaBackup()
      const blob = new Blob([JSON.stringify(b)], { type: 'application/json' })
      const nome = nomeFileBackup()
      // su iPad il foglio di condivisione permette di salvarlo in File o iCloud
      const f = new File([blob], nome, { type: 'application/json' })
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: 'Backup Palestra Personale' }).catch(() => undefined)
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = nome
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      const n = Object.values(b.tabelle).reduce((s, r) => s + (r?.length ?? 0), 0)
      setMessaggio(`Backup creato: ${b.tabelle.sedute?.length ?? 0} esercizi fatti, ${b.tabelle.corse?.length ?? 0} corse, ${n} record in tutto.`)
    } finally {
      setAttesa(false)
    }
  }

  const importa = async (f: File) => {
    setAttesa(true)
    try {
      const r = await ripristinaBackup(await f.text())
      await togliCorsaDoppia()
      await applicaSostituzioni() // un backup vecchio può non avere gli ultimi cambi
      setMessaggio(r.aggiunti + r.aggiornati === 0 ? 'Niente di nuovo: avevi già tutto.' : `Fatto: ${r.aggiunti} record aggiunti, ${r.aggiornati} aggiornati.`)
    } catch (e) {
      setMessaggio(e instanceof ErroreBackup ? e.message : 'Non sono riuscito a leggere il file.')
    } finally {
      setAttesa(false)
      if (file.current) file.current.value = ''
    }
  }

  const scegli = <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && void importa(e.target.files[0])} />
  if (soloImporta)
    return (
      <>
        <Bottone variante="primario" disabled={attesa} onClick={() => file.current?.click()}>
          <Upload aria-hidden="true" /> Importa il backup
        </Bottone>
        {scegli}
        {messaggio && <p aria-live="polite" className="mt-2 text-[14px]">{messaggio}</p>}
      </>
    )

  return (
    <div className="py-2.5">
      <p className="font-medium">Backup</p>
      <p className="mb-2 text-[13px] text-mut">Un file con allenamenti, corse, misure, foto e piano. Importandolo i dati si uniscono a quelli presenti: niente viene cancellato.</p>
      <div className="flex flex-wrap gap-2">
        <Bottone piccolo disabled={attesa} onClick={() => void esporta()}>
          <Download aria-hidden="true" /> Esporta
        </Bottone>
        <Bottone piccolo disabled={attesa} onClick={() => file.current?.click()}>
          <Upload aria-hidden="true" /> Importa
        </Bottone>
        {scegli}
      </div>
      {messaggio && (
        <p className="mt-2 text-[13px] text-mut" aria-live="polite">
          {messaggio}
        </p>
      )}
    </div>
  )
}
