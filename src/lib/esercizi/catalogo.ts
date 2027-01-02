import { testo } from '../../app/versione'
import type { EsercizioPersonale } from '../../db/db'

/** Un esercizio di palestra: come si fa, quali muscoli usa, come si disegna. */
export interface Esercizio {
  id: string
  nome: string
  gruppo: string
  principali: string[]
  secondari: string[]
  /** Il modello di figura (vedi figure.ts). */
  modello?: string
  attrezzo: 'macchina' | 'bilanciere' | 'manubri' | 'cavo' | 'corpo libero'
  passi: string[]
  errore: string
  /** Peso di partenza consigliato a un principiante (kg; 0 = corpo libero). */
  kgIniziale: number
  /** Di quanto salire quando le serie vengono tutte pulite. */
  salto: number
  /** Esercizi a tempo (secondi al posto delle ripetizioni), es. plank. */
  aTempo?: boolean
  personale?: boolean
  /** Le ripetizioni sono per ogni gamba. */
  perGamba?: boolean
}

const E = (e: Omit<Esercizio, 'salto'> & { salto?: number }): Esercizio => ({ salto: e.kgIniziale >= 60 ? 5 : 2.5, ...e, passi: e.passi.map(testo), errore: testo(e.errore) })

export const ESERCIZI: Esercizio[] = [
  // Petto
  E({ id: 'chest', nome: 'Chest press', gruppo: 'Petto', principali: ['petto'], secondari: ['spalle', 'tricipiti'], modello: 'chest', attrezzo: 'macchina', kgIniziale: 30,
    passi: ['Regola il sedile: le maniglie all’altezza del petto.', 'Schiena e spalle appoggiate, piedi a terra.', 'Spingi in 1 secondo senza bloccare i gomiti.', 'Torna indietro piano, in 2–3 secondi.'],
    errore: 'Spalle che si staccano dallo schienale e gomiti troppo aperti.' }),
  E({ id: 'panca', nome: 'Panca piana', gruppo: 'Petto', principali: ['petto'], secondari: ['spalle', 'tricipiti'], modello: 'panca', attrezzo: 'bilanciere', kgIniziale: 30,
    passi: ['Occhi sotto il bilanciere, scapole strette e piedi a terra.', 'Presa poco più larga delle spalle.', 'Scendi a toccare la parte bassa del petto.', 'Spingi verso l’alto e un po’ indietro.'],
    errore: 'Far rimbalzare il bilanciere sul petto e alzare il bacino.' }),
  E({ id: 'panca-manubri', nome: 'Panca piana con manubri', gruppo: 'Petto', principali: ['petto'], secondari: ['spalle', 'tricipiti'], modello: 'pancaInclinata', attrezzo: 'manubri', kgIniziale: 12, salto: 2,
    passi: ['Come nel disegno, ma con la panca piana.', 'Manubri ai lati del petto, scapole strette e piedi a terra.', 'Spingi in alto avvicinando i manubri.', 'Scendi piano, in 2–3 secondi.'],
    errore: 'Gomiti troppo aperti e bacino che si alza.' }),
  E({ id: 'panca-inclinata', nome: 'Panca inclinata con manubri', gruppo: 'Petto', principali: ['petto'], secondari: ['spalle', 'tricipiti'], modello: 'pancaInclinata', attrezzo: 'manubri', kgIniziale: 10,
    passi: ['Schienale a 30°, manubri all’altezza del petto.', 'Spingi in alto avvicinando i manubri.', 'Scendi piano fino a sentire l’allungamento.'],
    errore: 'Schienale troppo alto: lavorano solo le spalle.' }),
  E({ id: 'croci', nome: 'Croci ai cavi', gruppo: 'Petto', principali: ['petto'], secondari: ['spalle'], modello: 'croci', attrezzo: 'cavo', kgIniziale: 7.5,
    passi: ['Un passo avanti, busto un po’ inclinato.', 'Gomiti leggermente piegati e fermi.', 'Porta le mani a incontrarsi davanti al petto.', 'Apri piano fino a sentire l’allungamento.'],
    errore: 'Piegare i gomiti e trasformarlo in una spinta.' }),
  E({ id: 'dip-zavorrati', nome: 'Dip zavorrati', gruppo: 'Petto', principali: ['tricipiti', 'petto'], secondari: ['spalle'], modello: 'dip', attrezzo: 'corpo libero', kgIniziale: 10,
    passi: ['Cintura con il peso, poi come i dip alle parallele.'], errore: 'Scendere oltre i 90° con le spalle in avanti. Se pizzica davanti, togli il peso.' }),
  E({ id: 'dip', nome: 'Dip alle parallele', gruppo: 'Petto', principali: ['tricipiti', 'petto'], secondari: ['spalle'], modello: 'dip', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['Braccia tese sulle parallele, busto un po’ in avanti.', 'Scendi finché i gomiti sono a 90°, non oltre.', 'Risali spingendo, senza bloccare i gomiti.'],
    errore: 'Scendere troppo in basso: la parte davanti della spalla soffre. Se pizzica lì, fermati prima o passa ai piegamenti.' }),
  // Tricipiti e bicipiti
  E({ id: 'push', nome: 'Pushdown al cavo', gruppo: 'Tricipiti', principali: ['tricipiti'], secondari: [], modello: 'push', attrezzo: 'cavo', kgIniziale: 15,
    passi: ['Gomiti attaccati ai fianchi.', 'Spingi giù fino a braccia tese.', 'Risali solo fino a 90°.'], errore: 'Gomiti che si muovono in avanti.' }),
  E({ id: 'curl', nome: 'Curl con manubri', gruppo: 'Bicipiti', principali: ['bicipiti'], secondari: ['avambracci'], modello: 'curl', attrezzo: 'manubri', kgIniziale: 8,
    passi: ['In piedi, gomiti fermi ai fianchi.', 'Sali ruotando il palmo verso l’alto.', 'Scendi in 2–3 secondi.'], errore: 'Slanciare il peso con la schiena.' }),
  E({ id: 'curl-martello', nome: 'Curl a martello', gruppo: 'Bicipiti', principali: ['bicipiti', 'avambracci'], secondari: [], modello: 'curl', attrezzo: 'manubri', kgIniziale: 8,
    passi: ['Palmi rivolti verso le gambe, come se tenessi un martello.', 'Sali senza muovere i gomiti.', 'Scendi piano.'], errore: 'Ruotare il polso durante la salita.' }),
  // Schiena
  E({ id: 'lat', nome: 'Lat machine', gruppo: 'Schiena', principali: ['dorsali'], secondari: ['bicipiti', 'schiena', 'spalle'], modello: 'lat', attrezzo: 'macchina', kgIniziale: 30,
    passi: ['Cosce bloccate sotto i cuscinetti.', 'Petto in fuori, tira la barra verso lo sterno.', 'Pensa a portare i gomiti verso le tasche.', 'Risali controllando il peso.'],
    errore: 'Tirare dietro la nuca o dondolare col busto.' }),
  E({ id: 'trazioni-zavorrate', nome: 'Trazioni zavorrate', gruppo: 'Schiena', principali: ['dorsali'], secondari: ['bicipiti', 'schiena'], modello: 'trazioni', attrezzo: 'corpo libero', kgIniziale: 5,
    passi: ['Cintura con il peso, poi come le trazioni alla sbarra.'], errore: 'Dondolare e non arrivare col mento sopra la sbarra.' }),
  E({ id: 'trazioni', nome: 'Trazioni alla sbarra', gruppo: 'Schiena', principali: ['dorsali'], secondari: ['bicipiti', 'schiena'], modello: 'trazioni', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['Presa un po’ più larga delle spalle.', 'Tira finché il mento supera la sbarra.', 'Scendi fino a braccia quasi tese.', 'Se non ci riesci ancora: elastico o macchina assistita.'],
    errore: 'Dondolare e fare mezze ripetizioni.' }),
  E({ id: 'pulley', nome: 'Pulley basso', gruppo: 'Schiena', principali: ['schiena', 'dorsali'], secondari: ['bicipiti'], modello: 'pulley', attrezzo: 'cavo', kgIniziale: 30,
    passi: ['Piedi sulla pedana, ginocchia un po’ piegate.', 'Schiena dritta, tira la maniglia verso l’ombelico.', 'Stringi le scapole un secondo.', 'Torna avanti piano.'],
    errore: 'Usare la schiena come leva andando avanti e indietro.' }),
  E({ id: 'rem', nome: 'Rematore con manubrio', gruppo: 'Schiena', principali: ['schiena', 'dorsali'], secondari: ['bicipiti', 'spalle'], modello: 'rem', attrezzo: 'manubri', kgIniziale: 12,
    passi: ['Mano e ginocchio sulla panca, schiena piatta.', 'Tira il manubrio verso l’anca.', 'Scendi piano a braccio teso.'], errore: 'Ruotare il busto per aiutarsi.' }),
  // Spalle
  E({ id: 'spalle', nome: 'Shoulder press', gruppo: 'Spalle', principali: ['spalle'], secondari: ['tricipiti'], modello: 'spalle', attrezzo: 'macchina', kgIniziale: 20,
    passi: ['Sedile con le maniglie all’altezza delle spalle.', 'Spingi in alto senza inarcare la schiena.', 'Scendi fino al mento.'], errore: 'Inarcare la zona lombare.' }),
  E({ id: 'lento-manubri', nome: 'Lento con manubri', gruppo: 'Spalle', principali: ['spalle'], secondari: ['tricipiti'], modello: 'spalleManubri', attrezzo: 'manubri', kgIniziale: 8,
    passi: ['Seduto con schienale dritto, manubri ai lati della testa.', 'Spingi in alto avvicinandoli.', 'Scendi fino alle orecchie.'], errore: 'Schiena inarcata e gomiti troppo indietro.' }),
  E({ id: 'alzate', nome: 'Alzate laterali', gruppo: 'Spalle', principali: ['spalle'], secondari: [], modello: 'alzate', attrezzo: 'manubri', kgIniziale: 4,
    passi: ['In piedi, manubri lungo i fianchi, gomiti appena piegati.', 'Alza le braccia di lato fino all’altezza delle spalle.', 'Scendi in 2–3 secondi.'], errore: 'Alzare le spalle verso le orecchie e usare lo slancio.' }),
  E({ id: 'alzate-posteriori', nome: 'Alzate posteriori con manubri', gruppo: 'Spalle', principali: ['spalle'], secondari: ['dorsali'], modello: 'alzate', attrezzo: 'manubri', kgIniziale: 4,
    passi: ['Busto inclinato in avanti, manubri sotto le spalle.', 'Apri le braccia di lato.'], errore: 'Usare lo slancio.' }),
  E({ id: 'face-pull', nome: 'Face pull al cavo', gruppo: 'Spalle', principali: ['spalle', 'schiena'], secondari: ['bicipiti'], modello: 'facePull', attrezzo: 'cavo', kgIniziale: 10, salto: 2.5,
    passi: ['Cavo all’altezza del viso, corda, pollici verso di te.', 'Tira verso gli occhi aprendo i gomiti, in alto e in fuori.', 'Tieni 1 secondo con le scapole strette, poi torna piano.'],
    errore: 'Troppo peso: se devi buttarti indietro col busto, scendi. Deve lavorare la parte dietro delle spalle.' }),
  E({ id: 'alzate-cavo', nome: 'Alzata laterale al cavo', gruppo: 'Spalle', principali: ['spalle'], secondari: [], modello: 'alzateCavo', attrezzo: 'cavo', kgIniziale: 5, salto: 1.25,
    passi: ['Cavo in basso, di fianco a te: prendi la maniglia con la mano più lontana, il cavo passa davanti alle gambe.', 'Gomito appena piegato: alza il braccio di lato fino all’altezza della spalla.', 'Scendi piano, in 2–3 secondi, senza far appoggiare il peso. Fai tutte le ripetizioni, poi cambia braccio.'],
    errore: 'Piegarsi di lato e alzare la spalla verso l’orecchio.' }),
  // Gambe
  E({ id: 'goblet-squat', nome: 'Goblet squat con kettlebell', gruppo: 'Gambe', principali: ['quadricipiti', 'glutei'], secondari: ['addominali'], modello: 'squat', attrezzo: 'manubri', kgIniziale: 8,
    passi: ['Kettlebell al petto, piedi un po’ più larghi delle spalle.', 'Scendi e risali.'], errore: 'Ginocchia che cadono verso l’interno.' }),
  E({ id: 'squat', nome: 'Squat con bilanciere', gruppo: 'Gambe', principali: ['quadricipiti', 'glutei'], secondari: ['femorali', 'lombari'], modello: 'squat', attrezzo: 'bilanciere', kgIniziale: 30,
    passi: ['Bilanciere sui trapezi, piedi larghi come le spalle.', 'Scendi portando indietro il bacino, ginocchia in linea con le punte.', 'Arriva con le cosce parallele al pavimento.', 'Risali spingendo con tutto il piede.'],
    errore: 'Ginocchia che cadono verso l’interno e talloni che si alzano.' }),
  E({ id: 'leg', nome: 'Leg press', gruppo: 'Gambe', principali: ['quadricipiti'], secondari: ['glutei', 'femorali', 'polpacci'], modello: 'leg', attrezzo: 'macchina', kgIniziale: 60,
    passi: ['Piedi a larghezza spalle a metà pedana.', 'Scendi finché le ginocchia sono a 90°.', 'Spingi coi talloni senza bloccare le ginocchia.'], errore: 'Staccare il bacino dallo schienale in basso.' }),
  E({ id: 'affondi', nome: 'Affondi con manubri', gruppo: 'Gambe', principali: ['quadricipiti', 'glutei'], secondari: ['femorali'], modello: 'affondi', attrezzo: 'manubri', kgIniziale: 6,
    passi: ['Un passo lungo in avanti.', 'Scendi finché il ginocchio dietro sfiora il pavimento.', 'Ginocchio davanti sopra la caviglia.', 'Torna su e cambia gamba.'], errore: 'Passo troppo corto: il ginocchio va oltre la punta.' }),
  E({ id: 'stacco', nome: 'Stacco rumeno', gruppo: 'Gambe', principali: ['femorali', 'glutei'], secondari: ['lombari', 'avambracci'], modello: 'stacco', attrezzo: 'bilanciere', kgIniziale: 30,
    passi: ['In piedi col bilanciere, ginocchia appena piegate.', 'Porta il bacino indietro scendendo con la schiena dritta.', 'Il bilanciere scorre vicino alle gambe.', 'Risali spingendo il bacino avanti.'],
    errore: 'Schiena curva: è l’errore che fa male.' }),
  E({ id: 'leg-curl', nome: 'Leg curl', gruppo: 'Gambe', principali: ['femorali'], secondari: ['polpacci'], modello: 'legcurl', attrezzo: 'macchina', kgIniziale: 20,
    passi: ['Sdraiato a pancia in giù, cuscinetto sopra le caviglie.', 'Piega le ginocchia portando i talloni verso i glutei.', 'Scendi piano.'], errore: 'Alzare il bacino dalla panca.' }),
  E({ id: 'leg-ext', nome: 'Leg extension', gruppo: 'Gambe', principali: ['quadricipiti'], secondari: [], modello: 'legext', attrezzo: 'macchina', kgIniziale: 20,
    passi: ['Schiena appoggiata, ginocchia all’asse della macchina.', 'Distendi le gambe fino in alto.', 'Tieni un secondo e scendi piano.'], errore: 'Slanciare il peso col corpo.' }),
  E({ id: 'polpacci', nome: 'Polpacci in piedi', gruppo: 'Gambe', principali: ['polpacci'], secondari: [], modello: 'polpacci', attrezzo: 'macchina', kgIniziale: 30,
    passi: ['Punte sul gradino, talloni fuori.', 'Sali più in alto che puoi.', 'Scendi lentamente sotto il gradino.'], errore: 'Fare movimenti piccoli e veloci.' }),
  E({ id: 'hip-thrust', nome: 'Hip thrust', gruppo: 'Gambe', principali: ['glutei'], secondari: ['femorali'], modello: 'hipthrust', attrezzo: 'bilanciere', kgIniziale: 30,
    passi: ['Scapole appoggiate alla panca, bilanciere sul bacino.', 'Spingi il bacino in alto finché il busto è dritto.', 'Stringi i glutei un secondo e scendi.'], errore: 'Inarcare la schiena invece di salire col bacino.' }),
  // Addome
  E({ id: 'plank', nome: 'Plank', gruppo: 'Addome', principali: ['addominali'], secondari: ['spalle', 'glutei'], modello: 'plank', attrezzo: 'corpo libero', kgIniziale: 0, aTempo: true,
    passi: ['Avambracci a terra sotto le spalle (oppure mani a terra, come nel disegno: va bene uguale).', 'Corpo dritto dalla testa ai talloni.', 'Stringi pancia e glutei, respira normalmente.'], errore: 'Bacino che si abbassa o sale troppo.' }),
  E({ id: 'crunch', nome: 'Crunch', gruppo: 'Addome', principali: ['addominali'], secondari: [], modello: 'crunch', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['Sdraiato, ginocchia piegate, mani sul petto.', 'Arrotola le spalle verso il bacino.', 'Scendi piano senza appoggiare del tutto la testa.'], errore: 'Tirare il collo con le mani.' }),
  E({ id: 'knee-tuck', nome: 'Knee tuck da seduto con kettlebell', gruppo: 'Addome', principali: ['addominali'], secondari: ['flessori dell’anca'], modello: 'ginocchiaKettlebell', attrezzo: 'manubri', kgIniziale: 6,
    passi: ['Seduto, kettlebell al petto, busto un po’ indietro.', 'Allunga le gambe e riportale al petto.'], errore: 'Schiena curva.' }),
  E({ id: 'russian-twist', nome: 'Russian twist con kettlebell', gruppo: 'Addome', principali: ['addominali'], secondari: [], modello: 'russianTwist', attrezzo: 'manubri', kgIniziale: 6,
    passi: ['Seduto, busto un po’ indietro, kettlebell al petto.', 'Ruota a destra e a sinistra.'], errore: 'Muovere solo le braccia.' }),
  E({ id: 'plank-laterale', nome: 'Plank laterale', gruppo: 'Addome', principali: ['addominali'], secondari: ['spalle', 'glutei'], modello: 'plankLaterale', attrezzo: 'corpo libero', kgIniziale: 0, aTempo: true,
    passi: ['Sul fianco, gomito sotto la spalla, gambe tese una sopra l’altra.', 'Alza il bacino finché il corpo è dritto.', 'Tieni la posizione respirando, poi cambia lato.'], errore: 'Bacino che scende verso terra.' }),
  E({ id: 'leg-raise', nome: 'Leg raise alla sbarra', gruppo: 'Addome', principali: ['addominali'], secondari: ['flessori dell’anca', 'avambracci'], modello: 'legRaise', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['Appeso alla sbarra, braccia tese, spalle attive.', 'Porta su le gambe (piegate o tese) fino all’altezza del bacino.', 'Scendi piano, senza dondolare.', 'Il disegno lo mostra da sdraiato a terra: è lo stesso movimento, più facile; puoi farlo così se alla sbarra non ce la fai.'], errore: 'Dondolare e usare lo slancio.' }),
  // Aggiunti per le schede importate
  E({ id: 'spinte-inclinate', nome: 'Spinte inclinate alla macchina', gruppo: 'Petto', principali: ['petto'], secondari: ['spalle', 'tricipiti'], modello: 'chestInclinata', attrezzo: 'macchina', kgIniziale: 20,
    passi: ['Regola il sedile: le maniglie all’altezza della parte alta del petto.', 'Schiena appoggiata, scapole strette.', 'Spingi in alto e in avanti senza bloccare i gomiti.', 'Torna giù piano, in 2–3 secondi.'],
    errore: 'Staccare le spalle dallo schienale e aprire troppo i gomiti.' }),
  E({ id: 'piegamenti', nome: 'Piegamenti', gruppo: 'Petto', principali: ['petto'], secondari: ['tricipiti', 'spalle', 'addominali'], modello: 'piegamenti', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['Mani poco più larghe delle spalle, corpo dritto.', 'Scendi col petto quasi a terra, gomiti a 45° dal busto.', 'Spingi e torna su senza far cadere il bacino.', 'Se è troppo difficile: ginocchia a terra o mani su una panca.'],
    errore: 'Bacino che cade e gomiti aperti a 90°.' }),
  E({ id: 'french-press', nome: 'French press con manubrio', gruppo: 'Tricipiti', principali: ['tricipiti'], secondari: [], modello: 'frenchPress', attrezzo: 'manubri', kgIniziale: 10,
    passi: ['Seduto, schiena dritta, un manubrio tenuto con due mani sopra la testa.', 'Gomiti fermi e vicini alla testa: scendi col manubrio dietro la nuca.', 'Risali fino a braccia tese.'], errore: 'Aprire i gomiti e inarcare la schiena.' }),
  E({ id: 'step-up', nome: 'Step-up con manubri', gruppo: 'Gambe', principali: ['quadricipiti', 'glutei'], secondari: ['femorali', 'polpacci'], modello: 'stepUp', attrezzo: 'manubri', kgIniziale: 6, salto: 2,
    passi: ['Un piede tutto appoggiato sullo step, manubri lungo i fianchi.', 'Spingi col tallone del piede sopra e sali fino a gamba tesa.', 'Non darti la spinta col piede a terra.', 'Scendi piano, prima la gamba che era dietro. Fai tutte le ripetizioni, poi cambia lato.'],
    errore: 'Spingere con la gamba che resta a terra o far cedere il ginocchio verso l’interno.' }),
  E({ id: 'ponte-glutei', nome: 'Ponte glutei', gruppo: 'Gambe', principali: ['glutei'], secondari: ['femorali'], modello: 'ponteGlutei', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['Sdraiato, ginocchia piegate, piedi a terra larghi come il bacino.', 'Spingi coi talloni e alza il bacino finché il corpo è dritto dalle spalle alle ginocchia.', 'Stringi i glutei 2 secondi in alto e scendi piano.'], errore: 'Inarcare la schiena invece di salire coi glutei.' }),
  // gambe a corpo libero, per la mini scheda dopo la corsa
  E({ id: 'alzate-fianco', nome: 'Alzate della gamba sul fianco', gruppo: 'Gambe', principali: ['glutei'], secondari: [], modello: 'alzateFianco', attrezzo: 'corpo libero', kgIniziale: 0, perGamba: true,
    passi: ['Sdraiato sul fianco, la gamba sotto piegata e quella sopra tesa.', 'Alza la gamba tesa, un po’ indietro, punta del piede in avanti.', 'Scendi piano. Finisci un lato, poi cambia.'], errore: 'Portare la gamba in avanti: deve restare in linea col corpo o poco dietro.' }),
  E({ id: 'polpacci-libero', nome: 'Polpacci a corpo libero', gruppo: 'Gambe', principali: ['polpacci'], secondari: [], modello: 'puntePiedi', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['In piedi, una mano al muro per l’equilibrio.', 'Sali sulle punte più in alto che puoi e resta un secondo.', 'Scendi in 3 secondi.'], errore: 'Rimbalzare veloce senza salire fino in cima.' }),
  E({ id: 'polpacci-piegati', nome: 'Polpacci a ginocchia piegate', gruppo: 'Gambe', principali: ['polpacci'], secondari: [], modello: 'polpacciPiegati', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['Mani al muro, ginocchia un po’ piegate e ferme.', 'Sali sulle punte senza distendere le ginocchia.', 'Scendi in 3 secondi.'], errore: 'Raddrizzare le ginocchia mentre sali.' }),
  E({ id: 'sedia-muro', nome: 'Sedia al muro', gruppo: 'Gambe', principali: ['quadricipiti'], secondari: ['glutei'], modello: 'sediaMuro', attrezzo: 'corpo libero', kgIniziale: 0, aTempo: true,
    passi: ['Schiena al muro, piedi avanti.', 'Scendi come se ti sedessi e resta fermo.', 'Peso su tutto il piede, respira.'], errore: 'Scendere troppo subito: se le ginocchia danno fastidio resta più in alto.' }),
  E({ id: 'ponte-una-gamba', nome: 'Ponte su una gamba', gruppo: 'Gambe', principali: ['glutei'], secondari: ['femorali'], modello: 'ponteUnaGamba', attrezzo: 'corpo libero', kgIniziale: 0, perGamba: true,
    passi: ['Sdraiato, un piede a terra e l’altra gamba tesa.', 'Spingi sul tallone e alza il bacino.', 'Resta un secondo in alto e scendi piano. Poi cambia gamba.'], errore: 'Bacino che pende da un lato. Se è troppo, usa tutte e due le gambe.' }),
  E({ id: 'gradino', nome: 'Discesa lenta dal gradino', gruppo: 'Gambe', principali: ['quadricipiti'], secondari: ['glutei'], modello: 'gradino', attrezzo: 'corpo libero', kgIniziale: 0, perGamba: true,
    passi: ['In piedi su un gradino basso, un piede nel vuoto.', 'Piega la gamba d’appoggio in 3 secondi finché il tallone sfiora terra.', 'Risali. Finisci una gamba, poi cambia.'], errore: 'Ginocchio che cade in dentro. Se dà fastidio, usa un gradino più basso o saltalo.' }),
  E({ id: 'clamshell', nome: 'Clamshell con elastico', gruppo: 'Gambe', principali: ['glutei'], secondari: [], modello: 'clamshell', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['Sdraiato su un fianco, ginocchia piegate, elastico sopra le ginocchia.', 'Piedi uniti: apri il ginocchio di sopra come una conchiglia.', 'Il bacino resta fermo, non ruotare all’indietro.', 'Torna piano. Fai tutte le ripetizioni, poi cambia lato.'],
    errore: 'Ruotare il bacino invece di aprire l’anca.' }),
  E({ id: 'camminata-laterale', nome: 'Camminata laterale con elastico', gruppo: 'Gambe', principali: ['glutei'], secondari: ['quadricipiti'], modello: 'camminataLaterale', attrezzo: 'corpo libero', kgIniziale: 0,
    passi: ['Elastico sopra le ginocchia o alle caviglie, gambe un po’ piegate.', 'Fai un passo di lato, poi avvicina l’altro piede senza far chiudere le ginocchia.', 'Busto dritto, elastico sempre in tensione.', 'Fai i passi indicati, poi torna dall’altra parte.'],
    errore: 'Ginocchia che cadono verso l’interno.' }),
  // Aggiunti per la tua palestra
  E({ id: 'wide-chest', nome: 'Wide chest press', gruppo: 'Petto', principali: ['petto'], secondari: ['spalle', 'tricipiti'], modello: 'chest', attrezzo: 'macchina', kgIniziale: 20,
    passi: ['Macchina a braccia separate con presa larga: regola il sedile con le maniglie all’altezza del petto.', 'Schiena appoggiata, scapole strette.', 'Spingi avanti senza bloccare i gomiti, sentendo il petto che si stringe.', 'Torna piano finché senti allungare il petto.'],
    errore: 'Staccare le spalle dallo schienale e fare il salto di peso troppo grande (meglio 2,5 kg per lato alla volta).' }),
  E({ id: 'leg-curl-seduto', nome: 'Leg curl da seduto', gruppo: 'Gambe', principali: ['femorali'], secondari: ['polpacci'], modello: 'legCurlSeduto', attrezzo: 'macchina', kgIniziale: 25,
    passi: ['Siediti con la schiena appoggiata e le ginocchia allineate al perno della macchina.', 'Rullo sotto, sopra le caviglie; abbassa il rullo sopra le cosce e tieni le maniglie.', 'Spingi i talloni in basso e indietro fin sotto il sedile.', 'Torna su piano, in 2–3 secondi.'],
    errore: 'Ginocchia non allineate al perno e risalita veloce.' }),
  E({ id: 'palla-medica', nome: 'Lanci della palla medica a terra', gruppo: 'Addome', principali: ['addominali'], secondari: ['spalle', 'dorsali'], modello: 'pallaMedica', attrezzo: 'corpo libero', kgIniziale: 6,
    passi: ['In piedi, piedi larghi come le spalle, palla sopra la testa a braccia tese.', 'Stringi gli addominali e lanciala con forza a terra davanti ai piedi, piegando anche/ginocchia.', 'Riprendila (se rimbalza poco piegati con la schiena dritta) e ripeti.'],
    errore: 'Piegare la schiena tonda per raccogliere la palla.' }),
]

/** Gli esercizi aggiunti da te, nello stesso formato del catalogo. */
export function daPersonale(p: EsercizioPersonale): Esercizio {
  return {
    id: p.id,
    nome: p.nome,
    gruppo: p.gruppo || 'Altro',
    principali: p.principali,
    secondari: p.secondari,
    modello: p.attrezzo && p.attrezzo.startsWith('figura:') ? p.attrezzo.slice(7) : undefined,
    attrezzo: 'macchina',
    passi: p.passi,
    errore: '',
    kgIniziale: 10,
    salto: 2.5,
    personale: true,
  }
}

const PER_ID = new Map(ESERCIZI.map((e) => [e.id, e]))
let personali = new Map<string, Esercizio>()

/** Aggiorna l'elenco degli esercizi personali (lo fa l'app quando cambiano). */
export function impostaPersonali(lista: EsercizioPersonale[]) {
  personali = new Map(lista.filter((p) => p.categoria === 'palestra').map((p) => [p.id, daPersonale(p)]))
}

export const trovaEsercizio = (id: string): Esercizio | undefined => PER_ID.get(id) ?? personali.get(id)
export const tuttiGliEsercizi = (): Esercizio[] => [...ESERCIZI, ...personali.values()]
export const GRUPPI = ['Petto', 'Schiena', 'Spalle', 'Bicipiti', 'Tricipiti', 'Gambe', 'Addome']

/** Cerca per nome, gruppo o muscolo («spalle», «panca», «glutei»…). */
export function cercaEsercizi(testo: string, lista = tuttiGliEsercizi()): Esercizio[] {
  const t = testo.trim().toLowerCase()
  if (!t) return lista
  return lista.filter((e) => [e.nome, e.gruppo, e.attrezzo, ...e.principali, ...e.secondari].some((x) => x.toLowerCase().includes(t)))
}
