export interface Festa {
  nome: string
  emoji: string
}

/** Le feste segnate nell'app con un disegnino, ogni anno: mese-giorno → festa. */
const FESTE: Record<string, Festa> = {
  '12-24': { nome: 'Vigilia di Natale', emoji: '🎄' },
  '12-25': { nome: 'Natale', emoji: '🎄' },
  '12-31': { nome: 'Ultimo dell’anno', emoji: '🍾' },
  '01-01': { nome: 'Capodanno', emoji: '🍾' },
}

/** La festa di una data (AAAA-MM-GG), se c'è. */
export const festaDi = (data: string): Festa | undefined => FESTE[data.slice(5)]
