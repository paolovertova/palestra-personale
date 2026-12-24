import { Disegno } from '../scene/Scene'
import { Logo } from '../ui/Logo'
import { ModuloAccesso } from './ModuloAccesso'

/** Schermata a tutta pagina quando l'app chiede di accedere prima di mostrare i dati. */
export function SchermataAccesso({ caricamento = false }: { caricamento?: boolean }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#2b1740] sm:px-5 sm:py-10">
      <div className="flex min-h-dvh w-full max-w-[440px] flex-col overflow-hidden bg-s1 shadow-card sm:min-h-0 sm:rounded-3xl">
        <Disegno scena="corsa" className="block aspect-[390/290] w-full shrink-0" />
        <div className="relative -mt-7 flex-1 rounded-t-[28px] bg-s1 p-6">
          <div className="mb-5 flex items-center gap-3">
            <Logo dimensione={40} />
            <div>
              <h1 className="text-2xl leading-tight font-extrabold">Palestra Personale</h1>
              <p className="text-[15px] text-mut">Accedi per vedere i tuoi allenamenti.</p>
            </div>
          </div>
          {caricamento ? <p className="text-mut">Controllo l’accesso…</p> : <ModuloAccesso />}
        </div>
      </div>
    </main>
  )
}
