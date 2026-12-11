/**
 * Le figure degli esercizi: una persona stilizzata di lato, con l'attrezzo,
 * nella posizione di partenza (A) e in quella finale (B). I muscoli che lavorano
 * si colorano di rosso (principali) e rosa (aiutano).
 * Le coordinate sono in un riquadro 200×170, pavimento a y=156, persona rivolta a destra.
 */
export type Punto = [number, number]

/** Le articolazioni: testa, spalla, gomito, polso, anca, ginocchio, caviglia (2 = arto dietro). */
export interface Posa {
  h: Punto
  s: Punto
  e: Punto
  w: Punto
  hp: Punto
  k: Punto
  a: Punto
  e2?: Punto
  w2?: Punto
  k2?: Punto
  a2?: Punto
  /** Direzione del piede (di quanto si sposta la punta). */
  pd?: number
  pdy?: number
}

export interface Modello {
  /** L'attrezzo, disegnato dietro alla persona (può dipendere dalla posa). */
  attrezzo?: (q: Posa) => string
  A: Posa
  B?: Posa
}

export const ROSSO = '#e5484d'
export const ROSA = '#f59ea1'
const MAC = 'var(--fig-mac)'
const PAD = 'var(--acc)'
const FOL = 'var(--fig-bordo)'

const Ln = (a: Punto, b: Punto, w: number, c: string) =>
  `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`
const Rt = (x: number, y: number, w: number, h: number, c: string, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const Cr = (p: Punto, r: number, c: string) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${c}"/>`
const manubrio = (w: Punto) => `<g transform="translate(${w[0]} ${w[1]})">${Rt(-10, -2, 20, 4, FOL, 2)}${Rt(-13, -7, 6, 14, MAC, 2)}${Rt(7, -7, 6, 14, MAC, 2)}</g>`
const maniglia = (w: Punto) => Cr(w, 5, MAC)
const disco = (w: Punto) => Cr(w, 15, MAC) + Cr(w, 4, FOL)
const muro = (x: number) => Rt(x, 10, 10, 146, 'var(--fig-muro)', 2)
const cavo = (da: Punto, a: Punto) => Cr(da, 5, MAC) + Ln(da, a, 2, MAC)

/** Le posture si scrivono con meno ripetizioni: si parte da una base e si cambia solo il necessario. */
const in_piedi: Posa = { h: [100, 36], s: [100, 58], e: [102, 86], w: [104, 112], hp: [98, 104], k: [100, 130], a: [100, 154] }
const con = (base: Posa, cambia: Partial<Posa>): Posa => ({ ...base, ...cambia })
const sposta = (p: Posa, dy: number): Posa =>
  Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Array.isArray(v) ? [v[0], v[1] + dy] : v])) as unknown as Posa

export const MODELLI: Record<string, Modello> = {
  /* ---------- palestra ---------- */
  chest: {
    attrezzo: (q) => Rt(46, 60, 10, 60, PAD) + Rt(50, 116, 46, 9, PAD) + Ln([60, 125], [60, 156], 6, MAC) + Ln([152, 36], [152, 156], 8, MAC) + Ln([152, 64], q.w, 5, MAC) + maniglia(q.w),
    A: { h: [80, 44], s: [77, 66], e: [64, 86], w: [96, 76], hp: [74, 113], k: [112, 113], a: [116, 152] },
    B: { h: [80, 44], s: [77, 66], e: [104, 72], w: [130, 70], hp: [74, 113], k: [112, 113], a: [116, 152] },
  },
  panca: {
    attrezzo: (q) => Rt(26, 112, 128, 9, PAD) + Ln([46, 121], [46, 156], 6, MAC) + Ln([134, 121], [134, 156], 6, MAC) + disco(q.w),
    A: { h: [40, 97], s: [60, 102], e: [60, 124], w: [66, 86], hp: [110, 104], k: [142, 98], a: [148, 152] },
    B: { h: [40, 97], s: [60, 102], e: [64, 74], w: [66, 46], hp: [110, 104], k: [142, 98], a: [148, 152] },
  },
  pancaInclinata: {
    attrezzo: (q) => Ln([40, 70], [100, 114], 11, PAD) + Rt(96, 110, 34, 9, PAD) + Ln([110, 119], [110, 156], 6, MAC) + manubrio(q.w),
    A: { h: [46, 70], s: [60, 82], e: [58, 106], w: [70, 76], hp: [100, 108], k: [134, 100], a: [140, 152] },
    B: { h: [46, 70], s: [60, 82], e: [72, 58], w: [80, 34], hp: [100, 108], k: [134, 100], a: [140, 152] },
  },
  croci: {
    attrezzo: (q) => Ln([28, 16], [28, 156], 8, MAC) + cavo([28, 22], q.w) + maniglia(q.w),
    A: con(in_piedi, { h: [106, 38], s: [103, 60], e: [80, 66], w: [60, 74], k: [108, 130], a: [112, 154] }),
    B: con(in_piedi, { h: [106, 38], s: [103, 60], e: [124, 72], w: [144, 82], k: [108, 130], a: [112, 154] }),
  },
  dip: {
    attrezzo: (q) => Ln([q.w[0], q.w[1] + 2], [q.w[0], 156], 6, MAC) + Rt(q.w[0] - 16, q.w[1] - 1, 32, 6, MAC, 3),
    A: { h: [102, 36], s: [100, 58], e: [98, 72], w: [100, 86], hp: [98, 100], k: [108, 124], a: [94, 138] },
    B: { h: [102, 56], s: [100, 78], e: [80, 84], w: [100, 86], hp: [98, 120], k: [108, 142], a: [94, 152] },
  },
  push: {
    attrezzo: (q) => Ln([156, 16], [156, 156], 8, MAC) + cavo([156, 22], q.w) + Ln([q.w[0] - 7, q.w[1] + 3], [q.w[0] + 7, q.w[1] - 3], 5, FOL),
    A: con(in_piedi, { h: [96, 38], s: [96, 60], e: [98, 88], w: [124, 80], hp: [96, 104] }),
    B: con(in_piedi, { h: [96, 38], s: [96, 60], e: [98, 88], w: [112, 116], hp: [96, 104] }),
  },
  lat: {
    attrezzo: (q) =>
      Ln([60, 14], [164, 14], 6, MAC) + Ln([164, 14], [164, 156], 8, MAC) + Rt(76, 124, 42, 9, PAD) + Ln([98, 133], [98, 156], 6, MAC) + Rt(118, 102, 28, 9, PAD) + cavo([114, 18], q.w) + Ln([q.w[0] - 24, q.w[1]], [q.w[0] + 16, q.w[1]], 5, FOL),
    A: { h: [96, 52], s: [94, 74], e: [104, 46], w: [112, 26], hp: [96, 120], k: [130, 118], a: [134, 154] },
    B: { h: [96, 52], s: [94, 74], e: [86, 98], w: [106, 82], hp: [96, 120], k: [130, 118], a: [134, 154] },
  },
  trazioni: {
    attrezzo: () => Ln([50, 20], [170, 20], 6, MAC) + Ln([50, 20], [50, 156], 6, MAC) + Ln([170, 20], [170, 156], 6, MAC),
    A: { h: [106, 46], s: [104, 66], e: [106, 44], w: [108, 22], hp: [102, 110], k: [104, 134], a: [100, 152] },
    B: { h: [108, 10], s: [104, 34], e: [88, 40], w: [108, 22], hp: [102, 80], k: [106, 104], a: [100, 124] },
  },
  pulley: {
    attrezzo: (q) => Rt(58, 136, 52, 8, PAD) + Ln([150, 118], [150, 156], 8, MAC) + cavo([160, 128], q.w) + maniglia(q.w),
    A: { h: [110, 68], s: [102, 88], e: [122, 104], w: [142, 112], hp: [82, 132], k: [118, 118], a: [146, 132], pd: 0, pdy: -10 },
    B: { h: [86, 66], s: [84, 88], e: [68, 104], w: [94, 112], hp: [82, 132], k: [118, 118], a: [146, 132], pd: 0, pdy: -10 },
  },
  rem: {
    attrezzo: (q) => Rt(18, 106, 78, 9, PAD) + Ln([28, 115], [28, 156], 6, MAC) + Ln([86, 115], [86, 156], 6, MAC) + manubrio(q.w),
    A: { h: [132, 78], s: [112, 84], e: [114, 112], w: [114, 138], hp: [60, 92], k: [70, 104], a: [42, 104], pd: -6 },
    B: { h: [132, 78], s: [112, 84], e: [96, 70], w: [100, 98], hp: [60, 92], k: [70, 104], a: [42, 104], pd: -6 },
  },
  curl: {
    attrezzo: (q) => manubrio(q.w),
    A: con(in_piedi, { e: [102, 86], w: [106, 114] }),
    B: con(in_piedi, { e: [102, 86], w: [122, 62] }),
  },
  spalle: {
    attrezzo: (q) => Rt(62, 58, 10, 62, PAD) + Rt(64, 116, 44, 9, PAD) + Ln([84, 125], [84, 156], 6, MAC) + maniglia(q.w),
    A: { h: [86, 50], s: [84, 70], e: [100, 88], w: [100, 62], hp: [84, 114], k: [120, 114], a: [124, 152] },
    B: { h: [86, 50], s: [84, 70], e: [96, 48], w: [98, 24], hp: [84, 114], k: [120, 114], a: [124, 152] },
  },
  spalleManubri: {
    attrezzo: (q) => Rt(62, 58, 10, 62, PAD) + Rt(64, 116, 44, 9, PAD) + Ln([84, 125], [84, 156], 6, MAC) + manubrio(q.w),
    A: { h: [86, 50], s: [84, 70], e: [100, 88], w: [100, 62], hp: [84, 114], k: [120, 114], a: [124, 152] },
    B: { h: [86, 50], s: [84, 70], e: [96, 48], w: [98, 24], hp: [84, 114], k: [120, 114], a: [124, 152] },
  },
  alzate: {
    attrezzo: (q) => manubrio(q.w),
    A: con(in_piedi, { e: [104, 84], w: [108, 110] }),
    B: con(in_piedi, { e: [124, 62], w: [148, 62] }),
  },
  alzateCavo: {
    attrezzo: (q) => Rt(56, 20, 10, 136, MAC, 2) + cavo([70, 148], q.w),
    A: con(in_piedi, { e: [104, 84], w: [108, 110] }),
    B: con(in_piedi, { e: [124, 62], w: [148, 62] }),
  },
  squat: {
    attrezzo: (q) => disco([q.s[0] - 2, q.s[1] - 4]),
    A: { h: [98, 36], s: [94, 58], e: [80, 70], w: [94, 56], hp: [94, 104], k: [98, 130], a: [98, 154] },
    B: { h: [104, 60], s: [96, 80], e: [82, 92], w: [96, 78], hp: [74, 118], k: [114, 122], a: [100, 154] },
  },
  stacco: {
    attrezzo: (q) => disco([q.w[0], q.w[1] + 2]),
    A: { h: [126, 62], s: [112, 76], e: [114, 106], w: [114, 136], hp: [82, 106], k: [108, 124], a: [100, 154] },
    B: con(in_piedi, { e: [100, 84], w: [100, 110] }),
  },
  affondi: {
    attrezzo: (q) => manubrio(q.w),
    A: con(in_piedi, { e: [98, 84], w: [98, 110], k2: [98, 130], a2: [96, 154] }),
    B: { h: [98, 44], s: [96, 66], e: [96, 92], w: [96, 118], hp: [96, 112], k: [126, 112], a: [126, 154], k2: [82, 140], a2: [60, 154], pd: 12 },
  },
  legcurl: {
    attrezzo: (q) => Rt(28, 104, 124, 9, PAD) + Ln([40, 113], [40, 156], 6, MAC) + Ln([140, 113], [140, 156], 6, MAC) + Cr(q.a, 7, PAD),
    A: { h: [44, 94], s: [62, 98], e: [52, 110], w: [40, 104], hp: [112, 100], k: [146, 100], a: [178, 102], pd: 0, pdy: 10 },
    B: { h: [44, 94], s: [62, 98], e: [52, 110], w: [40, 104], hp: [112, 100], k: [146, 100], a: [150, 68], pd: 10, pdy: 4 },
  },
  legext: {
    attrezzo: (q) => Rt(54, 60, 10, 54, PAD) + Rt(56, 110, 54, 9, PAD) + Ln([82, 119], [82, 156], 6, MAC) + Cr(q.a, 7, PAD),
    A: { h: [78, 40], s: [76, 62], e: [84, 92], w: [100, 108], hp: [76, 106], k: [112, 108], a: [116, 146] },
    B: { h: [78, 40], s: [76, 62], e: [84, 92], w: [100, 108], hp: [76, 106], k: [112, 108], a: [152, 102], pd: 4, pdy: -10 },
  },
  polpacci: {
    attrezzo: () => Rt(82, 148, 44, 8, MAC, 2),
    A: sposta(in_piedi, -6),
    B: { ...sposta(in_piedi, -16), pd: 10, pdy: 8 },
  },
  hipthrust: {
    attrezzo: (q) => Rt(18, 94, 40, 10, PAD) + Ln([30, 104], [30, 156], 6, MAC) + disco([q.hp[0], q.hp[1] - 12]),
    A: { h: [34, 86], s: [50, 96], e: [72, 118], w: [90, 120], hp: [90, 134], k: [124, 112], a: [130, 154] },
    B: { h: [34, 86], s: [50, 96], e: [72, 96], w: [90, 88], hp: [92, 100], k: [128, 104], a: [130, 154] },
  },
  plank: {
    A: { h: [152, 120], s: [134, 128], e: [136, 152], w: [158, 152], hp: [84, 134], k: [56, 142], a: [30, 150], pd: -2, pdy: 6 },
  },
  crunch: {
    A: { h: [44, 140], s: [64, 144], e: [84, 136], w: [74, 130], hp: [110, 148], k: [136, 122], a: [156, 152] },
    B: { h: [62, 110], s: [76, 124], e: [94, 120], w: [82, 112], hp: [110, 148], k: [136, 122], a: [156, 152] },
  },

  stepUp: {
    attrezzo: (q) => Rt(112, 132, 58, 24, MAC, 3) + manubrio(q.w),
    A: { h: [97, 36], s: [96, 58], e: [92, 84], w: [90, 108], hp: [94, 104], k: [120, 100], a: [130, 132], k2: [94, 130], a2: [92, 154] },
    B: { h: [131, 20], s: [131, 42], e: [127, 66], w: [125, 90], hp: [131, 86], k: [133, 110], a: [134, 132], k2: [122, 112], a2: [110, 128], pd: 10 },
  },
  chestInclinata: {
    attrezzo: (q) => Ln([54, 50], [66, 118], 10, PAD) + Rt(50, 116, 46, 9, PAD) + Ln([60, 125], [60, 156], 6, MAC) + Ln([152, 20], [152, 156], 8, MAC) + Ln([152, 34], q.w, 5, MAC) + maniglia(q.w),
    A: { h: [62, 44], s: [66, 66], e: [56, 86], w: [86, 70], hp: [76, 112], k: [112, 112], a: [116, 152] },
    B: { h: [62, 44], s: [66, 66], e: [92, 54], w: [116, 38], hp: [76, 112], k: [112, 112], a: [116, 152] },
  },
  piegamenti: {
    A: { h: [158, 96], s: [140, 104], e: [142, 128], w: [144, 152], hp: [90, 120], k: [60, 136], a: [32, 150], pd: -2, pdy: 6 },
    B: { h: [158, 128], s: [140, 134], e: [124, 134], w: [144, 152], hp: [90, 140], k: [60, 145], a: [32, 150], pd: -2, pdy: 6 },
  },
  legRaise: {
    attrezzo: () => Ln([50, 20], [170, 20], 6, MAC) + Ln([50, 20], [50, 156], 6, MAC) + Ln([170, 20], [170, 156], 6, MAC),
    A: { h: [106, 46], s: [104, 66], e: [106, 44], w: [108, 22], hp: [102, 110], k: [104, 134], a: [102, 150] },
    B: { h: [100, 46], s: [100, 66], e: [104, 44], w: [108, 22], hp: [100, 110], k: [126, 106], a: [150, 104], pd: 2, pdy: -10 },
  },
  clamshell: {
    attrezzo: (q) => (q.k2 ? Ln([q.k[0] - 6, q.k[1] + 2], [q.k2[0] - 6, q.k2[1]], 3, PAD) : ''),
    A: { h: [36, 134], s: [56, 140], e: [44, 152], w: [30, 140], hp: [100, 142], k: [124, 140], a: [102, 146], k2: [126, 150], a2: [102, 153], pd: -10, pdy: 2 },
    B: { h: [36, 134], s: [56, 140], e: [44, 152], w: [30, 140], hp: [100, 142], k: [120, 116], a: [102, 144], k2: [126, 150], a2: [102, 153], pd: -10, pdy: 2 },
  },
  camminataLaterale: {
    attrezzo: (q) => (q.k2 ? Ln([q.k2[0], q.k2[1] + 6], [q.k[0], q.k[1] + 6], 3, PAD) : ''),
    A: { h: [100, 42], s: [100, 64], e: [112, 86], w: [116, 102], e2: [88, 86], w2: [84, 102], hp: [100, 108], k: [108, 130], a: [110, 154], k2: [92, 130], a2: [90, 154], pd: 8, pdy: 0 },
    B: { h: [100, 42], s: [100, 64], e: [112, 86], w: [116, 102], e2: [88, 86], w2: [84, 102], hp: [100, 108], k: [122, 130], a: [132, 154], k2: [84, 130], a2: [80, 154], pd: 8, pdy: 0 },
  },
  plankLaterale: {
    A: { h: [150, 88], s: [134, 104], e: [136, 150], w: [156, 152], e2: [116, 112], w2: [100, 124], hp: [88, 126], k: [58, 138], a: [30, 150], pd: -2, pdy: 6 },
  },
  ponteGlutei: {
    A: { h: [36, 146], s: [54, 148], e: [70, 152], w: [92, 152], hp: [92, 146], k: [124, 116], a: [132, 154] },
    B: { h: [36, 146], s: [54, 148], e: [70, 152], w: [92, 152], hp: [96, 116], k: [128, 108], a: [132, 154] },
  },
  legCurlSeduto: {
    attrezzo: (q) => Rt(54, 60, 10, 54, PAD) + Rt(56, 110, 54, 9, PAD) + Ln([82, 119], [82, 156], 6, MAC) + Rt(92, 96, 26, 8, PAD) + Cr([q.a[0], q.a[1] + 8], 7, PAD),
    A: { h: [78, 40], s: [76, 62], e: [86, 88], w: [100, 104], hp: [76, 106], k: [112, 108], a: [150, 106], pd: 4, pdy: -10 },
    B: { h: [78, 40], s: [76, 62], e: [86, 88], w: [100, 104], hp: [76, 106], k: [112, 108], a: [106, 144] },
  },
  pallaMedica: {
    attrezzo: (q) => Cr([q.w[0], q.w[1] + (q.w[1] > 100 ? 4 : -6)], 11, MAC),
    A: con(in_piedi, { e: [106, 40], w: [104, 24], e2: [94, 40], w2: [96, 24] }),
    B: { h: [124, 70], s: [114, 86], e: [124, 112], w: [130, 136], e2: [118, 112], w2: [126, 136], hp: [84, 112], k: [108, 128], a: [96, 154], k2: [104, 130], a2: [92, 154] },
  },
  frenchPress: {
    attrezzo: (q) => Rt(70, 122, 50, 9, PAD) + Ln([90, 131], [90, 156], 6, MAC) + manubrio(q.w),
    A: { h: [97, 50], s: [96, 72], e: [110, 32], w: [80, 36], hp: [96, 118], k: [126, 118], a: [130, 154] },
    B: { h: [97, 50], s: [96, 72], e: [102, 44], w: [106, 16], hp: [96, 118], k: [126, 118], a: [130, 154] },
  },

  /* ---------- riscaldamento, stretching e mobilità ---------- */
  appeso: {
    attrezzo: () => Ln([50, 20], [170, 20], 6, MAC) + Ln([50, 20], [50, 156], 6, MAC) + Ln([170, 20], [170, 156], 6, MAC),
    A: { h: [106, 46], s: [104, 66], e: [106, 44], w: [108, 22], hp: [102, 112], k: [104, 136], a: [102, 152], pd: 4, pdy: 4 },
  },
  pettoMuro: { attrezzo: () => muro(150), A: con(in_piedi, { h: [96, 36], s: [98, 58], e: [122, 58], w: [146, 56] }) },
  spallaIncrociata: { A: con(in_piedi, { e: [116, 66], w: [86, 62], e2: [112, 84], w2: [112, 66] }) },
  tricipiteTesta: { A: con(in_piedi, { e: [106, 16], w: [90, 44], e2: [118, 34], w2: [108, 18] }) },
  laterale: { A: { h: [116, 40], s: [110, 60], e: [128, 30], w: [144, 14], e2: [96, 82], w2: [92, 102], hp: [98, 104], k: [104, 130], a: [92, 154], k2: [94, 130], a2: [108, 154] } },
  ginocchiaPetto: { A: con(in_piedi, { k: [120, 84], a: [112, 112], e: [112, 72], w: [120, 86], k2: [100, 130], a2: [100, 154] }) },
  calciata: { A: con(in_piedi, { k: [102, 128], a: [78, 108], pd: -2, pdy: 10, e: [112, 74], w: [122, 62], e2: [88, 80], w2: [80, 96], k2: [100, 130], a2: [100, 154] }) },
  slanci: {
    attrezzo: () => muro(52),
    A: con(in_piedi, { e: [80, 66], w: [64, 70], k: [124, 120], a: [148, 134], k2: [98, 130], a2: [98, 154] }),
  },
  affondoCamminato: { A: { h: [98, 44], s: [96, 66], e: [110, 88], w: [100, 106], hp: [96, 112], k: [126, 112], a: [126, 154], k2: [82, 140], a2: [60, 154], pd: 12 } },
  skip: { A: con(in_piedi, { k: [122, 86], a: [118, 116], e: [86, 74], w: [80, 54], e2: [114, 80], w2: [126, 66], k2: [100, 130], a2: [100, 152] }) },
  cerchiAnche: { A: con(in_piedi, { hp: [94, 104], k: [98, 130], e: [114, 82], w: [100, 100] }) },
  braccia: { A: con(in_piedi, { e: [104, 36], w: [108, 14], e2: [86, 80], w2: [76, 98] }) },
  puntePiedi: { A: { ...sposta(in_piedi, -10), pd: 10, pdy: 8 } },
  quadricipite: { A: con(in_piedi, { k: [100, 128], a: [84, 104], pd: -2, pdy: -10, e: [92, 84], w: [84, 104], e2: [118, 66], w2: [136, 60], k2: [100, 130], a2: [100, 154] }) },
  polpaccioMuro: {
    attrezzo: () => muro(158),
    A: { h: [132, 48], s: [120, 64], e: [140, 62], w: [156, 58], hp: [96, 104], k: [128, 126], a: [132, 154], k2: [76, 130], a2: [58, 154] },
  },
  femoraliSeduto: { A: { h: [124, 112], s: [104, 118], e: [124, 132], w: [142, 144], hp: [70, 146], k: [110, 148], a: [146, 150], pd: 0, pdy: -10 } },
  flessori: { A: { h: [98, 50], s: [96, 72], e: [108, 98], w: [124, 114], hp: [96, 118], k: [128, 120], a: [128, 154], k2: [80, 152], a2: [50, 152], pd: 12 } },
  figura4: { A: { h: [36, 140], s: [56, 146], e: [90, 130], w: [118, 120], hp: [100, 148], k: [130, 108], a: [126, 124], k2: [126, 124], a2: [146, 152], pd: 0, pdy: -10 } },
  farfalla: { A: { h: [92, 74], s: [90, 96], e: [96, 120], w: [106, 144], hp: [90, 142], k: [126, 128], a: [106, 148] } },
  bambino: { A: { h: [126, 136], s: [110, 128], e: [136, 146], w: [160, 150], hp: [66, 134], k: [100, 150], a: [62, 152], pd: -8 } },
  gattoMucca: { A: { h: [142, 98], s: [126, 104], e: [126, 128], w: [128, 152], hp: [76, 104], k: [78, 150], a: [50, 152], pd: -8 } },
  cavigliaMuro: {
    attrezzo: () => muro(158),
    A: { h: [112, 52], s: [108, 72], e: [134, 72], w: [154, 70], hp: [106, 118], k: [144, 118], a: [128, 154], k2: [92, 152], a2: [64, 152], pd: 12 },
  },
  toraciche: { A: { h: [44, 138], s: [64, 142], e: [66, 116], w: [60, 92], e2: [86, 148], w2: [108, 150], hp: [104, 146], k: [126, 128], a: [110, 150] } },
  caneGiu: { A: { h: [134, 122], s: [128, 108], e: [140, 130], w: [152, 152], hp: [96, 64], k: [78, 108], a: [62, 150] } },
  squatProfondo: { A: { h: [108, 74], s: [100, 94], e: [122, 116], w: [116, 102], hp: [86, 138], k: [118, 122], a: [102, 154] } },
  ponte: { A: { h: [36, 146], s: [54, 148], e: [70, 152], w: [92, 152], hp: [96, 116], k: [128, 108], a: [132, 154] } },
  ponteUnaGamba: { A: { h: [36, 146], s: [54, 148], e: [70, 152], w: [92, 152], hp: [96, 116], k: [128, 108], a: [132, 154], k2: [126, 96], a2: [158, 86], pd: 10 } },
  grandeAllungamento: {
    A: { h: [134, 66], s: [120, 80], e: [122, 56], w: [124, 30], e2: [126, 116], w2: [128, 150], hp: [100, 120], k: [132, 118], a: [134, 154], k2: [74, 138], a2: [46, 154] },
  },
  piccione: { A: { h: [100, 70], s: [98, 92], e: [106, 116], w: [112, 142], hp: [96, 136], k: [126, 146], a: [100, 152], k2: [64, 148], a2: [30, 152], pd: -6 } },
}

/** Quali parti del corpo si colorano per ogni muscolo. */
const PARTI: Record<string, string[]> = {
  torso: ['petto', 'dorsali', 'schiena', 'addominali', 'lombari'],
  upper: ['bicipiti', 'tricipiti'],
  fore: ['avambracci'],
  thigh: ['quadricipiti', 'femorali', 'adduttori', 'flessori dell’anca'],
  shin: ['polpacci'],
  delt: ['spalle'],
  glu: ['glutei'],
}

export interface MuscoliFigura {
  principali: string[]
  secondari: string[]
}

function persona(q: Posa, m: MuscoliFigura) {
  const col = (k: string) => (PARTI[k].some((x) => m.principali.includes(x)) ? ROSSO : PARTI[k].some((x) => m.secondari.includes(x)) ? ROSA : 'var(--fig)')
  const dietro: [string, Punto, Punto, number][] = []
  if (q.k2 && q.a2) dietro.push(['thigh', q.hp, q.k2, 15], ['shin', q.k2, q.a2, 11])
  if (q.e2 && q.w2) dietro.push(['upper', q.s, q.e2, 11], ['fore', q.e2, q.w2, 9])
  const avanti: [string, Punto, Punto, number][] = [
    ['thigh', q.hp, q.k, 16],
    ['shin', q.k, q.a, 12],
    ['torso', q.hp, q.s, 27],
    ['upper', q.s, q.e, 12],
    ['fore', q.e, q.w, 10],
  ]
  const piede = (a: Punto) => Ln(a, [a[0] + (q.pd ?? 12), a[1] + (q.pdy ?? 0)], 8, FOL)
  const traccia = (segmenti: typeof avanti, colore: (k: string) => string) =>
    segmenti.map(([, x, y, w]) => Ln(x, y, w + 4, FOL)).join('') + segmenti.map(([k, x, y, w]) => Ln(x, y, w, colore(k))).join('')
  return (
    (q.a2 ? piede(q.a2) : '') +
    traccia(dietro, (k) => (col(k) === 'var(--fig)' ? 'var(--fig2)' : col(k))) +
    piede(q.a) +
    traccia(avanti, col) +
    (col('glu') !== 'var(--fig)' ? Cr(q.hp, 9, col('glu')) : '') +
    `<circle cx="${q.s[0]}" cy="${q.s[1]}" r="8" fill="${col('delt')}" stroke="${FOL}" stroke-width="2"/>` +
    `<circle cx="${q.h[0]}" cy="${q.h[1]}" r="12" fill="var(--fig)" stroke="${FOL}" stroke-width="2"/>`
  )
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** La figura in SVG (testo), per la posizione A o B. Senza modello: una sagoma generica. */
export function svgFigura(modello: string | undefined, posizione: 'A' | 'B', muscoli: MuscoliFigura, etichetta: string, sfondo = 'var(--fig-sfondo)'): string {
  const m = (modello && MODELLI[modello]) || MODELLI.curl
  const q = posizione === 'B' && m.B ? m.B : m.A
  const pav = Rt(8, 156, 184, 7, 'var(--s3)', 3)
  return `<svg viewBox="0 0 200 170" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(etichetta)}"><rect width="200" height="170" fill="${sfondo}"/>${pav}${m.attrezzo?.(q) ?? ''}${persona(q, muscoli)}</svg>`
}

export const haDuePosizioni = (modello: string | undefined) => !!(modello && MODELLI[modello]?.B)

/* ---------- mappa dei muscoli: davanti e dietro ---------- */
const MUSC: Record<string, [number, number, number, number][]> = {
  spalle: [[38, 50, 8, 7], [82, 50, 8, 7], [158, 50, 8, 7], [202, 50, 8, 7]],
  petto: [[50, 60, 10, 8], [70, 60, 10, 8]],
  addominali: [[60, 86, 8, 16]],
  bicipiti: [[33, 74, 5, 10], [87, 74, 5, 10]],
  avambracci: [[29, 100, 4.5, 12], [91, 100, 4.5, 12], [149, 100, 4.5, 12], [211, 100, 4.5, 12]],
  'flessori dell’anca': [[52, 114, 6, 6], [68, 114, 6, 6]],
  adduttori: [[56, 130, 4, 10], [64, 130, 4, 10]],
  quadricipiti: [[51, 142, 8, 20], [69, 142, 8, 20]],
  polpacci: [[51, 182, 5, 12], [69, 182, 5, 12], [171, 182, 6, 12], [189, 182, 6, 12]],
  schiena: [[180, 54, 14, 8]],
  dorsali: [[168, 78, 9, 15], [192, 78, 9, 15]],
  lombari: [[180, 100, 7, 8]],
  tricipiti: [[153, 74, 5, 10], [207, 74, 5, 10]],
  glutei: [[172, 120, 9, 8], [188, 120, 9, 8]],
  femorali: [[171, 146, 8, 17], [189, 146, 8, 17]],
}
export const MUSCOLI = Object.keys(MUSC)

const sagoma = (x: number) =>
  `<circle cx="${x}" cy="20" r="11" fill="var(--fig-corpo)"/>${Rt(x - 21, 40, 42, 76, 'var(--fig-corpo)', 12)}${Ln([x - 22, 48], [x - 32, 112], 12, 'var(--fig-corpo)')}${Ln([x + 22, 48], [x + 32, 112], 12, 'var(--fig-corpo)')}${Ln([x - 9, 112], [x - 10, 198], 16, 'var(--fig-corpo)')}${Ln([x + 9, 112], [x + 10, 198], 16, 'var(--fig-corpo)')}`

export function svgMappa(m: MuscoliFigura): string {
  const c = (x: string) => (m.principali.includes(x) ? ROSSO : m.secondari.includes(x) ? ROSA : 'var(--fig-musc)')
  const el = Object.entries(MUSC)
    .map(([x, l]) => l.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c(x)}"/>`).join(''))
    .join('')
  return `<svg viewBox="0 0 240 222" role="img" aria-label="${esc(`Muscoli che lavorano: ${[...m.principali, ...m.secondari].join(', ')}`)}">${sagoma(60)}${sagoma(180)}${el}<text x="60" y="218" text-anchor="middle">Davanti</text><text x="180" y="218" text-anchor="middle">Dietro</text></svg>`
}
