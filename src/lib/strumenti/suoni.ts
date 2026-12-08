/**
 * Segnali del timer: un bip generato al momento (niente file audio) e la vibrazione,
 * dove il telefono la permette (Android sì; iPhone no dal browser, lì resta il suono).
 */
let ctx: AudioContext | null = null

/** Da chiamare durante un tocco: iPhone e iPad accendono l'audio solo dopo un gesto. */
export function preparaAudio() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

function bip(freq: number, inizio: number, durata: number) {
  if (!ctx) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = 'sine'
  o.frequency.value = freq
  const t = ctx.currentTime + inizio
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t + durata)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + durata + 0.05)
}

const vibra = (schema: number | number[]) => {
  try {
    navigator.vibrate?.(schema)
  } catch {
    /* non supportata */
  }
}

/** Gli ultimi 3 secondi del recupero. */
export function segnaleConto() {
  bip(660, 0, 0.12)
  vibra(60)
}

/** Recupero finito: si riparte. */
export function segnaleFine() {
  bip(880, 0, 0.18)
  bip(1175, 0.2, 0.3)
  vibra([200, 100, 200])
}
