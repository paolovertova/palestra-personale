/** I file con l'impronta nel nome (cambiano nome quando cambiano): si possono prendere prima, senza rischio di mischiare versioni. */
export const fileDellaVersione = (sw: string): string[] => [...sw.matchAll(/\{url:"([^"]+)",revision:null\}/g)].map((m) => m[1])

const INSIEME = 8
let inCorso: Promise<void> | null = null
let ultima = 0

/**
 * Scarica i file della versione nuova tutti insieme e li mette dove li cerca il service worker, che da solo
 * li prende uno alla volta. Non cambia l'app aperta: quando premi «Aggiorna» resta poco da fare.
 */
export function preparaAggiornamento(): Promise<void> {
  inCorso ??= scarica()
    .catch(() => undefined) // senza rete: ci pensa il service worker, come prima
    .finally(() => {
      inCorso = null
    })
  return inCorso
}

async function scarica() {
  const reg = await navigator.serviceWorker?.getRegistration()
  const sw = reg?.active?.scriptURL
  if (!reg || !sw) return
  const testo = await fetch(sw, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''))
  const cache = await caches.open(`workbox-precache-v2-${reg.scope}`)
  const gia = new Set((await cache.keys()).map((r) => r.url))
  const mancano = fileDellaVersione(testo)
    .map((u) => new URL(u, sw).href)
    .filter((u) => !gia.has(u))
  const prendi = async () => {
    for (let u = mancano.pop(); u; u = mancano.pop()) {
      const r = await fetch(u, { credentials: 'same-origin' }).catch(() => null)
      if (r?.ok && !r.redirected) await cache.put(u, r)
    }
  }
  await Promise.all(Array.from({ length: INSIEME }, prendi))
}

/** Ogni volta che torni nell'app (al massimo ogni due minuti) prepara la versione nuova, se c'è. */
export function preparaDaSola() {
  const prova = () => {
    if (document.visibilityState !== 'visible' || Date.now() - ultima < 120_000) return
    ultima = Date.now()
    void preparaAggiornamento()
  }
  document.addEventListener('visibilitychange', prova)
  prova()
}

/**
 * Aggiorna l'app senza chiuderla: chiede al service worker se c'è una versione nuova,
 * aspetta che sia installata e ricarica la pagina.
 */
export async function aggiornaApp() {
  const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined)
  if (reg) {
    // se la rete è lenta non si resta ad aspettare per sempre
    await Promise.race([preparaAggiornamento(), new Promise((ok) => setTimeout(ok, 15_000))])
    await reg.update().catch(() => undefined)
    const nuovo = reg.installing ?? reg.waiting
    if (nuovo && nuovo.state !== 'activated') {
      await new Promise<void>((ok) => {
        const fine = setTimeout(ok, 15_000)
        nuovo.addEventListener('statechange', () => {
          if (nuovo.state === 'activated' || nuovo.state === 'redundant') {
            clearTimeout(fine)
            ok()
          }
        })
      })
    }
  }
  location.reload()
}
