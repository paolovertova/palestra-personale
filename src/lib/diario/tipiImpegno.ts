/** Di che si tratta: decide il disegno e il colore dell'appuntamento. L'app lo capisce dal titolo, e si può cambiare. */
export const TIPI_IMPEGNO = {
  medico: { nome: 'Salute', colori: ['#ff6b81', '#b3264f'], parole: /medic|dottor|dentist|visita|analis|ospedal|fisio|vaccin|farmac|oculist|esam[ei] del sangue|psicolog/i },
  compleanno: { nome: 'Festa', colori: ['#ff9ad5', '#a13aa8'], parole: /complean|anniversar|festegg/i },
  studio: { nome: 'Studio', colori: ['#6fb1ff', '#2c49b8'], parole: /studi|esame|lezion|scuol|univers|corso|compit|verific|interrogaz|biblio/i },
  lavoro: { nome: 'Lavoro', colori: ['#f2b25c', '#97501f'], parole: /lavor|riunion|colloqu|turno|ufficio|client|azienda/i },
  tavola: { nome: 'A tavola', colori: ['#ff9d57', '#b8371f'], parole: /cena|pranz|aperitiv|pizz|ristorant|sushi|colazion|bar\b|birra/i },
  viaggio: { nome: 'Viaggio', colori: ['#5fd6ea', '#1b6fa6'], parole: /viagg|volo|aere|treno|vacanz|hotel|gita|parten|mare|montagn/i },
  sport: { nome: 'Sport', colori: ['#7fe08a', '#1d7f5a'], parole: /tennis|padel|calc|partita|nuoto|piscin|sci\b|sciare|sport|torneo|palestra|allen/i },
  amici: { nome: 'Uscita', colori: ['#b48cff', '#5a2fb0'], parole: /amic|uscit|fest[ae]|concert|cinema|film|disco|serata|appuntamento con/i },
  auto: { nome: 'Auto', colori: ['#9fb4d8', '#3f5480'], parole: /auto\b|macchin|gomm|revision|meccanic|patente|tagliand|benzin|moto\b/i },
  casa: { nome: 'Casa e spesa', colori: ['#ffd062', '#a8701a'], parole: /spesa|casa|puliz|bollett|pacco|posta|banca|comprar|lavatric|idraulic/i },
  altro: { nome: 'Altro', colori: ['#86a0ff', '#3b3f9e'], parole: /$^/ },
} as const satisfies Record<string, { nome: string; colori: readonly [string, string]; parole: RegExp }>

export type TipoImpegno = keyof typeof TIPI_IMPEGNO
export const tipoDalTitolo = (titolo: string): TipoImpegno => (Object.keys(TIPI_IMPEGNO) as TipoImpegno[]).find((t) => TIPI_IMPEGNO[t].parole.test(titolo)) ?? 'altro'
export const tipoDi = (a: { titolo: string; tipo?: string }): TipoImpegno => (a.tipo && a.tipo in TIPI_IMPEGNO ? (a.tipo as TipoImpegno) : tipoDalTitolo(a.titolo))
