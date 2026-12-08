/**
 * La voce del Coach: sintesi vocale del dispositivo (gratis, senza Internet su iPad e iPhone).
 * Numeri e unità di misura vengono letti a parole: «3×10» → «3 serie da 10», «5:30/km» → «5 e 30 al chilometro».
 */

/** Il testo pulito per la voce: niente markdown, unità a parole. */
export function perLaVoce(testo: string): string {
  return testo
    .replace(/[*_`#>]+(?=\S)|(?<=\S)[*_`]+/g, '')
    .replace(/(\d+)\s*[×x]\s*(\d+)/g, '$1 serie da $2')
    .replace(/(\d+):(\d{2})\s*\/\s*km/g, '$1 e $2 al chilometro')
    .replace(/(\d+),(\d+)\s*kg/g, '$1 virgola $2 chili')
    .replace(/(\d)\s*kg\b/g, '$1 chili')
    .replace(/(\d)\s*km\b/g, '$1 chilometri')
    .replace(/(\d)\s*min\b/g, '$1 minuti')
    .replace(/\s+/g, ' ')
    .trim()
}

const sintesi = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null)

let voceItaliana: SpeechSynthesisVoice | null | undefined
function scegliVoce() {
  const s = sintesi()
  if (!s) return null
  if (voceItaliana) return voceItaliana
  const voci = s.getVoices().filter((v) => v.lang.toLowerCase().startsWith('it'))
  voceItaliana = voci.find((v) => v.localService && /alice|federica|luca|paola/i.test(v.name)) ?? voci.find((v) => v.localService) ?? voci[0] ?? null
  return voceItaliana
}

export const voceDisponibile = () => !!sintesi()

/** iPhone e iPad parlano solo dopo un tocco: la prima frase (vuota) va detta durante un gesto. */
let sbloccata = false
export function sbloccaVoce() {
  const s = sintesi()
  if (!s || sbloccata) return
  sbloccata = true
  const u = new SpeechSynthesisUtterance('')
  u.volume = 0
  s.speak(u)
}

export function parla(testo: string) {
  const s = sintesi()
  if (!s) return
  s.cancel()
  const u = new SpeechSynthesisUtterance(perLaVoce(testo))
  u.lang = 'it-IT'
  const v = scegliVoce()
  if (v) u.voice = v
  u.rate = 1.03
  s.speak(u)
}

export function stopVoce() {
  sintesi()?.cancel()
}
