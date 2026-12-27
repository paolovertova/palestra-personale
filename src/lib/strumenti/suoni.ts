/**
 * Segnali del timer: un bip generato al momento (niente file audio) e la vibrazione,
 * dove il telefono la permette (Android sì; iPhone no dal browser, lì resta il suono).
 */
let ctx: AudioContext | null = null

/**
 * Da chiamare durante un tocco: iPhone e iPad accendono l'audio solo dopo un gesto (il dito che si alza, non che si appoggia).
 * Dopo una chiamata o il blocco schermo lo stato è «interrupted»: anche allora va riacceso.
 */
export function preparaAudio() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state !== 'running') void ctx.resume().catch(() => undefined)
  } catch {
    ctx = null
  }
}

/** Un suono pieno, da sentire anche in palestra: la nota e la sua ottava, che dal piccolo altoparlante esce meglio. */
function bip(freq: number, inizio: number, durata: number, volume = 0.55) {
  if (!ctx) return
  const t = ctx.currentTime + inizio
  for (const [k, v] of [
    [1, volume],
    [2, volume * 0.5],
  ]) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'triangle'
    o.frequency.value = freq * k
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(v, t + 0.01)
    g.gain.setValueAtTime(v, t + durata * 0.6)
    g.gain.exponentialRampToValueAtTime(0.0001, t + durata)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + durata + 0.05)
  }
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
  bip(880, 0, 0.2)
  vibra(60)
}

/** Recupero finito: si riparte. */
export function segnaleFine() {
  bip(1319, 0, 0.16)
  bip(1760, 0.16, 0.6)
  vibra([200, 100, 200])
}

/** 3, 2, 1, via: per provare il volume dalle Impostazioni. */
export function provaConto() {
  for (const k of [0, 1, 2]) bip(880, k, 0.2)
  bip(1319, 3, 0.16)
  bip(1760, 3.16, 0.6)
}
