import { consiglioCarico } from '../allenamento/calcoli'
import { giorniAllenati, leggeroIl, senzaLeggeri } from '../allenamento/scarico'
import { giornoSettimana, NOMI_GIORNI } from '../allenamento/piano'
import { cercaEsercizi, trovaEsercizio } from '../esercizi/catalogo'
import { tuttiIMovimenti } from '../mobilita/movimenti'
import type { Dati } from './analisi'
import { resoconto } from './resoconto'

/** Le domande pronte: il coach risponde anche senza intelligenza artificiale. */
export const DOMANDE = {
  resoconto: 'Resoconto della settimana',
  km: 'Grafico dei km',
  peso: 'Il mio peso',
  sonno: 'Sonno e umore',
  integratori: 'Integratori della settimana',
  carichi: 'Che pesi metto oggi?',
  stretching: 'Che stretching faccio dopo la corsa?',
} as const

/** Le domande pronte che rispondono con un grafico. */
export const CON_GRAFICO: Partial<Record<IdDomanda, { testo: string; grafici: string[] }>> = {
  resoconto: { testo: '', grafici: ['allenamenti'] },
  km: { testo: 'Ecco i km di corsa delle ultime 8 settimane.', grafici: ['km', 'corse'] },
  peso: { testo: 'Ecco il tuo peso. Lo segni in Impostazioni → Peso e misure.', grafici: ['peso'] },
  sonno: { testo: 'Ecco quanto hai dormito e come stavi.', grafici: ['sonno', 'umore'] },
  integratori: { testo: 'Ecco quanti giorni li hai presi in quest’ultima settimana.', grafici: ['integratori'] },
}
export type IdDomanda = keyof typeof DOMANDE

export function rispondi(d: Dati, domanda: IdDomanda | string): string {
  switch (domanda) {
    case 'resoconto':
      return `La tua settimana:\n${resoconto(d)}`
    case 'carichi': {
      const oggi = giornoSettimana(d.oggi)
      const g = d.piano.giorni[oggi].tipo === 'palestra' ? d.piano.giorni[oggi] : d.piano.giorni.find((x) => x.tipo === 'palestra')
      if (!g) return 'Nel piano non c’è nessun giorno di palestra.'
      const quale = g === d.piano.giorni[oggi] ? 'Oggi' : `Per ${NOMI_GIORNI[d.piano.giorni.indexOf(g)].toLowerCase()}`
      return `${quale} («${g.nome}»):\n` +
        g.esercizi
          .map((v) => {
            const e = trovaEsercizio(v.esercizio)
            if (!e) return ''
            const c = consiglioCarico(e, v, senzaLeggeri(d.sedute, leggeroIl(d.piano, giorniAllenati(d.sedute, d.corse), d.scarichiSaltati, d.rientriSaltati)).filter((s) => s.esercizio === v.esercizio))
            return `• ${e.nome}: ${v.serie}×${c.rip}${c.kg ? ` a ${c.kg.toLocaleString('it-IT')} kg` : ''}. ${c.testo}`
          })
          .filter(Boolean)
          .join('\n')
    }
    case 'stretching':
      return 'Dopo la corsa, a muscoli caldi, tieni ogni posizione 30 secondi senza molleggiare:\n' +
        tuttiIMovimenti().filter((m) => m.tipo === 'statico' && m.livello === 1).map((m) => `• ${m.nome}`).join('\n') +
        '\nLa trovi guidata, con il timer, in Mobilità → Dopo la corsa.'
  }
  // «come si fa la lat machine?»
  const testo = domanda.toLowerCase()
  if (/come si fa|come faccio|spiega/.test(testo)) {
    const e = cercaEsercizi(testo.replace(/come si fa|come faccio|spiegami|spiega|il|la|lo|le|gli|l’|l'|\?/g, ' ').trim())[0]
      ?? cercaEsercizi('').find((x) => testo.includes(x.nome.toLowerCase()))
    if (e) return `${e.nome}:\n${e.passi.map((p, i) => `${i + 1}. ${p}`).join('\n')}${e.errore ? `\nErrore tipico: ${e.errore}` : ''}`
    const m = tuttiIMovimenti().find((x) => testo.includes(x.nome.toLowerCase().split(' ')[0]))
    if (m) return `${m.nome}:\n${m.passi.map((p, i) => `${i + 1}. ${p}`).join('\n')}`
  }
  return ''
}
