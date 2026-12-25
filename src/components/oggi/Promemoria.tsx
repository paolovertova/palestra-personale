import { cassetto, ROSA } from '../../app/versione'
import { Bell, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { giorno } from '../../lib/allenamento/piano'
import { leggiAppuntamenti, promemoriaTra, type Appuntamento } from '../../lib/diario/calendario'
import { StellaAppuntamento } from '../calendario/StellaAppuntamento'

const ULTIMO = cassetto('promemoria-ultimo-controllo')
const MAX_RITARDO = 12 * 3_600_000 // all'apertura recupera i promemoria delle ultime 12 ore

export const notificheConcesse = () => 'Notification' in window && Notification.permission === 'granted'
export async function chiediPermessoNotifiche(): Promise<boolean> {
  if (!('Notification' in window)) return false
  return (await Notification.requestPermission()) === 'granted'
}

async function notifica(titolo: string, corpo: string) {
  if (!notificheConcesse()) return false
  try {
    // dal service worker: è l'unico modo che funziona anche su iPhone (app installata) e Android
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(titolo, { body: corpo, icon: `${import.meta.env.BASE_URL}icone/${ROSA ? 'rosa' : 'icona'}-192.png`, tag: titolo })
    else new Notification(titolo, { body: corpo })
    return true
  } catch {
    return false
  }
}

/** Controlla i promemoria mentre l'app è aperta: notifica del telefono se permessa, altrimenti un avviso in alto. */
export function Promemoria() {
  const [avvisi, setAvvisi] = useState<{ chiave: string; titolo: string; testo: string; app: Appuntamento; data: string }[]>([])

  useEffect(() => {
    const controlla = async () => {
      const ora = Date.now()
      const da = Math.max(Number(localStorage.getItem(ULTIMO)) || ora - 60_000, ora - MAX_RITARDO)
      localStorage.setItem(ULTIMO, String(ora))
      const scaduti = promemoriaTra(await leggiAppuntamenti(), da, ora)
      for (const { chiave, app, data } of scaduti) {
        const quando = `${data === giorno() ? 'Oggi' : data.split('-').reverse().join('/')}${app.ora ? ` alle ${app.ora}` : ''}`
        const testo = app.nota ? `${quando} · ${app.nota}` : quando
        const inviata = await notifica(app.titolo, testo)
        if (!inviata || document.visibilityState === 'visible') setAvvisi((v) => (v.some((x) => x.chiave === chiave) ? v : [...v, { chiave, titolo: app.titolo, testo, app, data }]))
      }
    }
    void controlla()
    const t = setInterval(() => void controlla(), 30_000)
    const visibile = () => document.visibilityState === 'visible' && void controlla()
    document.addEventListener('visibilitychange', visibile)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', visibile)
    }
  }, [])

  if (!avvisi.length) return null
  return (
    <div className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+10px)] z-50 mx-auto grid max-w-md gap-2" role="alert">
      {avvisi.map((a) => (
        <div key={a.chiave} className="flex items-start gap-3 rounded-2xl border border-acc bg-s1 p-3.5 shadow-card">
          <Bell className="mt-0.5 size-5 shrink-0 text-acct" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{a.titolo}</p>
            <p className="text-[14px] text-mut">{a.testo}</p>
          </div>
          {a.data <= giorno() && <StellaAppuntamento a={a.app} data={a.data} />}
          <button type="button" aria-label="Chiudi il promemoria" onClick={() => setAvvisi((v) => v.filter((x) => x.chiave !== a.chiave))} className="grid size-9 place-items-center rounded-lg text-mut hover:bg-s2">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}
