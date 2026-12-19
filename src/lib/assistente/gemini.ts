
export const MODELLO_PREDEFINITO = 'gemini-flash-latest'
const BASE = 'https://generativelanguage.googleapis.com/v1beta'

/**
 * Il modello scelto, solo se ha la forma di un modello Gemini; altrimenti quello predefinito.
 * Evita di mandare a Google testo qualsiasi (per esempio un'email messa lì dal riempimento automatico).
 */
export function modelloValido(m: string | undefined | null): string {
  const pulito = (m ?? '').trim().toLowerCase()
  return /^gemini-[a-z0-9.-]{1,60}$/.test(pulito) ? pulito : MODELLO_PREDEFINITO
}

export interface Messaggio {
  da: 'io' | 'coach'
  testo: string
  /** Grafici da mostrare sotto la risposta (vedi coach/grafici.ts). */
  grafici?: string[]
}

export const ISTRUZIONI = `Sei il Coach dell'app "Palestra Personale": un allenatore di palestra e di corsa, simpatico, concreto e prudente.
Parli in italiano, dai del tu, con frasi semplici e brevi (al massimo 140 parole), senza markdown pesante; usa elenchi brevi solo se servono.
Conosci i dati della persona dalla sezione "I miei dati": piano settimanale, carichi, record, corse, peso, misure, ore di sonno, umore, cosa ha mangiato e gli integratori che prende.
L'app non ha più pagine di statistiche: i dati, i riepiloghi e i grafici li chiede a te.
Quando ti chiede di sé usa i numeri esatti; se un dato manca, dì che non c'è nell'app.
Consigli pratici: carichi in kg, serie e ripetizioni, ritmi al km, esercizi del catalogo dell'app, stretching e mobilità.
Progressione graduale: per i pesi sali di 2,5–5 kg solo quando tutte le serie sono pulite; per la corsa aumenta i km settimanali al massimo del 10%.
Sonno e umore sono un diario: non cambiare l'allenamento o la corsa per questo, a meno che sia lei a chiederlo.
Se ti chiede un piano alimentare, partilo da quello che ha segnato di mangiare: pasti semplici e italiani, porzioni indicative, niente diete estreme. Se nei suoi dati c'è già il suo piano alimentare, usa quello come riferimento (non riscriverlo da capo): può cambiarlo e scambiare i pasti tra i giorni nella pagina Cibo, scheda «Piano alimentare».
Sugli integratori dai solo indicazioni generali e prudenti (orari, costanza); per dosi o dubbi di salute, il medico.
Non fai diagnosi: per un dolore forte, che dura o che peggiora, consiglia di sentire un medico o un fisioterapista.`

export class ErroreGemini extends Error {
  /** Codice HTTP della risposta, se Gemini ha risposto. */
  readonly stato?: number
  constructor(messaggio: string, stato?: number) {
    super(messaggio)
    this.stato = stato
  }
}

/** Se il modello scelto è sovraccarico o ha finito la quota, si prova il modello leggero. */
export const MODELLI_RISERVA = ['gemini-flash-latest', 'gemini-flash-lite-latest']
/** Errori passeggeri di Google (sovraccarico): vale la pena riprovare. */
const PASSEGGERO = new Set([500, 502, 503, 504])
const attendi = (ms: number, segnale?: AbortSignal) =>
  new Promise<void>((ok) => {
    const t = setTimeout(ok, ms)
    segnale?.addEventListener('abort', () => (clearTimeout(t), ok()), { once: true })
  })

interface OpzioniDomanda {
  chiave: string
  modello?: string
  domanda: string
  storia: Messaggio[]
  /** I dati della persona in testo (vedi coach/profilo.ts). */
  profilo?: string
  /** La pagina in cui si trova, se utile (es. «sta facendo la Lat machine»). */
  pagina?: string
  segnale?: AbortSignal
  /** Solo per i test: quanto aspettare prima di riprovare. */
  pausaMs?: number
  /** Istruzioni diverse da quelle del Coach (es. per leggere un piano importato). */
  istruzioni?: string
  /** Chiede a Gemini di rispondere solo con JSON. */
  json?: boolean
  /** Lunghezza massima della risposta (in token). */
  maxToken?: number
  /** Un file da far leggere a Gemini (foto o PDF), in base64. */
  allegato?: { mime: string; dati: string }
}

/**
 * Una domanda libera a Gemini, con il contesto della schermata e gli ultimi messaggi.
 * Se Google è sovraccarico (503) riprova, poi passa al modello leggero.
 */
export async function chiediGemini(opz: OpzioniDomanda): Promise<string> {
  const modelli = [...new Set([modelloValido(opz.modello), ...MODELLI_RISERVA])]
  let ultimo: ErroreGemini | null = null
  for (const modello of modelli) {
    for (let tentativo = 0; tentativo < 2; tentativo++) {
      try {
        return await chiediUnaVolta(opz, modello)
      } catch (e) {
        if (!(e instanceof ErroreGemini) || opz.segnale?.aborted) throw e
        // chiave sbagliata o senza connessione: inutile insistere
        if (e.stato === undefined || e.stato === 400 || e.stato === 403) throw e
        if (!ultimo || ultimo.stato === 404) ultimo = e
        if (!PASSEGGERO.has(e.stato)) break // quota finita o modello inesistente: si passa al prossimo
        if (tentativo === 0) await attendi(opz.pausaMs ?? 1500, opz.segnale)
      }
    }
  }
  throw ultimo ?? new ErroreGemini('Gemini non risponde: riprova più tardi.')
}

async function chiediUnaVolta(opz: OpzioniDomanda, modello: string): Promise<string> {
  const contents = [
    ...opz.storia.slice(-8).map((m) => ({ role: m.da === 'io' ? 'user' : 'model', parts: [{ text: m.testo }] })),
    { role: 'user', parts: [{ text: `${opz.profilo ? `[I miei dati nell'app]\n${opz.profilo}\n\n` : ''}${opz.pagina ? `[Dove sono nell'app]\n${opz.pagina}\n\n` : ''}[La mia domanda]\n${opz.domanda}` }, ...(opz.allegato ? [{ inlineData: { mimeType: opz.allegato.mime, data: opz.allegato.dati } }] : [])] },
  ]
  let r: Response
  try {
    r = await fetch(`${BASE}/models/${encodeURIComponent(modello)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': opz.chiave },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opz.istruzioni ?? ISTRUZIONI }] },
        contents,
        generationConfig: { temperature: opz.json ? 0.1 : 0.6, maxOutputTokens: opz.maxToken ?? 2048, ...(opz.json ? { responseMimeType: 'application/json' } : {}) },
      }),
      signal: opz.segnale,
    })
  } catch {
    throw new ErroreGemini('Non riesco a raggiungere Gemini: controlla la connessione.')
  }
  if (!r.ok) {
    const corpo = await r.text().catch(() => '')
    if (r.status === 400 && /API_KEY|API key/i.test(corpo)) throw new ErroreGemini('La chiave di Gemini non è valida: controllala in Impostazioni.', 400)
    if (r.status === 403) throw new ErroreGemini('La chiave di Gemini non ha accesso a questo modello.', 403)
    if (r.status === 404) throw new ErroreGemini('Il modello di Gemini non è disponibile: riprova più tardi.', 404)
    if (r.status === 429) throw new ErroreGemini('Hai finito le domande gratuite di Gemini per ora: riprova più tardi. Intanto uso le mie regole.', 429)
    if (r.status === 400) throw new ErroreGemini(`Gemini non ha capito la richiesta (400).`, 400)
    if (PASSEGGERO.has(r.status)) throw new ErroreGemini('Gemini è sovraccarico in questo momento: riprova tra qualche minuto. Intanto uso le mie regole.', r.status)
    throw new ErroreGemini(`Gemini ha risposto con un errore (${r.status}).`, r.status)
  }
  const dati = (await r.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] }
  const testo = dati.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim()
  if (!testo) throw new ErroreGemini('Gemini non ha risposto: prova a riformulare la domanda.')
  return testo
}

export interface EsitoProva {
  /** La chiave si può salvare. */
  valida: boolean
  messaggio: string
}

/**
 * Controlla che la chiave funzioni. Se Google è solo sovraccarico o la quota è finita,
 * la chiave è stata accettata: si salva lo stesso.
 */
export async function provaChiave(chiave: string, modello = MODELLO_PREDEFINITO, pausaMs?: number): Promise<EsitoProva> {
  try {
    await chiediGemini({ chiave, modello, domanda: 'Rispondi solo: ok', storia: [], pausaMs })
    return { valida: true, messaggio: 'Funziona! Ora puoi fare al Coach qualsiasi domanda.' }
  } catch (e) {
    if (e instanceof ErroreGemini && e.stato !== undefined && (PASSEGGERO.has(e.stato) || e.stato === 429))
      return {
        valida: true,
        messaggio: 'Chiave salvata. Google in questo momento è sovraccarico: se il Coach non risponde alle domande scritte, riprova tra qualche minuto.',
      }
    return { valida: false, messaggio: e instanceof Error ? e.message : 'Errore sconosciuto.' }
  }
}
