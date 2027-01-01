import type { Pasti } from './diario'
import type { PianoCibo } from './pianoCibo'

/**
 * Il piano alimentare settimanale di Paolo (dicembre 2026): obiettivo mettere massa con corsa e palestra,
 * circa 130-145 g di proteine al giorno, grammi a crudo. Parte da lunedì 21 dicembre.
 */
const COLAZIONE = 'Yogurt greco intero 170 g, 1 banana, 6 mandorle, 2 noci'
const COLAZIONE_ALLENAMENTO = `${COLAZIONE} + 30 g di granola`

const giorno = (colazione: string, pranzo: string, merenda: string, cena: string): Pasti => ({ colazione: [colazione], pranzo: [pranzo], merenda: [merenda], cena: [cena] })

export const NOTA_PESO = 'Peso: una volta al mese, a fine mese, la mattina a digiuno. Se da un mese all’altro non si muove: +30 g di pasta o riso a pranzo. Se sali più di 1 kg al mese: togli i dolci o il pane in più.'

export const PIANO_CIBO_PAOLO: PianoCibo = {
  inizio: '2026-12-21',
  // i giorni seguono la settimana di allenamento: lun palestra, mar riposo, mer corsa, gio palestra,
  // ven corsa, sab riposo, dom palestra (la granola a colazione solo nei giorni di allenamento)
  etichette: ['palestra', 'riposo', 'corsa', 'palestra · pranzo fuori', 'corsa', 'riposo', 'palestra'],
  giorni: [
    giorno(COLAZIONE_ALLENAMENTO, 'Pasta 100 g con gamberetti 150 g (circa 20) e panna 50 ml', 'Panino: pane 80 g e prosciutto crudo 60 g', 'Piadina con pollo a straccetti 120 g, insalata e pomodori'),
    giorno(COLAZIONE, 'Riso bollito 80 g, carne 150 g, insalata', 'Yogurt greco 170 g con 20 g di granola', 'Frittata di 3 uova con zucchine, 1 fetta di pane'),
    giorno(COLAZIONE_ALLENAMENTO, 'Riso allo zafferano 90 g, zucchine, petto di pollo 150 g (leggero, poi corri)', '3 gallette di riso con 20 g di burro d’arachidi', 'Hamburger di scottona 150 g, pane da hamburger, insalata, pomodori, 1 cucchiaino di maionese'),
    giorno(COLAZIONE_ALLENAMENTO, 'Poké: base di riso, proteina doppia (salmone, tonno, pollo o gamberi), edamame, avocado, verdure. Salsa soia o teriyaki; fritti e salse alla maionese con moderazione', 'Barretta proteica e 1 mela', 'Piadina con bresaola 80 g, rucola e grana 20 g'),
    giorno(COLAZIONE_ALLENAMENTO, 'Riso allo zafferano 90 g, zucchine, gamberetti 150 g', '3 gallette di riso con 20 g di burro d’arachidi', 'Riso bollito 80 g, carne 150 g, insalata'),
    giorno(COLAZIONE, 'Pasta 100 g con pollo 150 g e zucchine', 'Yogurt greco 170 g con 20 g di granola', 'Pasto fuori libero: il tuo sgarro della settimana'),
    giorno(COLAZIONE_ALLENAMENTO, 'Quello che c’è in famiglia, con una porzione di carne o pesce', 'Panino con il crudo oppure parmigiano 30 g e 1 mela', 'Hamburger come mercoledì, oppure piadina con tonno e pomodori'),
  ],
  idee: {
    pranzo: ['Poké: base di riso, proteina doppia, edamame, avocado, verdure', 'Pasta 100 g al pomodoro con 2 scatolette di tonno'],
    merenda: ['3 gallette di riso con 20 g di burro d’arachidi', 'Panino: pane 80 g e prosciutto crudo 60 g', 'Yogurt greco 170 g con 20 g di granola', 'Barretta proteica e 1 mela', 'Parmigiano 30 g e 1 mela'],
    cena: ['Hamburger di scottona 150 g, pane da hamburger, insalata, pomodori', 'Piadina con pollo a straccetti 120 g, insalata e pomodori', 'Piadina con bresaola 80 g, rucola e grana 20 g', 'Piadina con tonno e pomodori', 'Piadina con tacchino e stracchino', 'Riso bollito 80 g, carne 150 g, insalata', 'Frittata di 3 uova con zucchine, 1 fetta di pane'],
  },
  note: [
    'Obiettivo: mettere massa con corsa e palestra. Circa 130-145 g di proteine al giorno. Grammi a crudo.',
    'Colazione tutti i giorni: yogurt greco intero 170 g, 1 banana, 6 mandorle, 2 noci. Nei giorni di allenamento aggiungi 30 g di granola.',
    'Corsa: corri almeno 3 ore dopo pranzo. Se hai fame, mezz’ora prima mezza banana.',
    'Verdura: insalata, zucchine o pomodori a pranzo e a cena, quanta ne vuoi.',
    'Scambi: puoi scambiare tra loro i pranzi della settimana. Il poké può andare in qualsiasi giorno di palestra o riposo.',
    NOTA_PESO,
    'Piano indicativo, non sostituisce un nutrizionista.',
  ],
}
