/**
 * Il corpo disegnato a tratto, come i disegni della palestra ma fatto dal codice dell'app:
 * contorni bianchi, segni dei muscoli, pantaloncini, e in rosso i muscoli che lavorano.
 * Ogni posa è una lista di angoli (0 = destra, 90 = giù, -90 = su, 180 = sinistra): le misure del corpo
 * restano sempre le stesse e l'appoggio a terra si calcola da solo. Di lato la persona guarda a destra.
 */
import type { MuscoliFigura } from './figure'

type V = [number, number]
/** Braccio: omero, avambraccio, mano. Gamba: coscia, stinco, piede. */
type Arto = [number, number, number?]

interface PosaCorpo {
  /** Dal bacino alle spalle. */
  t: number
  /** Quanto si incurva la schiena: verso la pancia (+) o verso il dorso (-). */
  c?: number
  /** Dove punta la cima della testa (se manca, segue il busto). */
  testa?: number
  b?: Arto
  g?: Arto
  /** Il braccio e la gamba lontani (di fronte: quelli a sinistra nel disegno). */
  b2?: Arto
  g2?: Arto
}

interface Scena {
  A?: PosaCorpo
  B: PosaCorpo
  /** Visto di fronte invece che di lato. */
  fronte?: boolean
  /** Le braccia passano dietro al corpo. */
  bracciaDietro?: boolean
  testaSopra?: boolean
  /** I muscoli si colorano solo da questo lato (di lato: sempre il più vicino). */
  solo?: 1 | -1
  /** Il punto che resta fermo tra le due pose. */
  fermo?: 'a' | 'a2' | 'w' | 'w2' | 'hp' | 'k2'
  /** Muro a destra (1) o a sinistra (-1), dove arriva la parte più sporgente. */
  muro?: 1 | -1
  tappeto?: boolean
  sbarra?: boolean
  kettlebell?: boolean
  elastico?: boolean
  /** L'elastico tra le due mani. */
  elasticoMani?: boolean
  /** Il cavo che arriva da destra, all'altezza del viso. */
  cavo?: boolean
  /** Il rullo a terra, sotto a questo punto: tra due articolazioni, a che frazione nella posa A e nella B. */
  rullo?: [string, string, number, number]
  /** La gamba lontana sta su un gradino: il punto fermo resta in alto. */
  gradino?: boolean
  dallAlto?: boolean
  /** Un giro tratteggiato attorno a una spalla o al bacino. */
  giro?: 'spalle' | 'bacino'
}

const IN_PIEDI: PosaCorpo = { t: -90, b: [96, 84], g: [90, 90, 0] }

export const SCENE: Record<string, Scena> = {
  braccia: { fronte: true, giro: 'spalle', A: { t: -90, b: [-62, -66], b2: [-118, -114], g: [84, 88], g2: [96, 92] }, B: { t: -90, b: [28, 24], b2: [152, 156], g: [84, 88], g2: [96, 92] } },
  cerchiAnche: { fronte: true, giro: 'bacino', A: { t: -82, b: [48, 146], b2: [128, 34], g: [90, 92], g2: [104, 100] }, B: { t: -98, b: [52, 146], b2: [132, 34], g: [76, 80], g2: [90, 88] } },
  ginocchiaPetto: { fermo: 'a2', A: { t: -90, b: [105, 70], b2: [80, 50], g: [84, 96, 6], g2: [90, 90, 0] }, B: { t: -90, b: [60, 12], b2: [64, 4], g: [-36, 78, 20], g2: [90, 90, 34] } },
  calciata: { fermo: 'a2', A: { t: -86, b: [75, -10], b2: [120, 60], g: [82, 122, 40], g2: [88, 92, 4] }, B: { t: -84, b: [135, 60], b2: [55, -50], g: [88, 208, 150], g2: [88, 92, 4] } },
  puntePiedi: { A: IN_PIEDI, B: { ...IN_PIEDI, g: [90, 90, 48] } },
  slanci: { fermo: 'a2', muro: -1, A: { t: -90, b: [172, 184], b2: [80, 60], g: [112, 128, 50], g2: [90, 90, 0] }, B: { t: -90, b: [172, 184], b2: [110, 80], g: [22, 14, -62], g2: [90, 90, 0] } },
  affondoCamminato: { A: { t: -90, b: [115, 70], b2: [70, 30], g: [68, 96, 0], g2: [110, 112, 34] }, B: { t: -90, b: [120, 60], b2: [55, -20], g: [6, 92, 0], g2: [112, 172, 74] } },
  skip: { fermo: 'a2', A: { t: -88, b: [80, 0], b2: [115, 60], g: [58, 116, 36], g2: [90, 90, 0] }, B: { t: -86, b: [135, 55], b2: [50, -55], g: [-2, 98, 14], g2: [90, 90, 24] } },

  quadricipite: { fermo: 'a2', muro: 1, B: { t: -90, b: [121, 106], b2: [4, -8], g: [95, 236, 190], g2: [90, 90, 0] } },
  polpaccioMuro: { muro: 1, B: { t: -62, b: [14, -22], b2: [10, -24], g: [124, 122, 0], g2: [38, 102, 0] } },
  femoraliSeduto: { tappeto: true, fermo: 'hp', A: { t: -82, b: [58, 36], g: [0, 0, -86] }, B: { t: -40, c: -5, testa: -26, b: [32, 12], g: [0, 0, -86] } },
  flessori: { tappeto: true, fermo: 'a2', A: { t: -88, b: [118, 50], b2: [62, 26], g: [92, 178, 180], g2: [2, 80, 0] }, B: { t: -96, b: [122, 48], b2: [66, 30], g: [124, 178, 180], g2: [4, 100, 0] } },
  bambino: { tappeto: true, testaSopra: true, B: { t: 4, c: -9, testa: 24, b: [22, 4], g: [22, 178, 180] } },
  figura4: { tappeto: true, B: { t: 180, testa: 188, b: [-38, -14], g: [-52, 194, 110], g2: [-98, -4, -90] } },
  farfalla: { fronte: true, tappeto: true, B: { t: -90, b: [76, 116], b2: [104, 64], g: [12, 160], g2: [168, 20] } },
  piccione: { tappeto: true, B: { t: -76, b: [78, 84, 0], g: [14, 176, 184], g2: [166, 176, 180] } },

  appeso: { fronte: true, sbarra: true, B: { t: -90, b: [-70, -84], b2: [-110, -96], g: [88, 90], g2: [92, 90] } },
  pettoMuro: { fronte: true, solo: -1, muro: -1, B: { t: -90, testa: -86, b: [84, 96], b2: [180, 180], g: [84, 88], g2: [96, 92] } },
  bicipitiMuro: { fronte: true, solo: -1, muro: -1, B: { t: -90, testa: -86, b: [84, 96], b2: [150, 154], g: [84, 88], g2: [96, 92] } },
  spallaIncrociata: { fronte: true, solo: 1, B: { t: -90, b: [172, 180], b2: [66, -84], g: [84, 88], g2: [96, 92] } },
  tricipiteTesta: { fronte: true, solo: 1, bracciaDietro: true, B: { t: -90, b: [-74, 128], b2: [-70, -4], g: [84, 88], g2: [96, 92] } },
  laterale: { fronte: true, bracciaDietro: true, B: { t: -74, c: 6, testa: -58, b: [70, 118], b2: [-74, -42], g: [101, 100], g2: [79, 80] } },

  gattoMucca: { tappeto: true, A: { t: -5, c: 7, testa: -48, b: [92, 88, 0], g: [90, 180, 180] }, B: { t: -5, c: -11, testa: 62, b: [88, 92, 0], g: [90, 180, 180] } },
  cavigliaMuro: { muro: 1, tappeto: true, A: { t: -88, b: [30, 0], g: [4, 88, 0], g2: [96, 178, 180] }, B: { t: -86, b: [14, -8], g: [14, 118, 0], g2: [102, 178, 180] } },
  ponte: { tappeto: true, A: { t: 180, testa: 184, b: [12, 2], g: [-50, 80, 0] }, B: { t: 149, testa: 180, b: [10, 0], g: [-12, 92, 0] } },
  toraciche: { dallAlto: true, fermo: 'hp', A: { t: 0, b: [88, 88], b2: [94, 92], g: [96, 186, 130] }, B: { t: 0, testa: -14, b: [-84, -92], b2: [94, 92], g: [96, 186, 130] } },
  caneGiu: { tappeto: true, B: { t: 46, testa: 66, b: [48, 50, 0], g: [118, 116, 0] } },
  squatProfondo: { B: { t: -66, b: [72, -36], g: [-20, 114, 0] } },
  ponteUnaGamba: { tappeto: true, fermo: 'a2', A: { t: 180, testa: 184, b: [12, 2], g: [-50, -36, -110], g2: [-50, 80, 0] }, B: { t: 149, testa: 180, b: [10, 0], g: [-24, -24, -100], g2: [-12, 92, 0] } },
  grandeAllungamento: { fermo: 'a2', A: { t: -8, testa: -14, b: [96, 92, 0], b2: [90, 92, 0], g: [148, 160, 76], g2: [6, 94, 0] }, B: { t: -8, testa: -40, b: [-88, -90], b2: [90, 92, 0], g: [148, 160, 76], g2: [6, 94, 0] } },

  /* prima della corsa e prima dei pesi */
  slanciLaterali: { fronte: true, fermo: 'a2', A: { t: -90, b: [70, 110], b2: [110, 70], g: [104, 102], g2: [93, 90] }, B: { t: -93, b: [40, 20], b2: [140, 160], g: [42, 40], g2: [93, 90] } },
  affondoDietro: { fermo: 'a2', A: { t: -90, b: [100, 60], b2: [84, 50], g: [92, 90, 0], g2: [88, 90, 0] }, B: { t: -84, b: [-84, -88], b2: [-80, -84], g: [112, 172, 74], g2: [6, 92, 0] } },
  marcia: { fermo: 'a2', A: { t: -88, b: [60, -40], b2: [125, 70], g: [90, 92, 0], g2: [90, 90, 0] }, B: { t: -88, b: [125, 70], b2: [60, -40], g: [0, 96, 6], g2: [90, 90, 30] } },
  piegamentiScapole: { tappeto: true, fermo: 'w', A: { t: -14, c: -4, testa: -10, b: [90, 90, 0], g: [164, 162, 82] }, B: { t: -17, c: 6, testa: 4, b: [90, 90, 0], g: [161, 160, 82] } },
  torsioneQuadrupedia: { tappeto: true, fermo: 'hp', A: { t: -5, testa: 20, b: [110, -30], b2: [90, 90, 0], g: [90, 180, 180] }, B: { t: -12, testa: -40, b: [-112, 14], b2: [90, 90, 0], g: [90, 180, 180] } },
  squatAlto: { A: { t: -90, b: [-82, -86], g: [88, 92, 0] }, B: { t: -62, testa: -70, b: [-62, -66], g: [-4, 110, 0] } },
  cerniera: { A: { t: -90, b: [60, 200], b2: [60, 200], g: [88, 92, 0] }, B: { t: -28, testa: -18, b: [110, 262], b2: [110, 262], g: [74, 98, 0] } },
  sospensioneAttiva: { fronte: true, sbarra: true, A: { t: -90, b: [-74, -84], b2: [-106, -96], g: [88, 90], g2: [92, 90] }, B: { t: -90, b: [-50, -76], b2: [-130, -104], g: [88, 90], g2: [92, 90] } },
  /* mobilità */
  scivolamentiMuro: { fronte: true, A: { t: -90, b: [12, -84], b2: [168, -96], g: [84, 88], g2: [96, 92] }, B: { t: -90, b: [-58, -72], b2: [-122, -108], g: [84, 88], g2: [96, 92] } },
  mentoDietro: { muro: -1, A: { t: -90, testa: -52, b: [92, 86], g: [88, 91, 0] }, B: { t: -90, testa: -94, b: [92, 86], g: [88, 91, 0] } },
  bastoneSopra: { fronte: true, elasticoMani: true, A: { t: -90, b: [62, 66], b2: [118, 114], g: [84, 88], g2: [96, 92] }, B: { t: -90, b: [-56, -60], b2: [-124, -120], g: [84, 88], g2: [96, 92] } },
  scalaMuro: { muro: 1, A: { t: -90, b: [50, -75], b2: [92, 84], g: [88, 91, 0] }, B: { t: -90, b: [-62, -66], b2: [92, 84], g: [88, 91, 0] } },
  gambaTesa: { tappeto: true, fermo: 'hp', A: { t: 180, testa: 186, b: [24, 4], g: [0, 0, -86], g2: [-50, 80, 0] }, B: { t: 180, testa: 186, b: [24, 4], g: [-40, -40, -126], g2: [-50, 80, 0] } },
  cerchioAnca: { fronte: true, fermo: 'a2', A: { t: -90, b: [48, 146], b2: [150, 120], g: [70, 96], g2: [92, 90] }, B: { t: -93, b: [48, 146], b2: [150, 120], g: [2, 96], g2: [92, 90] } },
  dondolio: { tappeto: true, fermo: 'w', A: { t: -5, testa: -12, b: [90, 90, 0], g: [88, 180, 180] }, B: { t: -2, testa: -6, b: [48, 44, 0], g: [44, 180, 180] } },
  estensioneToracica: { tappeto: true, fermo: 'hp', A: { t: 182, testa: 206, b: [-120, -30], g: [-50, 80, 0] }, B: { t: 176, c: 5, testa: 168, b: [196, 190], g: [-50, 80, 0] } },
  /* allungamenti */
  soleoMuro: { muro: 1, B: { t: -74, b: [6, -24], b2: [2, -26], g: [84, 126, 0], g2: [34, 110, 0] } },
  femoraliSupino: { tappeto: true, fermo: 'hp', A: { t: 180, testa: 186, b: [-50, -40], g: [-76, 40, -40], g2: [0, 0, -86] }, B: { t: 180, testa: 186, b: [-54, -44], g: [-88, -86, 2], g2: [0, 0, -86] } },
  cucciolo: { tappeto: true, testaSopra: true, B: { t: 32, c: -6, testa: 30, b: [12, 4, 0], g: [92, 180, 180] } },
  respiro: { tappeto: true, fermo: 'hp', A: { t: 180, testa: 186, b: [6, -22], g: [-88, 2, -88] }, B: { t: 180, c: -3, testa: 186, b: [0, -28], g: [-88, 2, -88] } },
  gambeMuro: { muro: 1, tappeto: true, B: { t: 180, testa: 186, b: [24, 4], g: [-84, -86, -170] } },
  /* rullo ed elastico */
  rulloSchiena: { tappeto: true, fermo: 'hp', rullo: ['hp', 's', 0.78, 0.78], A: { t: 207, testa: 222, b: [-110, 118], g: [-50, 80, 0] }, B: { t: 207, c: 4, testa: 186, b: [-130, 100], g: [-50, 80, 0] } },
  rulloCosce: { tappeto: true, fermo: 'hp', rullo: ['hp', 'k', 0.35, 0.82], A: { t: -6, testa: -2, b: [84, 6, 0], g: [180, 180, 130] }, B: { t: -6, testa: -14, b: [100, 6, 0], g: [180, 180, 130] } },
  rulloPolpacci: { tappeto: true, fermo: 'hp', rullo: ['k', 'a', 0.2, 0.58], A: { t: -114, testa: -94, b: [104, 92, 180], g: [-12, -6, -90] }, B: { t: -114, testa: -94, b: [104, 92, 180], g: [-12, -6, -110] } },
  elasticoDorsali: { cavo: true, B: { t: -28, testa: -14, b: [-24, -22], b2: [112, 70], g: [62, 100, 0], g2: [104, 106, 0] } },
  passiElastico: { fronte: true, elastico: true, fermo: 'a2', A: { t: -90, b: [48, 146], b2: [132, 34], g: [76, 92], g2: [104, 88] }, B: { t: -90, b: [48, 146], b2: [132, 34], g: [64, 82], g2: [112, 92] } },
  /* ginocchia, anche e postura: forza senza pesi */
  sediaMuro: { muro: -1, B: { t: -90, b: [70, 30], g: [4, 90, 0] } },
  gradino: { fermo: 'a2', gradino: true, A: { t: -88, b: [60, 10], g: [56, 80, 0], g2: [88, 91, 0] }, B: { t: -74, b: [30, 0], g: [62, 66, -16], g2: [28, 122, 0] } },
  alzateFianco: { fronte: true, solo: 1, tappeto: true, fermo: 'hp', A: { t: 180, b: [40, 60], b2: [176, 190], g: [2, 2], g2: [24, 150] }, B: { t: 180, b: [40, 60], b2: [176, 190], g: [-32, -32], g2: [24, 150] } },
  plankFianco: { fronte: true, solo: -1, tappeto: true, B: { t: 197, testa: 197, b: [-98, -98], b2: [90, 178], g: [15, 15], g2: [17, 17] } },
  polpacciPiegati: { muro: 1, A: { t: -84, b: [10, -20], g: [62, 116, 0] }, B: { t: -84, b: [10, -20], g: [62, 116, 46] } },
  punteSu: { muro: -1, A: { t: -96, b: [92, 86], g: [74, 74, 0] }, B: { t: -96, b: [92, 86], g: [74, 74, -30] } },
  cagnolino: { tappeto: true, fermo: 'k2', A: { t: -5, testa: 6, b: [90, 90, 0], b2: [90, 90, 0], g: [90, 180, 180], g2: [90, 180, 180] }, B: { t: -5, testa: 0, b: [90, 90, 0], b2: [-6, -4], g: [176, 178, 96], g2: [90, 180, 180] } },
  insettoMorto: { tappeto: true, fermo: 'hp', A: { t: 180, testa: 186, b: [-90, -90], b2: [-90, -90], g: [-90, 0, -90], g2: [-90, 0, -90] }, B: { t: 180, testa: 186, b: [-90, -90], b2: [196, 190], g: [-12, -6, -90], g2: [-90, 0, -90] } },
  braccioY: { tappeto: true, fermo: 'hp', A: { t: 0, testa: 8, b: [14, 2], g: [180, 180, 172] }, B: { t: -9, testa: -4, b: [-30, -32], g: [180, 180, 172] } },
  aperturaElastico: { fronte: true, elasticoMani: true, A: { t: -90, b: [88, 152], b2: [92, 28], g: [84, 88], g2: [96, 92] }, B: { t: -90, b: [84, 18], b2: [96, 162], g: [84, 88], g2: [96, 92] } },

  /* esercizi della palestra senza disegno */
  ginocchiaKettlebell: { tappeto: true, kettlebell: true, fermo: 'hp', A: { t: -126, testa: -108, b: [66, -50], g: [-14, -4, -74] }, B: { t: -112, testa: -94, b: [70, -48], g: [-62, 36, -40] } },
  russianTwist: { tappeto: true, kettlebell: true, fermo: 'hp', A: { t: -118, testa: -98, b: [40, -34], g: [-42, 48, -30] }, B: { t: -118, testa: -98, b: [92, 22], g: [-42, 48, -30] } },
  facePull: { cavo: true, A: { t: -93, b: [2, -4], g: [82, 94, 0], g2: [98, 92, 0] }, B: { t: -93, b: [172, -24], g: [82, 94, 0], g2: [98, 92, 0] } },
  clamshell: { fronte: true, solo: 1, tappeto: true, elastico: true, fermo: 'hp', A: { t: 180, b: [-30, 40], b2: [176, 190], g: [8, 160], g2: [12, 162] }, B: { t: 180, b: [-30, 40], b2: [176, 190], g: [-46, 122], g2: [12, 162] } },
}

/* ---------- misure ---------- */
const BUSTO = 50
const OMERO = 29
const AVAMBRACCIO = 25
const COSCIA = 43
const STINCO = 41

/** Mezze larghezze lungo l'arto: [punto, lato dietro, lato davanti]. */
type Profilo = [number, number, number][]
const P_COSCIA: Profilo = [[0, 11, 9], [0.25, 10.4, 10], [0.55, 8.2, 9.2], [0.85, 6, 7], [1, 5.6, 6.2]]
const P_STINCO: Profilo = [[0, 5.8, 5.6], [0.12, 6.8, 5.4], [0.3, 8.4, 5], [0.5, 7, 4.5], [0.78, 4.2, 3.7], [1, 3.8, 3.6]]
const P_OMERO: Profilo = [[-0.2, 4.5, 4.5], [0, 7.4, 7.2], [0.22, 7, 6.8], [0.45, 6, 5.6], [0.65, 5.4, 5.8], [1, 4.4, 4.4]]
const P_AVAMBRACCIO: Profilo = [[0, 4.6, 4.8], [0.28, 5.3, 5.4], [0.7, 3.8, 3.8], [1, 3, 3]]
const P_MANO: Profilo = [[0, 3, 3], [0.4, 4, 4], [0.8, 3.6, 3.6], [1, 1.6, 1.6]]
const P_BUSTO: Profilo = [[-0.24, 4.5, 3], [-0.14, 10, 7.5], [0, 12.6, 9.4], [0.18, 10.4, 9.6], [0.36, 9, 9.2], [0.6, 11.2, 12.8], [0.76, 12.8, 14], [0.92, 11.4, 11.6], [1.08, 7, 6.4]]
const P_FRONTE: Profilo = [[-0.22, 5, 5], [-0.12, 12, 12], [0, 14, 14], [0.18, 12.6, 12.6], [0.36, 11.6, 11.6], [0.6, 14.4, 14.4], [0.8, 17, 17], [0.94, 16.6, 16.6], [1.06, 10, 10], [1.16, 5.4, 5.4]]

const rad = (g: number) => (g * Math.PI) / 180
const verso = (g: number): V => [Math.cos(rad(g)), Math.sin(rad(g))]
const piu = (p: V, g: number, l: number): V => [p[0] + Math.cos(rad(g)) * l, p[1] + Math.sin(rad(g)) * l]
const n1 = (n: number) => Math.round(n * 10) / 10

/** Una curva morbida che passa per tutti i punti. */
function curva(p: V[], inizio = true): string {
  let d = `${inizio ? 'M' : 'L'}${n1(p[0][0])},${n1(p[0][1])}`
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]]
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)},${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)},${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])},${n1(c[1])}`
  }
  return d
}

/** Un pezzo del corpo: l'asse (anche curvo) e quanto è largo in ogni punto. `u` va da -1 (davanti) a 1 (dietro). */
interface Pezzo {
  punto: (t: number, u: number) => V
  dietro: V[]
  davanti: V[]
}
function pezzo(da: V, g: number, lungo: number, prof: Profilo, arco = 0, busto = false): Pezzo {
  const d = verso(g)
  // a destra di chi va da `da` in su: per gli arti è il dietro, per il busto (che sale) è il davanti
  const n: V = [-d[1], d[0]]
  const segno = busto ? -1 : 1
  const larghi = (t: number): [number, number] => {
    const i = prof.findIndex((x) => x[0] >= t)
    if (i <= 0) return i === 0 ? [prof[0][1], prof[0][2]] : [prof.at(-1)![1], prof.at(-1)![2]]
    const [a, b] = [prof[i - 1], prof[i]]
    const k = (t - a[0]) / (b[0] - a[0])
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
  }
  const punto = (t: number, u: number): V => {
    const [di, dv] = larghi(t)
    const o = (u > 0 ? di * u : dv * u) * segno
    const s = arco * 4 * Math.max(0, t) * Math.max(0, 1 - t)
    // la pendenza dell'arco gira anche i bordi
    const p = t > 0 && t < 1 ? (arco * 4 * (1 - 2 * t)) / lungo : 0
    return [da[0] + d[0] * (lungo * t - o * p) + n[0] * (o + s), da[1] + d[1] * (lungo * t - o * p) + n[1] * (o + s)]
  }
  return { punto, dietro: prof.map((x) => punto(x[0], 1)), davanti: prof.map((x) => punto(x[0], -1)) }
}

/** Un segno d'inchiostro: sottile alle punte, più spesso in mezzo. */
function segno(p: V[], largo = 1.5): string {
  const su: V[] = []
  const giu: V[] = []
  p.forEach((x, i) => {
    const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const w = (largo / 2) * Math.sin((Math.PI * i) / (p.length - 1))
    su.push([x[0] - ((b[1] - a[1]) / l) * w, x[1] + ((b[0] - a[0]) / l) * w])
    giu.unshift([x[0] + ((b[1] - a[1]) / l) * w, x[1] - ((b[0] - a[0]) / l) * w])
  })
  return `<path d="${curva(su)}${curva(giu, false)}Z" fill="var(--tratto)"/>`
}

const LINEA = 'fill="none" stroke="var(--tratto)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
const segni = (x: Pezzo, l: [number, number][][], largo?: number) => l.map((s) => segno(s.map(([t, u]) => x.punto(t, u)), largo)).join('')

/** La zona di un muscolo dentro a un pezzo: da t0 a t1, da u0 a u1. */
function muscolo(x: Pezzo, [t0, t1, u0, u1]: number[], colore: string): string {
  const m = (t0 + t1) / 2
  const q = (t1 - t0) * 0.28
  const p: V[] = [x.punto(t0, (u0 + u1) / 2), x.punto(m - q, u1), x.punto(m + q, u1), x.punto(t1, (u0 + u1) / 2), x.punto(m + q, u0), x.punto(m - q, u0)]
  return `<path d="${curva([p[5], ...p, p[0]]).replace(/^M[^C]*C\S+ \S+ /, 'M')}Z" fill="${colore}" opacity=".88"/>`
}

const riempi = (x: Pezzo, colore: string) => `<path d="${curva(x.dietro)}${curva([...x.davanti].reverse(), false)}Z" fill="${colore}"/>`
const bordi = (x: Pezzo) => `<path d="${curva(x.dietro)}${curva(x.davanti)}" ${LINEA}/>`
const cerchio = (p: V, r: number, attributi: string) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" ${attributi}/>`

/** Un disegno piccolo in coordinate sue, girato e spostato. */
function locale(p: V[], origine: V, g: number, specchio = 1): V[] {
  const [c, s] = verso(g)
  return p.map(([x, y]) => [origine[0] + x * specchio * c - y * s, origine[1] + x * specchio * s + y * c])
}
const chiusa = (p: V[], colore: string) => `<path d="${curva([...p, p[0]])}Z" fill="${colore}" stroke="var(--tratto)" stroke-width="2" stroke-linejoin="round"/>`

const TESTA: V[] = ([[-5.5, -3], [-8.6, -9], [-9.4, -16], [-7.6, -23], [-1.5, -26.6], [5, -25.6], [8.6, -20.5], [9, -13.5], [8.4, -7], [6, -1.6], [1.5, -1.8]] as V[]).map(([x, y]) => [x * 0.94, y * 0.88])
const TESTA_FRONTE: V[] = ([[0, -0.5], [-4.6, -2.4], [-7.6, -8], [-8.6, -15], [-7.4, -22], [0, -26.4], [7.4, -22], [8.6, -15], [7.6, -8], [4.6, -2.4]] as V[]).map(([x, y]) => [x * 0.94, y * 0.88])
const PIEDE: V[] = [[-3.6, -4.5], [-5.8, 1.5], [-5, 6], [3, 6.2], [9, 5.6], [15.5, 6.4], [18.6, 4.2], [15.5, 1], [8.5, -1.8], [3.6, -5]]
const PIEDE_FRONTE: V[] = [[-3.6, -3], [-4.4, 3], [-5.6, 7.5], [-1, 9.6], [5.6, 8.6], [5, 3], [3.6, -3]]

interface Tinte {
  arti: (parte: string) => [string, number[]][]
}
const ROSSO = '#e5353b'
const ROSA = '#f2888d'
/** Dove sta ogni muscolo: pezzo del corpo e zona [da, a, bordo davanti, bordo dietro]; il secondo elenco vale visto di fronte. */
const ZONE: Record<string, Record<string, number[][]>[]> = {
  spalle: [{ omero: [[-0.16, 0.34, -0.85, 0.85]] }],
  bicipiti: [{ omero: [[0.3, 0.95, -0.95, 0.1]] }],
  tricipiti: [{ omero: [[0.22, 0.92, -0.05, 0.95]] }],
  avambracci: [{ avambraccio: [[0.04, 0.72, -0.85, 0.85]] }],
  quadricipiti: [{ coscia: [[0.34, 0.97, -0.95, 0.15]] }],
  femorali: [{ coscia: [[0.3, 0.97, -0.1, 0.95]] }],
  adduttori: [{ coscia: [[0.12, 0.8, -0.2, 0.75]] }, { coscia: [[0.1, 0.9, -0.95, 0.1]] }],
  polpacci: [{ stinco: [[0.04, 0.62, -0.05, 0.95]] }],
  glutei: [{ busto: [[-0.12, 0.2, 0.1, 0.98]], coscia: [[-0.02, 0.3, 0.05, 0.98]] }, { coscia: [[-0.02, 0.36, 0.1, 0.98]] }],
  'flessori dell’anca': [{ coscia: [[-0.02, 0.4, -0.98, 0.1]], busto: [[-0.06, 0.16, -0.95, -0.2]] }, { coscia: [[0, 0.34, -0.7, 0.6]] }],
  addominali: [{ busto: [[0.14, 0.66, -0.96, -0.1]] }, { busto: [[0.12, 0.66, -0.6, 0.6]] }],
  petto: [{ busto: [[0.62, 0.96, -0.96, 0]] }, { busto: [[0.64, 0.95, -0.92, -0.06], [0.64, 0.95, 0.06, 0.92]] }],
  lombari: [{ busto: [[0.1, 0.46, 0.2, 0.96]] }],
  dorsali: [{ busto: [[0.36, 0.86, 0.15, 0.96]] }, { busto: [[0.34, 0.86, -0.98, -0.55], [0.34, 0.86, 0.55, 0.98]] }],
  schiena: [{ busto: [[0.52, 1.02, 0.1, 0.96]] }],
}

function tinte(m: MuscoliFigura, fronte: boolean): Tinte {
  return {
    arti: (parte) =>
      ([[m.secondari, ROSA], [m.principali, ROSSO]] as [string[], string][]).flatMap(([l, c]) => l.flatMap((x) => (((fronte ? ZONE[x]?.[1] : undefined) ?? ZONE[x]?.[0])?.[parte] ?? []).map((z): [string, number[]] => [c, z]))),
  }
}

interface Disegnato {
  svg: string
  punti: V[]
  /** Le articolazioni che servono agli attrezzi. */
  j: Record<string, V>
}

function disegna(q: PosaCorpo, sc: Scena, m: MuscoliFigura): Disegnato {
  const fronte = !!sc.fronte
  const colora = tinte(m, fronte)
  const punti: V[] = []
  const j: Record<string, V> = { hp: [0, 0] }
  const prendi = (x: Pezzo) => punti.push(...x.dietro, ...x.davanti)
  const zoneDi = (parte: string, lato: 0 | 1 | -1 = 0) => {
    if (lato && (fronte ? sc.solo && sc.solo !== lato : lato < 0)) return []
    // di fronte, negli arti, il bordo + è quello in fuori
    return colora.arti(parte).map(([c, z]): [string, number[]] => [c, fronte && lato > 0 ? [z[0], z[1], -z[3], -z[2]] : z])
  }
  const zone = (x: Pezzo, parte: string, lato: 0 | 1 | -1 = 0) => zoneDi(parte, lato).map(([c, z]) => muscolo(x, z, c)).join('')

  const busto = pezzo([0, 0], q.t, BUSTO, fronte ? P_FRONTE : P_BUSTO, q.c ?? 0, true)
  prendi(busto)

  /** `lato`: 1 a destra nel disegno, -1 a sinistra (di fronte); di lato 1 è il più vicino. */
  const gamba = ([a, b, p]: Arto, lato: 1 | -1) => {
    const pelle = !fronte && lato < 0 ? 'var(--pelle-2)' : 'var(--pelle)'
    const stoffa = !fronte && lato < 0 ? 'var(--stoffa-2)' : 'var(--stoffa)'
    const anca: V = fronte ? busto.punto(0, lato * -0.52) : [0, 0]
    const gin = piu(anca, a, COSCIA)
    const cav = piu(gin, b, STINCO)
    // di fronte il muscolo più pieno sta sempre in fuori
    const gira = (pr: Profilo): Profilo => (fronte && lato > 0 ? pr.map(([t, x, y]) => [t, y, x]) : pr)
    const co = pezzo(anca, a, COSCIA, gira(P_COSCIA))
    const st = pezzo(gin, b, STINCO, gira(P_STINCO))
    const pi = fronte ? locale(PIEDE_FRONTE, cav, b - 90, lato) : locale(PIEDE, cav, p ?? b - 90)
    prendi(co)
    prendi(st)
    punti.push(...pi)
    j[lato > 0 ? 'k' : 'k2'] = gin
    j[lato > 0 ? 'a' : 'a2'] = cav
    const corti = pezzo(anca, a, COSCIA, gira(P_COSCIA).filter(([t]) => t < 0.5).map(([t, x, y]): [number, number, number] => [t, x + 1, y + 1]).concat([[0.5, 10, 10.6]]))
    const s = fronte ? -lato : 1
    return (
      chiusa(pi, pelle) +
      (fronte ? '' : segno(locale([[4, 3.4], [9, 2.6], [14, 3.6]], cav, p ?? b - 90), 1.1)) +
      cerchio(gin, 6, LINEA) +
      riempi(st, pelle) + zone(st, 'stinco', lato) + bordi(st) +
      segni(st, [[[0.12, 0.3 * s], [0.3, 0.42 * s], [0.5, 0.2 * s], [0.62, 0.36 * s]], [[0.34, -0.45 * s], [0.55, -0.4 * s], [0.74, -0.5 * s]]]) +
      riempi(co, pelle) + zone(co, 'coscia', lato) + bordi(co) +
      cerchio(gin, 4.7, `fill="${pelle}"`) + cerchio(cav, 3.1, `fill="${pelle}"`) +
      segni(co, [[[0.56, -0.05 * s], [0.74, -0.3 * s], [0.9, -0.12 * s]], [[0.6, 0.45 * s], [0.75, 0.5 * s], [0.92, 0.3 * s]]]) +
      segno([co.punto(0.97, -0.62), piu(gin, b, 3.5), co.punto(0.97, 0.45)], 1.3) +
      riempi(corti, stoffa) + bordi(corti) + `<path d="${curva([corti.punto(0.5, -1), corti.punto(0.53, 0), corti.punto(0.5, 1)])}" ${LINEA}/>` +
      zoneDi('coscia', lato).map(([c, z]) => (z[0] < 0.5 ? muscolo(corti, [z[0], Math.min(0.49, z[1]), z[2], z[3]], c) : '')).join('') +
      segni(corti, [[[0.12, -0.5], [0.24, -0.1], [0.3, 0.3]], [[0.3, -0.6], [0.4, -0.3], [0.46, -0.35]]], 1.2)
    )
  }

  const braccio = ([a, b, h]: Arto, lato: 1 | -1) => {
    const pelle = !fronte && lato < 0 ? 'var(--pelle-2)' : 'var(--pelle)'
    const spalla: V = fronte ? busto.punto(0.9, lato * -0.92) : busto.punto(0.93, 0.05)
    const go = piu(spalla, a, OMERO)
    const po = piu(go, b, AVAMBRACCIO)
    const om = pezzo(spalla, a, OMERO, P_OMERO)
    const av = pezzo(go, b, AVAMBRACCIO, P_AVAMBRACCIO)
    const ma = pezzo(po, h ?? b, 10, P_MANO)
    ;[om, av, ma].forEach(prendi)
    j[lato > 0 ? 's' : 's2'] = spalla
    j[lato > 0 ? 'w' : 'w2'] = piu(po, h ?? b, 5)
    return (
      riempi(ma, pelle) + bordi(ma) + segni(ma, [[[0.35, -0.2], [0.6, -0.1], [0.9, -0.2]]], 1) +
      cerchio(go, 4.6, LINEA) +
      riempi(av, pelle) + zone(av, 'avambraccio', lato) + bordi(av) + segni(av, [[[0.08, -0.1], [0.32, 0.35], [0.62, 0.2]]], 1.3) +
      `<path d="${curva(om.dietro)}${curva([...om.davanti].reverse(), false)}Z" fill="${pelle}"/>` + zone(om, 'omero', lato) + bordi(om) +
      // il tondo della spalla: chiuso in cima
      `<path d="${curva([om.punto(-0.2, 1), om.punto(-0.29, 0), om.punto(-0.2, -1)])}" ${LINEA}/>` +
      cerchio(go, 3.5, `fill="${pelle}"`) + cerchio(po, 2.4, `fill="${pelle}"`) +
      segni(om, [[[0.12, 0.8], [0.34, 0.35], [0.4, -0.1], [0.2, -0.75]], [[0.46, 0.2], [0.66, 0.05], [0.88, 0.25]]], 1.4)
    )
  }

  const gambe2 = q.g2 ? gamba(q.g2, -1) : ''
  const braccia2 = q.b2 ? braccio(q.b2, -1) : ''
  const gambe = q.g ? gamba(q.g, 1) : ''
  const braccia = q.b ? braccio(q.b, 1) : ''

  // collo e testa
  const vt = q.testa ?? q.t
  const base = busto.punto(1, fronte ? 0 : -0.05)
  const nuca = piu(base, (q.t + vt) / 2, 7.5)
  const collo = pezzo(base, (Math.atan2(nuca[1] - base[1], nuca[0] - base[0]) * 180) / Math.PI, 7.5, [[-0.2, 6.4, 5.6], [0.5, 5.2, 5], [1.3, 5.4, 5]], 0, true)
  const capo = locale(fronte ? TESTA_FRONTE : TESTA, nuca, vt + 90)
  punti.push(...capo)
  const testa =
    riempi(collo, 'var(--pelle)') + bordi(collo) + segni(collo, [[[-0.1, -0.5], [0.5, 0.1], [1.1, 0.5]]], 1.1) +
    chiusa(capo, 'var(--pelle)') +
    (fronte ? segno(locale([[-5, -5.5], [0, -3.6], [5, -5.5]], nuca, vt + 90), 1) : segno(locale([[-3.4, -14.5], [-1, -16.4], [0.4, -13.6], [-1.8, -10.4]], nuca, vt + 90), 1.2) + segno(locale([[-1.6, -9], [2, -4.4], [6.4, -3.8]], nuca, vt + 90), 1.1))

  // il bacino coi pantaloncini, disegnato sopra al busto
  const vita = pezzo([0, 0], q.t, BUSTO, (fronte ? P_FRONTE : P_BUSTO).filter(([t]) => t <= 0.18).map(([t, x, y]): [number, number, number] => [t, x + 0.8, y + 0.8]), 0, true)
  const cintura = [vita.punto(0.18, -1), vita.punto(0.15, 0), vita.punto(0.18, 1)]
  const bacino = riempi(vita, 'var(--stoffa)') + bordi(vita) + `<path d="${curva([vita.punto(-0.24, 1), vita.punto(-0.27, 0), vita.punto(-0.24, -1)])}" ${LINEA}/>` + `<path d="${curva(cintura)}" ${LINEA}/>` + colora.arti('busto').filter(([, z]) => z[0] < 0.1).map(([c, z]) => muscolo(vita, [z[0], Math.min(0.17, z[1]), z[2], z[3]], c)).join('')
  const tronco =
    riempi(busto, 'var(--pelle)') + zone(busto, 'busto') + bordi(busto) +
    (fronte
      ? segni(busto, [
          [[0.98, -0.12], [0.96, -0.5], [1, -0.85]], [[0.98, 0.12], [0.96, 0.5], [1, 0.85]],
          [[0.8, -0.95], [0.66, -0.78], [0.63, -0.35], [0.68, -0.04]], [[0.8, 0.95], [0.66, 0.78], [0.63, 0.35], [0.68, 0.04]],
          [[0.92, 0], [0.7, 0.02], [0.45, 0], [0.22, 0]],
          [[0.54, -0.42], [0.52, -0.2], [0.54, -0.04]], [[0.54, 0.42], [0.52, 0.2], [0.54, 0.04]],
          [[0.41, -0.42], [0.39, -0.2], [0.41, -0.04]], [[0.41, 0.42], [0.39, 0.2], [0.41, 0.04]],
          [[0.6, -0.62], [0.42, -0.56], [0.24, -0.62]], [[0.6, 0.62], [0.42, 0.56], [0.24, 0.62]],
          [[0.58, -0.92], [0.53, -0.74], [0.5, -0.8]], [[0.58, 0.92], [0.53, 0.74], [0.5, 0.8]],
        ])
      : segni(busto, [
          [[0.78, -0.98], [0.65, -0.8], [0.63, -0.4], [0.72, 0]],
          [[0.84, 0.3], [0.62, 0.35], [0.42, 0.2], [0.26, 0.45]],
          [[0.58, -0.4], [0.54, -0.18], [0.56, 0.05]], [[0.49, -0.42], [0.45, -0.2], [0.47, 0.02]],
          [[0.56, -0.72], [0.4, -0.66], [0.22, -0.74]],
          [[0.47, -0.95], [0.46, -0.8], [0.47, -0.68]], [[0.35, -0.95], [0.34, -0.8], [0.35, -0.68]],
          [[0.96, 0.55], [0.84, 0.72], [0.74, 0.6]],
        ]))

  // la kettlebell sta nella mano, davanti alle gambe
  const peso = sc.kettlebell ? `<g transform="translate(${n1(j.w[0])} ${n1(j.w[1] + 5)})">${KETTLEBELL}</g>` : ''
  if (sc.kettlebell) punti.push([j.w[0], j.w[1] + 26])
  const svg = fronte
    ? (sc.bracciaDietro ? braccia2 + braccia + testa + tronco : testa + tronco) + bacino + gambe2 + gambe + (sc.bracciaDietro ? '' : braccia2 + braccia)
    : braccia2 + gambe2 + (sc.testaSopra ? '' : testa) + tronco + bacino + gambe + (sc.testaSopra ? '' : peso) + braccia + (sc.testaSopra ? testa : '')
  return { svg, punti, j }
}

const fuori = (p: V[]) => ({ x0: Math.min(...p.map((v) => v[0])), x1: Math.max(...p.map((v) => v[0])), y0: Math.min(...p.map((v) => v[1])), y1: Math.max(...p.map((v) => v[1])) })

/** Quanto è alto il gradino. */
const GRADINO = 20
const KETTLEBELL = '<path d="M-6,-1 q-1,-9 6,-9 t6,9" fill="none" stroke="var(--tratto)" stroke-width="5.5"/><path d="M-6,-1 q-1,-9 6,-9 t6,9" fill="none" stroke="#8b96b8" stroke-width="2.6"/><circle cy="9" r="11" fill="#5b6688" stroke="var(--tratto)" stroke-width="2"/><path d="M-6,5 q1.5,-5 6,-5.5" stroke="#c7d0ea" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-7,17.5 h14" stroke="var(--tratto)" stroke-width="2"/>'

export const haCorpo = (modello: string | undefined): modello is string => !!modello && modello in SCENE

/** La figura in SVG (testo): le due pose hanno lo stesso riquadro, così passando dall'una all'altra non salta niente. */
export function svgCorpo(modello: string, posizione: 'A' | 'B', m: MuscoliFigura, etichetta: string): string {
  const sc = SCENE[modello]
  const fermo = sc.fermo ?? 'a'
  const pose = [sc.B, ...(sc.A ? [sc.A] : [])].map((q) => {
    const d = disegna(q, sc, m)
    const f = fuori(d.punti)
    // i piedi (o la schiena) a terra; appesi o visti dall'alto si allinea il punto fermo
    const dy = sc.sbarra ? -d.j.w[1] : sc.dallAlto ? 0 : sc.gradino ? -d.j.a2[1] - 6 - GRADINO : -f.y1
    const dx = -(d.j[fermo] ?? [0, 0])[0]
    return { d, dx, dy, f: { x0: f.x0 + dx, x1: f.x1 + dx, y0: f.y0 + dy, y1: f.y1 + dy } }
  })
  const scelta = posizione === 'A' && pose[1] ? pose[1] : pose[0]
  const b = {
    x0: Math.min(...pose.map((p) => p.f.x0)) - (sc.muro === -1 ? 10 : 6),
    x1: Math.max(...pose.map((p) => p.f.x1)) + (sc.muro === 1 ? 10 : 6),
    y0: Math.min(...pose.map((p) => p.f.y0)) - 7,
    y1: Math.max(0, ...pose.map((p) => p.f.y1)) + 9,
  }
  const terra = sc.sbarra ? b.y1 + 2 : 0
  const muro = sc.muro === 1 ? b.x1 - 9 : b.x0 + 9
  const { j } = scelta.d
  const attrezzi = sc.dallAlto
    ? `<rect x="${n1(b.x0 - 4)}" y="${n1(b.y0 + 14)}" width="${n1(b.x1 - b.x0 + 8)}" height="${n1(b.y1 - b.y0 - 24)}" rx="8" fill="var(--tappeto)" opacity=".55"/>`
    : `<rect x="-900" y="${terra}" width="1800" height="900" fill="var(--terra)"/>` +
      (sc.gradino ? `<rect x="-34" y="${-GRADINO}" width="46" height="${GRADINO}" rx="2" fill="var(--tappeto)" stroke="var(--tratto)" stroke-width="1.5"/>` : '') +
      (sc.tappeto ? `<rect x="${n1(b.x0 + 1)}" y="-1" width="${n1(b.x1 - b.x0 - 2)}" height="5" rx="2.5" fill="var(--tappeto)"/>` : '') +
      (sc.muro ? `<rect x="${sc.muro === 1 ? n1(muro) : -900}" y="-900" width="${sc.muro === 1 ? 900 : n1(900 + muro)}" height="${900 + terra}" fill="var(--muro)"/><path d="M${n1(muro)},-900 V${terra}" stroke="var(--tratto)" stroke-width="1.5" opacity=".55"/>` : '')
  const [ra, rb] = (sc.rullo?.slice(0, 2) ?? []).map((k) => j[k as string])
  const q = sc.rullo?.[posizione === 'A' ? 2 : 3] as number
  const rullo = sc.rullo ? `<circle cx="${n1(ra[0] + (rb[0] - ra[0]) * q + scelta.dx)}" cy="-10" r="9" fill="#3ddc97" stroke="var(--tratto)" stroke-width="1.8"/><circle cx="${n1(ra[0] + (rb[0] - ra[0]) * q + scelta.dx)}" cy="-10" r="3.4" fill="var(--terra)" stroke="var(--tratto)" stroke-width="1.2"/>` : ''
  const sbarra = sc.sbarra ? `<path d="M${n1(b.x0 - 14)},0 H${n1(b.x1 + 14)}" stroke="var(--tratto)" stroke-width="7" stroke-linecap="round"/><path d="M${n1(b.x0 - 14)},0 H${n1(b.x1 + 14)}" stroke="#8b96b8" stroke-width="3.5" stroke-linecap="round"/>` : ''
  const centro = sc.giro === 'spalle' ? [j.s, j.s2] : sc.giro === 'bacino' ? [j.hp] : []
  const giri = centro
    .map(([x, y]) => (sc.giro === 'spalle' ? `<circle cx="${n1(x)}" cy="${n1(y)}" r="50" fill="none" stroke="var(--giro)" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>` : `<ellipse cx="0" cy="${n1(y)}" rx="30" ry="9" fill="none" stroke="var(--giro)" stroke-width="2.5" stroke-dasharray="1 7" stroke-linecap="round"/>`))
    .join('')
  const elastico = sc.elastico ? `<path d="M${n1(j.k[0] - 7)},${n1(j.k[1])} L${n1(j.k2[0] - 7)},${n1(j.k2[1])}" stroke="var(--tappeto)" stroke-width="5" stroke-linecap="round"/>` : ''
  const tra = sc.elasticoMani ? `<path d="M${n1(j.w[0])},${n1(j.w[1])} L${n1(j.w2[0])},${n1(j.w2[1])}" stroke="#3ddc97" stroke-width="4" stroke-linecap="round"/>` : ''
  const cavo = sc.cavo ? `<path d="M${n1(j.w[0] + 5)},${n1(j.w[1] - 1)} L150,${n1(j.w[1] - 4)}" stroke="var(--giro)" stroke-width="2"/><circle cx="${n1(j.w[0] + 4)}" cy="${n1(j.w[1] - 1)}" r="3" fill="var(--giro)"/>` : ''
  const corpo = `<g transform="translate(${n1(scelta.dx)} ${n1(scelta.dy)})">${scelta.d.svg}${elastico}${tra}${cavo}${giri}</g>`
  const esc = etichetta.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
  return `<svg viewBox="${n1(b.x0)} ${n1(b.y0)} ${n1(b.x1 - b.x0)} ${n1((sc.sbarra ? terra + 6 : b.y1) - b.y0)}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc}">${attrezzi}${rullo}${sc.sbarra ? corpo + sbarra : corpo}</svg>`
}

export const corpoInDuePose = (modello: string | undefined) => haCorpo(modello) && !!SCENE[modello].A
