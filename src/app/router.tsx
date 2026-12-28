import { ROSA } from './versione'
import { Suspense, type ReactNode } from 'react'
import { createHashRouter } from 'react-router'
import { Struttura } from './layout/Struttura'
import Oggi from '../pages/Oggi'
import { caricaPagina as lazy } from './caricamento'
import { ErrorePagina } from './ErrorePagina'

// Le altre pagine si caricano solo quando servono
const Allenamento = lazy(() => import('../pages/Allenamento'))
const Piano = lazy(() => import('../pages/Piano'))
const Importa = lazy(() => import('../pages/Importa'))
const Esercizi = lazy(() => import('../pages/Esercizi'))
const EsercizioDettaglio = lazy(() => import('../pages/EsercizioDettaglio'))
const Corsa = lazy(() => import('../pages/Corsa'))
const Mobilita = lazy(() => import('../pages/Mobilita'))
const RoutineGuidata = lazy(() => import('../pages/RoutineGuidata'))
const Progressi = lazy(() => import('../pages/Progressi'))
const Montagna2027 = lazy(() => import('../pages/Montagna2027'))
const Compagno = lazy(() => import('../pages/Compagno'))
const Obiettivi2027 = lazy(() => import('../pages/Obiettivi2027'))
const Corpo = lazy(() => import('../pages/Corpo'))
const Coach = lazy(() => import('../pages/Coach'))
const Impostazioni = lazy(() => import('../pages/Impostazioni'))
const Cibo = lazy(() => import('../pages/Cibo'))
const Integratori = lazy(() => import('../pages/Integratori'))
const Calendario = lazy(() => import('../pages/Calendario'))
const NonTrovata = lazy(() => import('../pages/NonTrovata'))

const attesa = (el: ReactNode) => <Suspense fallback={<p className="py-10 text-center text-mut">Caricamento…</p>}>{el}</Suspense>

/** Router con hash (#/piano): funziona su qualsiasi hosting statico senza regole di riscrittura. */
export const router = createHashRouter([
  {
    element: <Struttura />,
    errorElement: <ErrorePagina />,
    children: [
      { index: true, element: <Oggi /> },
      { path: 'allenamento/:data/:indice', element: attesa(<Allenamento />) },
      { path: 'piano', element: attesa(<Piano />) },
      { path: 'piano/importa', element: attesa(<Importa />) },
      { path: 'esercizi', element: attesa(<Esercizi />) },
      { path: 'esercizi/:id', element: attesa(<EsercizioDettaglio />) },
      { path: 'corsa', element: attesa(<Corsa />) },
      { path: 'mobilita', element: attesa(<Mobilita />) },
      { path: 'mobilita/:id', element: attesa(<RoutineGuidata />) },
      { path: 'progressi', element: attesa(<Progressi />) },
      ...(ROSA ? [] : [{ path: 'obiettivi', element: attesa(<Obiettivi2027 />) }, { path: 'montagna', element: attesa(<Montagna2027 />) }, { path: 'compagno', element: attesa(<Compagno />) }]),
      { path: 'corpo', element: attesa(<Corpo />) },
      { path: 'coach', element: attesa(<Coach />) },
      { path: 'cibo', element: attesa(<Cibo />) },
      { path: 'integratori', element: attesa(<Integratori />) },
      { path: 'calendario', element: attesa(<Calendario />) },
      { path: 'impostazioni', element: attesa(<Impostazioni />) },
      { path: '*', element: attesa(<NonTrovata />) },
    ],
  },
])
