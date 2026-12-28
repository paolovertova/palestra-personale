import { daGiorno } from '../allenamento/piano'

/* Quello che c'è nell'uovo oltre alla frase: una domanda da scrivere sul diario e una pillola di cultura. */

export type Genere = 'libro' | 'storia' | 'scienza' | 'filosofia' | 'mente' | 'parola' | 'arte'
export interface Pillola {
  genere: Genere
  titolo: string
  testo: string
  /** Da dove viene; è anche quello che si cerca con «Approfondisci». */
  fonte: string
}
export const NOMI_GENERE: Record<Genere, string> = { libro: 'Da un libro', storia: 'Una storia vera', scienza: 'Una curiosità', filosofia: 'Un’idea di filosofia', mente: 'Come funziona la mente', parola: 'Una parola nuova', arte: 'Un’opera e la sua storia' }

export const DOMANDE = [
  'Chi vorresti essere da grande?',
  'Cosa ti preoccupa oggi, e quale parte dipende davvero da te?',
  'Quale momento difficile ti ha reso più forte?',
  'Quale cosa rimandi da troppo, e qual è il suo primo pezzo?',
  'In quale momento, ieri, eri davvero lì?',
  'Cosa faresti se non avessi paura di sbagliare?',
  'A cosa vorresti dire di no più spesso?',
  'Quali sono tre cose belle che hai adesso e che un tempo desideravi?',
  'Chi ti fa tirare fuori la parte migliore di te?',
  'Cosa vuol dire per te, e solo per te, avercela fatta?',
  'Qual è l’ultimo errore che ti ha insegnato qualcosa?',
  'Quale fatica sei contento di aver scelto?',
  'Quand’è l’ultima volta che ti sei annoiato, e cosa ti è venuto in mente?',
  'Quale piccola promessa puoi farti oggi e mantenere entro stasera?',
  'Cosa amavi fare da bambino e hai smesso di fare?',
  'Se qualcuno guardasse la tua settimana, cosa direbbe che conta per te?',
  'Chi avrebbe bisogno che tu lo ascoltassi un po’ di più?',
  'Di cosa hai già abbastanza?',
  'Quale cosa ti ripeti su di te che forse non è più vera?',
  'Cosa ti fa perdere la pazienza, e cosa c’è sotto?',
  'Per chi puoi fare una cosa gentile oggi, senza dirlo a nessuno?',
  'Con chi ti confronti troppo, e cosa ti toglie?',
  'Cosa ti piacerebbe imparare quest’anno, solo per il gusto di saperlo?',
  'Dove, o con chi, ti senti a casa?',
  'Cosa ti porti dietro che potresti lasciare?',
  'Quali sono le tue radici, le cose che ti tengono in piedi?',
  'In cosa ti farebbe bene farti aiutare?',
  'Com’è fatta la tua giornata perfetta, dalla mattina alla sera?',
  'Per cosa puoi ringraziare il tuo corpo oggi?',
  'Di cosa vai fiero e non lo dici mai?',
  'Cosa diresti al te di cinque anni fa?',
  'Parleresti a un amico come parli a te?',
  'Quale sfida è della misura giusta per te adesso?',
  'Qual è la cosa più bella che hai visto questa settimana?',
  'Su cosa hai cambiato idea negli ultimi anni?',
  'Come vorresti che si sentissero le persone vicino a te?',
  'In cosa stai crescendo anche se non si vede ancora?',
  'Perché ti alleni, davvero?',
  'Quando ti senti più libero?',
  'C’è qualcosa che puoi perdonare a te stesso?',
  'Se tra un anno fosse andato tutto bene, cosa sarebbe cambiato?',
  'Quale abitudine ti ha cambiato di più finora?',
  'Cosa puoi togliere per stare più leggero?',
  'Cosa vorresti fare per la prima volta?',
  'Cosa ti ricarica davvero, e quando l’hai fatto l’ultima volta?',
]

/** Solo cose con una fonte precisa: le citazioni sono in traduzione, brevi. */
export const PILLOLE: Pillola[] = [
  { genere: 'libro', titolo: 'L’essenziale', testo: '«Non si vede bene che col cuore. L’essenziale è invisibile agli occhi.» Lo dice la volpe al bambino, prima di salutarlo.', fonte: 'Antoine de Saint-Exupéry, Il piccolo principe' },
  { genere: 'storia', titolo: 'Lo stesso oro', testo: 'Tokyo, finale del salto in alto. Tamberi e Barshim sono pari e potrebbero spareggiare. Barshim chiede: «Possiamo avere due ori?». Si può, e si abbracciano. Cinque anni prima Tamberi si era rotto la caviglia poco prima dei Giochi.', fonte: 'Tamberi Barshim oro Tokyo' },
  { genere: 'scienza', titolo: 'Tre cuori', testo: 'Il polpo ha tre cuori e il sangue blu: per portare l’ossigeno usa il rame, dove noi usiamo il ferro.', fonte: 'Polpo sangue blu emocianina' },
  { genere: 'filosofia', titolo: 'La diga degli stoici', testo: '«Non sono i fatti a turbare gli uomini, ma i giudizi sui fatti.» Epitteto era nato schiavo: sapeva bene cosa si può scegliere e cosa no.', fonte: 'Epitteto, Manuale' },
  { genere: 'mente', titolo: 'Le cose a metà', testo: 'Secondo la psicologa Bluma Zeigarnik ricordiamo meglio i compiti interrotti di quelli finiti. È anche il trucco delle serie tv: ti lasciano sempre a metà.', fonte: 'Effetto Zeigarnik' },
  { genere: 'storia', titolo: 'Scalzo a Roma', testo: 'Nel 1960 Abebe Bikila vince la maratona olimpica di Roma correndo a piedi nudi, con il record del mondo. È il primo oro di un atleta dell’Africa subsahariana.', fonte: 'Abebe Bikila' },
  { genere: 'parola', titolo: 'Petricore', testo: 'È il profumo della terra quando piove dopo tanto secco. Il nome viene dal greco: «petra», pietra, e «icore», il sangue degli dèi.', fonte: 'Petricore' },
  { genere: 'libro', titolo: 'Il cammino', testo: '«Viandante, non c’è cammino: il cammino si fa andando.» Un verso che sembra scritto per chi corre.', fonte: 'Antonio Machado, Campi di Castiglia' },
  { genere: 'scienza', titolo: 'Un giorno lungo un anno', testo: 'Su Venere un giro su se stessi dura più di un giro intorno al Sole: 243 giorni contro 225.', fonte: 'Venere rotazione' },
  { genere: 'arte', titolo: 'Il blocco scartato', testo: 'Il David di Michelangelo nasce da un marmo che altri scultori avevano iniziato e abbandonato da decenni. Lui aveva 26 anni.', fonte: 'David di Michelangelo' },
  { genere: 'mente', titolo: 'Il flusso', testo: 'Quando una cosa è difficile al punto giusto ci si perde dentro e il tempo sparisce. Lo psicologo Csikszentmihalyi lo ha chiamato «flow».', fonte: 'Flusso psicologia Csikszentmihalyi' },
  { genere: 'storia', titolo: 'Tornarono tutti', testo: 'Nel 1915 la nave di Shackleton viene stritolata dai ghiacci dell’Antartide. Dopo quasi due anni, senza più nave, tutti i 28 uomini dell’equipaggio tornano vivi.', fonte: 'Shackleton Endurance' },
  { genere: 'libro', titolo: 'Capitano', testo: '«Sono il padrone del mio destino, il capitano della mia anima.» Henley la scrisse in ospedale, dopo aver perso una gamba.', fonte: 'William Ernest Henley, Invictus' },
  { genere: 'scienza', titolo: 'Più alberi che stelle', testo: 'Sulla Terra ci sono circa tremila miliardi di alberi: molti più delle stelle della Via Lattea, che si stimano tra cento e quattrocento miliardi.', fonte: 'Numero di alberi sulla Terra' },
  { genere: 'filosofia', titolo: 'La nave di Teseo', testo: 'Se di una nave cambi un’asse alla volta, finché non ne resta nessuna di quelle vecchie, è ancora la stessa nave? E tu, che cambi cellule e idee, sei lo stesso di dieci anni fa?', fonte: 'Nave di Teseo' },
  { genere: 'parola', titolo: 'Sprezzatura', testo: 'La usa Baldassarre Castiglione nel Cinquecento: è l’arte di fare una cosa difficile facendola sembrare facile.', fonte: 'Sprezzatura Castiglione' },
  { genere: 'storia', titolo: 'Il muro dei quattro minuti', testo: 'Si diceva che nessun uomo potesse correre un miglio sotto i quattro minuti. Nel 1954 Roger Bannister ci riesce, e 46 giorni dopo ci riesce anche un altro.', fonte: 'Roger Bannister' },
  { genere: 'mente', titolo: 'L’uno per cento', testo: 'Migliorare dell’1% al giorno sembra niente. Ma se i miglioramenti si sommassero uno sull’altro, dopo un anno saresti circa 37 volte più avanti.', fonte: 'James Clear, Atomic Habits' },
  { genere: 'scienza', titolo: 'Quarantadue e centonovantacinque', testo: 'La maratona è lunga 42,195 km per colpa di Londra 1908: la partenza fu messa al castello di Windsor e l’arrivo davanti al palco reale.', fonte: 'Maratona Londra 1908' },
  { genere: 'libro', titolo: 'Riveder le stelle', testo: '«E quindi uscimmo a riveder le stelle.» È l’ultimo verso dell’Inferno. Tutte e tre le cantiche di Dante finiscono con la parola «stelle».', fonte: 'Dante, Inferno XXXIV' },
  { genere: 'arte', titolo: 'Senza sentirla', testo: 'Nel 1824 Beethoven presenta la Nona sinfonia ed è ormai sordo. Alla fine devono farlo girare verso il pubblico, perché veda gli applausi che non sente.', fonte: 'Nona sinfonia Beethoven prima esecuzione' },
  { genere: 'scienza', titolo: 'Muscoli che ricordano', testo: 'Chi si è già allenato, dopo una pausa riprende forza più in fretta di chi parte da zero. Gli scienziati la chiamano memoria muscolare.', fonte: 'Memoria muscolare' },
  { genere: 'filosofia', titolo: 'L’ostacolo', testo: '«Ciò che sta sulla via diventa la via.» Marco Aurelio lo scrisse per sé, in un diario che non voleva pubblicare. Era l’imperatore di Roma.', fonte: 'Marco Aurelio, Pensieri, libro V' },
  { genere: 'storia', titolo: 'Più vicina a noi', testo: 'Cleopatra è vissuta più vicino allo sbarco sulla Luna che alla costruzione della Grande Piramide.', fonte: 'Cleopatra e la Grande Piramide' },
  { genere: 'mente', titolo: 'Due minuti', testo: 'Se una cosa richiede meno di due minuti, falla subito: ricordartela costa più che farla. È la regola di David Allen.', fonte: 'David Allen, Detto, fatto!' },
  { genere: 'parola', titolo: 'Saudade', testo: 'Parola portoghese che non si traduce con una sola: la mancanza dolce di qualcosa o qualcuno che forse non tornerà.', fonte: 'Saudade' },
  { genere: 'scienza', titolo: 'La medusa che ricomincia', testo: 'La Turritopsis dohrnii, quando invecchia o viene ferita, può tornare allo stadio di polipo e ricominciare la vita da capo.', fonte: 'Turritopsis dohrnii' },
  { genere: 'storia', titolo: 'Fino in fondo', testo: 'Messico 1968. John Stephen Akhwari cade, si ferisce al ginocchio e arriva ultimo alla maratona, un’ora dopo. Dice: «Il mio Paese non mi ha mandato qui per iniziare la gara, ma per finirla».', fonte: 'John Stephen Akhwari' },
  { genere: 'libro', titolo: 'Amare le domande', testo: 'A un giovane che gli chiede consigli, Rilke risponde di avere pazienza con ciò che è irrisolto nel cuore, e di provare ad amare le domande.', fonte: 'Rilke, Lettere a un giovane poeta' },
  { genere: 'scienza', titolo: 'Un messaggio in bottiglia', testo: 'Le sonde Voyager, partite nel 1977, portano un disco d’oro con musica, suoni della Terra e saluti in 55 lingue. Per chiunque lo trovi.', fonte: 'Voyager Golden Record' },
  { genere: 'arte', titolo: 'La grande onda', testo: 'L’onda di Hokusai è la stampa giapponese più famosa del mondo. Lui aveva circa settant’anni e pensava di dover ancora imparare a disegnare.', fonte: 'La grande onda di Kanagawa' },
  { genere: 'mente', titolo: 'L’attesa', testo: 'La dopamina non c’entra solo col piacere: si accende soprattutto quando aspettiamo qualcosa di bello. A volte la vigilia vale quanto la festa.', fonte: 'Dopamina anticipazione ricompensa' },
  { genere: 'filosofia', titolo: 'Il fiume', testo: 'Per Eraclito non si entra due volte nello stesso fiume: l’acqua è cambiata, e sei cambiato anche tu.', fonte: 'Eraclito' },
  { genere: 'storia', titolo: 'La colla sbagliata', testo: 'Nel 1968 Spencer Silver cerca una colla fortissima e ne ottiene una debole. Anni dopo un collega la usa per i segnalibri del suo coro: nascono i Post-it.', fonte: 'Storia dei Post-it' },
  { genere: 'scienza', titolo: 'Otto minuti fa', testo: 'La luce del Sole impiega circa otto minuti ad arrivare qui. Il Sole che vedi è sempre quello di poco fa.', fonte: 'Velocità della luce Sole Terra' },
  { genere: 'libro', titolo: 'Distrutto, non sconfitto', testo: '«Un uomo può essere distrutto, ma non sconfitto.» Lo pensa il vecchio Santiago, da solo in mare con il suo pesce.', fonte: 'Ernest Hemingway, Il vecchio e il mare' },
  { genere: 'parola', titolo: 'Kaizen', testo: 'In giapponese vuol dire miglioramento. È l’idea di cambiare con passi piccoli e continui invece che con una rivoluzione.', fonte: 'Kaizen' },
  { genere: 'storia', titolo: 'Il contadino', testo: 'Nel 1983 Cliff Young, contadino di 61 anni, si presenta in stivali alla corsa da Sydney a Melbourne: 875 km. Mentre gli altri dormono lui continua piano, e vince.', fonte: 'Cliff Young maratona' },
  { genere: 'scienza', titolo: 'Il tempo dei dinosauri', testo: 'Il Tyrannosaurus rex è vissuto più vicino a noi che allo stegosauro. Tra quei due dinosauri passano circa ottanta milioni di anni.', fonte: 'Stegosauro Tyrannosaurus rex' },
  { genere: 'mente', titolo: 'Tre cose belle', testo: 'Lo psicologo Martin Seligman propone un esercizio: ogni sera scrivi tre cose andate bene, e perché. Una pagina di diario già pronta.', fonte: 'Martin Seligman psicologia positiva' },
  { genere: 'filosofia', titolo: 'Il tempo perso', testo: '«Non abbiamo poco tempo: ne perdiamo molto.» Seneca lo scriveva quasi duemila anni fa, senza telefono in tasca.', fonte: 'Seneca, La brevità della vita' },
  { genere: 'arte', titolo: 'Una stella in vita', testo: 'Van Gogh ha dipinto la Notte stellata mentre era ricoverato a Saint-Rémy, ricordando a memoria il cielo visto dalla finestra.', fonte: 'Notte stellata Van Gogh' },
  { genere: 'scienza', titolo: 'L’acido lattico è innocente', testo: 'I dolori dei giorni dopo l’allenamento non sono acido lattico, che sparisce in poche ore: vengono da piccoli danni alle fibre, che il corpo ripara.', fonte: 'Indolenzimento muscolare a insorgenza ritardata' },
  { genere: 'storia', titolo: 'Prima dei videogiochi', testo: 'Nintendo nasce a Kyoto nel 1889. Faceva carte da gioco dipinte a mano.', fonte: 'Storia di Nintendo' },
  { genere: 'libro', titolo: 'Dargli spazio', testo: 'Le città invisibili di Calvino finiscono con un consiglio: cercare chi e cosa, in mezzo all’inferno, non è inferno, «e farlo durare, e dargli spazio».', fonte: 'Italo Calvino, Le città invisibili' },
  { genere: 'scienza', titolo: 'Un organo affamato', testo: 'Il cervello è circa il 2% del tuo peso, ma da solo usa intorno al 20% dell’energia che consumi a riposo.', fonte: 'Cervello consumo energia' },
]

const delGiorno = <T>(lista: T[], data: string, da: number) => lista[(((Math.round(daGiorno(data).getTime() / 86_400_000) + da) % lista.length) + lista.length) % lista.length]
export const domandaDelGiorno = (data: string) => delGiorno(DOMANDE, data, 24)
export const pillolaDelGiorno = (data: string) => delGiorno(PILLOLE, data, 8)
/** Una ricerca già pronta per saperne di più. */
export const cercaPillola = (p: Pillola) => `https://www.google.com/search?hl=it&q=${encodeURIComponent(p.fonte)}`
