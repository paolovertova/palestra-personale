import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { preparaAudio } from '../../lib/strumenti/suoni'
import { sbloccaVoce } from '../../lib/assistente/voce'
import { BarraTimer } from '../../components/allenamento/BarraTimer'
import { Promemoria } from '../../components/oggi/Promemoria'
import { Festa } from '../../components/ui/Festa'
import { SchermataAccesso } from '../../components/cloud/SchermataAccesso'
import { usePersonali } from '../../hooks/usePersonali'
import { useCloud } from '../../store/cloud'
import { useImpostazioni } from '../../store/impostazioni'
import { BarraSchede } from './BarraSchede'
import { BarraSuperiore } from './BarraSuperiore'
import { Sidebar } from './Sidebar'

/** Dove eri arrivato in ogni pagina (si perde chiudendo l'app). */
const posizioni = new Map<string, number>()
let ripristino = false

/** Struttura dell'app: sidebar su schermi larghi, barra superiore e schede in basso su quelli stretti. */
export function Struttura() {
  const tema = useImpostazioni((s) => s.tema)
  const { pathname } = useLocation()
  const { configurato, pronto, utente } = useCloud()

  usePersonali()
  useEffect(() => {
    useCloud.getState().avvia() // accesso e sincronizzazione con il cloud, se configurato
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const applica = () => {
      const chiaro = tema === 'chiaro' || (tema === 'sistema' && media.matches)
      document.documentElement.dataset.theme = chiaro ? 'light' : 'dark'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', chiaro ? '#f2f3f5' : '#0e1012')
    }
    applica()
    media.addEventListener('change', applica)
    return () => media.removeEventListener('change', applica)
  }, [tema])

  // Cambiando pagina: se ci eri già stato torni dov'eri (es. da un esercizio di nuovo a Oggi), se no in cima
  useEffect(() => {
    const salvata = posizioni.get(pathname) ?? 0
    let fermo = false
    let tentativi = 0
    ripristino = true
    // la pagina si riempie un po' alla volta (i dati arrivano dal database): riprovo finché è alta abbastanza
    const prova = () => {
      if (fermo) return
      window.scrollTo(0, salvata)
      if (Math.abs(window.scrollY - salvata) > 2 && tentativi++ < 30) requestAnimationFrame(() => setTimeout(prova, 30))
      else ripristino = false
    }
    prova()
    // se tocchi lo schermo mentre riprovo, lascio stare: comandi tu
    const tocco = () => {
      fermo = true
      ripristino = false
    }
    window.addEventListener('touchstart', tocco, { passive: true, once: true })
    window.addEventListener('wheel', tocco, { passive: true, once: true })
    const segna = () => {
      if (!ripristino) posizioni.set(pathname, window.scrollY)
    }
    window.addEventListener('scroll', segna, { passive: true })
    return () => {
      fermo = true
      ripristino = false
      window.removeEventListener('scroll', segna)
      window.removeEventListener('touchstart', tocco)
      window.removeEventListener('wheel', tocco)
    }
  }, [pathname])

  // L'app è privata: senza accesso si vede solo la pagina con email e password
  if (configurato && !utente) return <SchermataAccesso caricamento={!pronto} />

  return (
    <div
      className="min-h-dvh lg:grid lg:grid-cols-[72px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)]"
      onPointerDownCapture={() => {
        preparaAudio()
        sbloccaVoce()
      }}
    >
      <a href="#contenuto" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-acc focus:px-3 focus:py-2 focus:text-acc-ink">
        Vai al contenuto
      </a>
      <Sidebar />
      <div className="min-w-0">
        <BarraSuperiore />
        <main id="contenuto" className="mx-auto w-full max-w-[1180px] px-[clamp(16px,3vw,40px)] pt-5 pb-36 lg:pt-[calc(env(safe-area-inset-top)+28px)] lg:pb-24">
          <Outlet />
        </main>
      </div>
      {/* Su iPhone e iPad la barra di stato (ora, batteria) è trasparente: una fascia copre il contenuto che scorre sotto */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top)] bg-bg" />
      <BarraSchede />
      <BarraTimer />
      <Promemoria />
      <Festa />
    </div>
  )
}
