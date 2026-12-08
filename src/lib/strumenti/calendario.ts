import { NOMI_GIORNI, type Piano } from '../allenamento/piano'

const GIORNI_ICS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Promemoria nel calendario del telefono: un evento che si ripete ogni settimana
 * per ogni giorno di allenamento del piano, con un avviso 15 minuti prima.
 */
export function promemoriaIcs(piano: Piano, ora: string, durataMin = 60, oggi = new Date()): string {
  const [h, m] = ora.split(':').map(Number)
  const timbro = `${oggi.getUTCFullYear()}${pad(oggi.getUTCMonth() + 1)}${pad(oggi.getUTCDate())}T${pad(oggi.getUTCHours())}${pad(oggi.getUTCMinutes())}00Z`
  const eventi = piano.giorni.flatMap((g, i) => {
    if (g.tipo === 'riposo') return []
    // la prima occorrenza: il prossimo giorno della settimana giusto
    const d = new Date(oggi)
    d.setDate(d.getDate() + ((i - ((d.getDay() + 6) % 7) + 7) % 7))
    const fine = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m + durataMin)
    const data = (x: Date, hh: number, mm: number) => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(hh)}${pad(mm)}00`
    return [
      'BEGIN:VEVENT',
      `UID:palestra-${i}-${timbro}@palestra-personale`,
      `DTSTAMP:${timbro}`,
      `DTSTART:${data(d, h, m)}`,
      `DTEND:${data(fine, fine.getHours(), fine.getMinutes())}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${GIORNI_ICS[i]}`,
      `SUMMARY:${g.tipo === 'corsa' ? '🏃 ' : g.tipo === 'mobilita' ? '🧘 ' : '🏋️ '}${g.nome.replace(/[,;\\]/g, ' ')}`,
      `DESCRIPTION:${NOMI_GIORNI[i]}: apri Palestra Personale e segna l’allenamento.`,
      'BEGIN:VALARM',
      'TRIGGER:-PT15M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Tra 15 minuti ci si allena',
      'END:VALARM',
      'END:VEVENT',
    ]
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Palestra Personale//IT', 'CALSCALE:GREGORIAN', ...eventi, 'END:VCALENDAR'].join('\r\n')
}
