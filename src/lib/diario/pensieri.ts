import { daGiorno } from '../allenamento/piano'

export interface Pensiero {
  /** Il concetto del giorno, in due parole. */
  titolo: string
  testo: string
  /** La domanda da portarsi dietro, e da scrivere sul diario. */
  domanda: string
}

/** Un'idea su cui riflettere e la sua domanda: una coppia al giorno, poi si ricomincia. */
export const PENSIERI: Pensiero[] = [
  { titolo: 'Il te di domani', testo: 'Quello che sarai tra dieci anni lo stai costruendo con le giornate normali, non con quelle speciali.', domanda: 'Chi vorresti essere da grande?' },
  { titolo: 'Quello che dipende da te', testo: 'Gli stoici dividevano il mondo in due: le cose che puoi cambiare e quelle che puoi solo accettare. L’energia va messa nelle prime.', domanda: 'Cosa ti preoccupa oggi, e quale parte dipende davvero da te?' },
  { titolo: 'Kintsugi', testo: 'In Giappone le ceramiche rotte si riparano con l’oro: la crepa non si nasconde, diventa la parte più bella.', domanda: 'Quale momento difficile ti ha reso più forte?' },
  { titolo: 'Il primo passo', testo: 'Le cose grandi fanno paura intere. Tagliate a pezzi, il primo pezzo è quasi sempre facile.', domanda: 'Quale cosa rimandi da troppo, e qual è il suo primo pezzo?' },
  { titolo: 'Essere presenti', testo: 'Spesso il corpo è in un posto e la testa in un altro. Le giornate belle sono quelle in cui stanno insieme.', domanda: 'In quale momento, ieri, eri davvero lì?' },
  { titolo: 'Il coraggio', testo: 'Avere coraggio non vuol dire non avere paura. Vuol dire che c’è qualcosa che conta più della paura.', domanda: 'Cosa faresti se non avessi paura di sbagliare?' },
  { titolo: 'Dire di no', testo: 'Ogni sì dato per abitudine è un no detto a qualcosa a cui tieni.', domanda: 'A cosa vorresti dire di no più spesso?' },
  { titolo: 'La gratitudine', testo: 'Ci si abitua in fretta alle cose belle, fino a non vederle più. Nominarle le fa tornare.', domanda: 'Quali sono tre cose belle che hai adesso e che un tempo desideravi?' },
  { titolo: 'Le persone vicine', testo: 'Col tempo un po’ assomigliamo a chi frequentiamo di più.', domanda: 'Chi ti fa tirare fuori la parte migliore di te?' },
  { titolo: 'Il successo tuo', testo: 'Se non decidi tu cosa vuol dire riuscire nella vita, finirai per inseguire l’idea di qualcun altro.', domanda: 'Cosa vuol dire per te, e solo per te, avercela fatta?' },
  { titolo: 'Sbagliare', testo: 'Un errore è un’informazione: ti dice dove non passare la prossima volta. Il resto è solo orgoglio.', domanda: 'Qual è l’ultimo errore che ti ha insegnato qualcosa?' },
  { titolo: 'La fatica scelta', testo: 'C’è la fatica che capita e quella che scegli. La seconda ti prepara alla prima.', domanda: 'Quale fatica sei contento di aver scelto?' },
  { titolo: 'Il silenzio', testo: 'Riempiamo ogni vuoto con lo schermo. Ma le idee migliori arrivano proprio nei vuoti.', domanda: 'Quand’è l’ultima volta che ti sei annoiato, e cosa ti è venuto in mente?' },
  { titolo: 'La promessa a te stesso', testo: 'La fiducia in sé nasce come quella negli altri: da promesse piccole, mantenute.', domanda: 'Quale piccola promessa puoi farti oggi e mantenere entro stasera?' },
  { titolo: 'Il bambino che eri', testo: 'Da piccoli sappiamo cosa ci piace senza doverlo spiegare a nessuno.', domanda: 'Cosa amavi fare da bambino e hai smesso di fare?' },
  { titolo: 'Il tempo', testo: 'I soldi spesi possono tornare. Il tempo no: dove lo metti racconta cosa conta per te.', domanda: 'Se qualcuno guardasse la tua settimana, cosa direbbe che conta per te?' },
  { titolo: 'Ascoltare', testo: 'Spesso mentre l’altro parla stiamo già preparando la risposta. Ascoltare è resistere a quella tentazione.', domanda: 'Chi avrebbe bisogno che tu lo ascoltassi un po’ di più?' },
  { titolo: 'Abbastanza', testo: 'Volere di più va bene. Ma senza sapere quanto è abbastanza, non si arriva mai.', domanda: 'Di cosa hai già abbastanza?' },
  { titolo: 'La tua storia', testo: 'I fatti sono quelli, ma la storia che ci racconti sopra la scegli tu.', domanda: 'Quale cosa ti ripeti su di te che forse non è più vera?' },
  { titolo: 'La calma', testo: 'Tra quello che ti succede e quello che rispondi c’è un piccolo spazio. Allenarsi alla calma è allargarlo.', domanda: 'Cosa ti fa perdere la pazienza, e cosa c’è sotto?' },
  { titolo: 'Un gesto gentile', testo: 'La gentilezza costa poco a chi la fa e può cambiare la giornata di chi la riceve.', domanda: 'Per chi puoi fare una cosa gentile oggi, senza dirlo a nessuno?' },
  { titolo: 'Il confronto', testo: 'Degli altri vediamo la vetrina, di noi il magazzino. Per questo il confronto è sempre truccato.', domanda: 'Con chi ti confronti troppo, e cosa ti toglie?' },
  { titolo: 'La curiosità', testo: 'Chi resta curioso non smette mai di crescere, anche quando ha finito di studiare.', domanda: 'Cosa ti piacerebbe imparare quest’anno, solo per il gusto di saperlo?' },
  { titolo: 'La casa', testo: 'Casa a volte è un posto, a volte una persona, a volte un’abitudine.', domanda: 'Dove, o con chi, ti senti a casa?' },
  { titolo: 'Lasciar andare', testo: 'Tenere stretto stanca la mano. Certe cose pesano solo perché non le appoggiamo.', domanda: 'Cosa ti porti dietro che potresti lasciare?' },
  { titolo: 'Le radici', testo: 'Un albero cresce in alto quanto riesce a crescere in basso, dove nessuno lo vede.', domanda: 'Quali sono le tue radici, le cose che ti tengono in piedi?' },
  { titolo: 'Chiedere aiuto', testo: 'Chiedere una mano non è debolezza: è dire a qualcuno che ti fidi.', domanda: 'In cosa ti farebbe bene farti aiutare?' },
  { titolo: 'La giornata perfetta', testo: 'Spesso una giornata perfetta è fatta di cose semplici, e molte sono già a portata di mano.', domanda: 'Com’è fatta la tua giornata perfetta, dalla mattina alla sera?' },
  { titolo: 'Il corpo', testo: 'Il corpo non è un progetto da correggere: è il compagno con cui farai tutta la strada.', domanda: 'Per cosa puoi ringraziare il tuo corpo oggi?' },
  { titolo: 'L’orgoglio buono', testo: 'C’è un orgoglio che guarda gli altri dall’alto e uno che guarda indietro e dice: guarda dove sono arrivato.', domanda: 'Di cosa vai fiero e non lo dici mai?' },
  { titolo: 'La lettera', testo: 'Se potessi scrivere a te stesso di cinque anni fa, forse gli diresti di stare più tranquillo.', domanda: 'Cosa diresti al te di cinque anni fa?' },
  { titolo: 'Le parole', testo: 'Le parole che usi con te stesso sono quelle che senti più spesso in tutta la giornata.', domanda: 'Parleresti a un amico come parli a te?' },
  { titolo: 'La sfida giusta', testo: 'Troppo facile annoia, troppo difficile blocca. Si cresce nel mezzo, dove serve impegno ma si può fare.', domanda: 'Quale sfida è della misura giusta per te adesso?' },
  { titolo: 'La bellezza', testo: 'La bellezza è ovunque, ma va notata: un cielo, una canzone, una luce in cucina.', domanda: 'Qual è la cosa più bella che hai visto questa settimana?' },
  { titolo: 'Cambiare idea', testo: 'Cambiare idea davanti a un buon motivo non è incoerenza: è essere vivi.', domanda: 'Su cosa hai cambiato idea negli ultimi anni?' },
  { titolo: 'Il segno', testo: 'Le persone non ricordano tutto quello che dici, ma ricordano come si sentivano accanto a te.', domanda: 'Come vorresti che si sentissero le persone vicino a te?' },
  { titolo: 'La pazienza', testo: 'Il seme sotto terra sembra fermo. Sta solo lavorando dove non si vede.', domanda: 'In cosa stai crescendo anche se non si vede ancora?' },
  { titolo: 'Il perché', testo: 'Quando sai perché fai una cosa, il come diventa più leggero.', domanda: 'Perché ti alleni, davvero?' },
  { titolo: 'La libertà', testo: 'Essere liberi non è fare tutto. È poter scegliere cosa vale la tua giornata.', domanda: 'Quando ti senti più libero?' },
  { titolo: 'Il perdono', testo: 'Perdonare non cancella quello che è successo. Smette solo di farlo pesare su domani.', domanda: 'C’è qualcosa che puoi perdonare a te stesso?' },
  { titolo: 'I sogni', testo: 'Un sogno scritto fa un passo in più di un sogno solo pensato.', domanda: 'Se tra un anno fosse andato tutto bene, cosa sarebbe cambiato?' },
  { titolo: 'Le abitudini', testo: 'Prima facciamo le abitudini, poi le abitudini fanno noi.', domanda: 'Quale abitudine ti ha cambiato di più finora?' },
  { titolo: 'La semplicità', testo: 'Quando tutto sembra complicato, spesso c’è qualcosa da togliere, non da aggiungere.', domanda: 'Cosa puoi togliere per stare più leggero?' },
  { titolo: 'La prima volta', testo: 'Le prime volte non finiscono con l’infanzia: siamo noi che smettiamo di cercarle.', domanda: 'Cosa vorresti fare per la prima volta?' },
  { titolo: 'Il riposo', testo: 'Fermarsi non è perdere tempo: anche la musica ha bisogno delle pause.', domanda: 'Cosa ti ricarica davvero, e quando l’hai fatto l’ultima volta?' },
]

/** Il pensiero del giorno: sempre lo stesso per tutta la giornata. */
export const pensieroDelGiorno = (data: string): Pensiero => PENSIERI[(((Math.round(daGiorno(data).getTime() / 86_400_000) + 23) % PENSIERI.length) + PENSIERI.length) % PENSIERI.length]
