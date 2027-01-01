import { testo } from '../../app/versione'
import type { EsercizioPersonale } from '../../db/db'

export type Livello = 1 | 2 | 3
export const NOMI_LIVELLO: Record<Livello, string> = { 1: 'Principiante', 2: 'Intermedio', 3: 'Avanzato' }

/**
 * Un movimento di riscaldamento, stretching o mobilità.
 * - dinamico: prima della corsa, a ripetizioni, in movimento (non si tiene la posizione)
 * - statico: dopo la corsa, posizione tenuta a muscoli caldi
 * - mobilita: per articolazioni (anche, caviglie, schiena), in qualsiasi giorno
 * - palestra: allungamenti tenuti per la parte alta, dopo i pesi
 * - forza: esercizi leggeri per ginocchia, anche, scapole e postura
 */
export interface Movimento {
  id: string
  nome: string
  tipo: 'dinamico' | 'statico' | 'mobilita' | 'palestra' | 'forza'
  livello: Livello
  zona: string
  principali: string[]
  modello?: string
  /** Secondi (per lato se perLato) oppure ripetizioni. */
  secondi?: number
  ripetizioni?: number
  perLato?: boolean
  passi: string[]
  attenzione: string
  personale?: boolean
}

const TUTTI: Movimento[] = [
  // ---------- prima della corsa: riscaldamento dinamico ----------
  { id: 'braccia', nome: 'Cerchi con le braccia', tipo: 'dinamico', livello: 1, zona: 'Spalle', principali: ['spalle'], modello: 'braccia', ripetizioni: 10,
    passi: ['In piedi, braccia tese.', 'Fai grandi cerchi in avanti, poi all’indietro.'], attenzione: 'Movimento ampio ma morbido, senza scatti.' },
  { id: 'cerchi-anche', nome: 'Cerchi con le anche', tipo: 'dinamico', livello: 1, zona: 'Anche', principali: ['glutei', 'flessori dell’anca'], modello: 'cerchiAnche', ripetizioni: 10,
    passi: ['Mani sui fianchi, piedi larghi come le spalle.', 'Disegna cerchi ampi col bacino, 5 per verso.'], attenzione: 'Le spalle restano ferme.' },
  { id: 'ginocchia-petto', nome: 'Ginocchia al petto camminando', tipo: 'dinamico', livello: 1, zona: 'Anche e glutei', principali: ['glutei'], modello: 'ginocchiaPetto', ripetizioni: 8, perLato: true,
    passi: ['Cammina e a ogni passo porta un ginocchio al petto.', 'Abbraccialo un istante salendo sulla punta dell’altro piede.'], attenzione: 'Schiena dritta, sguardo avanti.' },
  { id: 'calciata', nome: 'Calciata dietro', tipo: 'dinamico', livello: 1, zona: 'Quadricipiti', principali: ['quadricipiti'], modello: 'calciata', secondi: 30,
    passi: ['Corri sul posto piano.', 'Porta i talloni verso i glutei a ogni passo.'], attenzione: 'Appoggio leggero sull’avampiede.' },
  { id: 'punte-piedi', nome: 'Salite sulle punte', tipo: 'dinamico', livello: 1, zona: 'Polpacci e caviglie', principali: ['polpacci'], modello: 'puntePiedi', ripetizioni: 15,
    passi: ['In piedi, sali sulle punte e scendi.', 'Ritmo regolare, senza rimbalzare.'], attenzione: 'Utile se hai i polpacci rigidi: non saltarlo.' },
  { id: 'slanci', nome: 'Slanci della gamba', tipo: 'dinamico', livello: 2, zona: 'Femorali e anche', principali: ['femorali', 'flessori dell’anca'], modello: 'slanci', ripetizioni: 10, perLato: true,
    passi: ['Una mano al muro.', 'Slancia la gamba avanti e indietro, sempre più in alto.'], attenzione: 'Il busto resta fermo e dritto.' },
  { id: 'affondo-camminato', nome: 'Affondi camminati', tipo: 'dinamico', livello: 2, zona: 'Gambe', principali: ['quadricipiti', 'glutei'], modello: 'affondoCamminato', ripetizioni: 8, perLato: true,
    passi: ['Passo lungo in avanti, scendi col ginocchio dietro.', 'Risali e fai il passo con l’altra gamba.'], attenzione: 'Ginocchio davanti sopra la caviglia.' },
  { id: 'skip', nome: 'Skip (ginocchia alte)', tipo: 'dinamico', livello: 3, zona: 'Tutta la gamba', principali: ['flessori dell’anca', 'polpacci'], modello: 'skip', secondi: 20,
    passi: ['Corri sul posto portando le ginocchia all’altezza dei fianchi.', 'Braccia che seguono il ritmo.'], attenzione: 'Fallo per ultimo: alza i battiti prima di partire.' },

  // ---------- dopo la corsa: stretching statico ----------
  { id: 'quadricipite', nome: 'Allungamento quadricipiti', tipo: 'statico', livello: 1, zona: 'Davanti della coscia', principali: ['quadricipiti'], modello: 'quadricipite', secondi: 30, perLato: true,
    passi: ['In piedi, prendi la caviglia e porta il tallone al gluteo.', 'Ginocchia vicine, bacino leggermente in avanti.', 'Appoggiati al muro se serve.'], attenzione: 'Tensione piacevole, mai dolore.' },
  { id: 'polpaccio-muro', nome: 'Polpaccio al muro', tipo: 'statico', livello: 1, zona: 'Polpaccio', principali: ['polpacci'], modello: 'polpaccioMuro', secondi: 30, perLato: true,
    passi: ['Mani al muro, una gamba indietro tesa.', 'Tallone dietro ben a terra.', 'Porta il peso in avanti finché senti tirare il polpaccio.'], attenzione: 'Punta del piede dietro dritta, non girata in fuori.' },
  { id: 'femorali-seduto', nome: 'Femorali da seduto', tipo: 'statico', livello: 1, zona: 'Dietro della coscia', principali: ['femorali'], modello: 'femoraliSeduto', secondi: 30,
    passi: ['Seduto, gambe tese davanti.', 'Allunga le mani verso i piedi con la schiena il più dritta possibile.'], attenzione: 'Meglio ginocchia un po’ piegate che schiena curva.' },
  { id: 'flessori', nome: 'Flessori dell’anca in affondo', tipo: 'statico', livello: 1, zona: 'Davanti dell’anca', principali: ['flessori dell’anca'], modello: 'flessori', secondi: 30, perLato: true,
    passi: ['Un ginocchio a terra, l’altro piede davanti.', 'Spingi piano il bacino in avanti.', 'Stringi il gluteo della gamba dietro.'], attenzione: 'Metti un asciugamano sotto il ginocchio.' },
  { id: 'bambino', nome: 'Posizione del bambino', tipo: 'statico', livello: 1, zona: 'Schiena', principali: ['lombari', 'dorsali'], modello: 'bambino', secondi: 40,
    passi: ['In ginocchio, siediti sui talloni.', 'Allunga le braccia avanti e appoggia la fronte a terra.', 'Respira lento con la pancia.'], attenzione: 'Se le ginocchia fanno male, allarga le gambe.' },
  { id: 'figura4', nome: 'Glutei a figura 4', tipo: 'statico', livello: 2, zona: 'Glutei', principali: ['glutei'], modello: 'figura4', secondi: 30, perLato: true,
    passi: ['Sdraiato, una caviglia sopra il ginocchio opposto.', 'Tira verso di te la gamba di sotto.'], attenzione: 'Testa e spalle restano a terra.' },
  { id: 'farfalla', nome: 'Farfalla (adduttori)', tipo: 'statico', livello: 2, zona: 'Interno coscia', principali: ['adduttori'], modello: 'farfalla', secondi: 30,
    passi: ['Seduto, piante dei piedi unite.', 'Lascia scendere le ginocchia verso terra.', 'Puoi spingere piano coi gomiti.'], attenzione: 'Schiena dritta.' },
  { id: 'piccione', nome: 'Piccione', tipo: 'statico', livello: 3, zona: 'Glutei e anche', principali: ['glutei', 'flessori dell’anca'], modello: 'piccione', secondi: 45, perLato: true,
    passi: ['Da quadrupedia, porta un ginocchio avanti tra le mani, stinco di traverso.', 'Distendi l’altra gamba indietro.', 'Scendi col busto finché senti il gluteo.'], attenzione: 'Se il ginocchio fa male torna alla figura 4.' },

  // ---------- dopo la palestra: stretching per la parte alta ----------
  { id: 'appeso', nome: 'Appeso alla sbarra', tipo: 'palestra', livello: 1, zona: 'Dorsali e spalle', principali: ['dorsali', 'spalle'], modello: 'appeso', secondi: 20,
    passi: ['Prendi la sbarra un po’ più larga delle spalle e lasciati appendere, piedi che sfiorano terra se serve.', 'Spalle rilassate, lascia allungare i fianchi.', 'Respira lento.'], attenzione: 'Ottimo dopo le trazioni. Se le mani cedono, scendi prima.' },
  { id: 'petto-muro', nome: 'Petto al muro', tipo: 'palestra', livello: 1, zona: 'Petto e spalla davanti', principali: ['petto', 'spalle'], modello: 'pettoMuro', secondi: 30, perLato: true,
    passi: ['Di fianco al muro (o a un montante), braccio teso all’indietro, mano all’altezza della spalla.', 'Ruota piano il busto dalla parte opposta finché senti tirare il petto.'], attenzione: 'Niente strappi: se senti la spalla davanti pizzicare, abbassa la mano.' },
  { id: 'spalla-incrociata', nome: 'Spalla incrociata', tipo: 'palestra', livello: 1, zona: 'Spalla dietro', principali: ['spalle'], modello: 'spallaIncrociata', secondi: 30, perLato: true,
    passi: ['Porta un braccio teso davanti al petto, verso la spalla opposta.', 'Con l’altra mano tiralo piano sopra il gomito.'], attenzione: 'Spalle basse, lontane dalle orecchie.' },
  { id: 'tricipite', nome: 'Tricipite dietro la testa', tipo: 'palestra', livello: 1, zona: 'Tricipiti', principali: ['tricipiti'], modello: 'tricipiteTesta', secondi: 30, perLato: true,
    passi: ['Alza un braccio e piega il gomito: la mano scende dietro la nuca.', 'Con l’altra mano spingi piano il gomito verso la testa.'], attenzione: 'Schiena dritta, non inarcarla.' },
  { id: 'bicipiti-muro', nome: 'Bicipiti al muro', tipo: 'palestra', livello: 2, zona: 'Bicipiti e avambracci', principali: ['bicipiti', 'avambracci'], modello: 'bicipitiMuro', secondi: 30, perLato: true,
    passi: ['Di fianco al muro, braccio teso indietro a metà altezza, pollice in giù e palmo contro il muro.', 'Ruota il busto dalla parte opposta finché senti tirare il bicipite.'], attenzione: 'Gomito teso ma non bloccato.' },
  { id: 'dorsali-laterale', nome: 'Allungamento laterale', tipo: 'palestra', livello: 3, zona: 'Dorsali e fianchi', principali: ['dorsali'], modello: 'laterale', secondi: 30, perLato: true,
    passi: ['In piedi, gambe incrociate, un braccio sopra la testa.', 'Piegati di lato dalla parte opposta, allungando il braccio in alto e in fuori.'], attenzione: 'Il bacino resta fermo, non ruotare il busto.' },

  // ---------- mobilità ----------
  { id: 'gatto-mucca', nome: 'Gatto e mucca', tipo: 'mobilita', livello: 1, zona: 'Schiena', principali: ['lombari', 'schiena'], modello: 'gattoMucca', ripetizioni: 10,
    passi: ['A quattro zampe, mani sotto le spalle.', 'Inspirando inarca la schiena e guarda avanti.', 'Espirando arrotondala e guarda l’ombelico.'], attenzione: 'Movimento lento, segui il respiro.' },
  { id: 'caviglia-muro', nome: 'Caviglia al muro', tipo: 'mobilita', livello: 1, zona: 'Caviglie', principali: ['polpacci'], modello: 'cavigliaMuro', ripetizioni: 10, perLato: true,
    passi: ['In ginocchio davanti al muro, piede davanti a una mano di distanza.', 'Porta il ginocchio a toccare il muro senza alzare il tallone.', 'Allontana il piede un po’ alla volta.'], attenzione: 'Utilissimo per chi corre: caviglie mobili = meno guai ai polpacci.' },
  { id: 'ponte', nome: 'Ponte per i glutei', tipo: 'forza', livello: 1, zona: 'Glutei e bacino', principali: ['glutei'], modello: 'ponte', ripetizioni: 12,
    passi: ['Sdraiato, ginocchia piegate, piedi a terra.', 'Alza il bacino finché il corpo è dritto.', 'Tieni 2 secondi e scendi.'], attenzione: 'Spingi coi talloni.' },
  { id: 'toraciche', nome: 'Libro aperto (rotazioni del busto)', tipo: 'mobilita', livello: 1, zona: 'Schiena alta', principali: ['schiena'], modello: 'toraciche', ripetizioni: 8, perLato: true,
    passi: ['Sdraiato su un fianco, ginocchia piegate, braccia tese davanti.', 'Apri il braccio di sopra come la pagina di un libro.', 'Segui la mano con lo sguardo e torna.'], attenzione: 'Le ginocchia restano unite e a terra.' },
  { id: 'cane-giu', nome: 'Cane a testa in giù', tipo: 'statico', livello: 2, zona: 'Polpacci, femorali e spalle', principali: ['femorali', 'polpacci'], modello: 'caneGiu', secondi: 30,
    passi: ['Da quadrupedia alza il bacino formando una V rovesciata.', 'Spingi i talloni verso terra, un piede alla volta.'], attenzione: 'Ginocchia piegate se i femorali tirano troppo.' },
  { id: 'squat-profondo', nome: 'Squat profondo, apri le ginocchia', tipo: 'mobilita', livello: 2, zona: 'Anche e caviglie', principali: ['adduttori', 'glutei'], modello: 'squatProfondo', ripetizioni: 6,
    passi: ['Scendi piano fin dove stai comodo, talloni a terra.', 'Coi gomiti spingi le ginocchia in fuori per 2 secondi.', 'Risali.'], attenzione: 'Se senti il ginocchio, tieniti a qualcosa e scendi solo a metà.' },
  { id: 'ponte-una-gamba', nome: 'Ponte su una gamba', tipo: 'forza', livello: 3, zona: 'Glutei', principali: ['glutei'], modello: 'ponteUnaGamba', ripetizioni: 8, perLato: true,
    passi: ['Come il ponte, ma con una gamba tesa in aria.', 'Il bacino resta dritto, non si inclina.'], attenzione: 'Ottimo per la stabilità nella corsa.' },
  { id: 'grande-allungamento', nome: 'Il grande allungamento', tipo: 'mobilita', livello: 3, zona: 'Tutto il corpo', principali: ['flessori dell’anca', 'schiena'], modello: 'grandeAllungamento', ripetizioni: 5, perLato: true,
    passi: ['Affondo lungo, mano opposta a terra.', 'Ruota il busto e porta l’altro braccio al cielo.', 'Torna, cambia lato.'], attenzione: 'Ottimo anche come riscaldamento completo.' },

  // ---------- prima della corsa e prima dei pesi ----------
  { id: 'slanci-laterali', nome: 'Slanci laterali', tipo: 'dinamico', livello: 1, zona: 'Interno coscia e anche', principali: ['adduttori', 'glutei'], modello: 'slanciLaterali', ripetizioni: 10, perLato: true,
    passi: ['In piedi, una mano al muro.', 'Porta la gamba in fuori e poi incrociala davanti all’altra.', 'Ogni slancio un po’ più ampio.'], attenzione: 'Il busto resta dritto: si muove solo la gamba.' },
  { id: 'affondo-dietro', nome: 'Affondo indietro con allungo', tipo: 'dinamico', livello: 1, zona: 'Anche e cosce', principali: ['flessori dell’anca', 'glutei', 'quadricipiti'], modello: 'affondoDietro', ripetizioni: 6, perLato: true,
    passi: ['Fai un passo indietro e scendi piano.', 'In basso porta le braccia in alto e stringi il gluteo della gamba dietro.', 'Torna su spingendo col piede davanti.'], attenzione: 'Il passo indietro carica meno il ginocchio di quello in avanti. Scendi solo fin dove è comodo.' },
  { id: 'marcia', nome: 'Marcia a ginocchia alte', tipo: 'dinamico', livello: 1, zona: 'Anche, piedi e coordinazione', principali: ['flessori dell’anca', 'polpacci'], modello: 'marcia', ripetizioni: 10, perLato: true,
    passi: ['Cammina sul posto portando un ginocchio all’altezza dell’anca.', 'Sali sulla punta del piede che resta a terra.', 'Braccia come quando corri.'], attenzione: 'Alto e dritto, come tirato da un filo sulla testa.' },
  { id: 'piegamenti-scapole', nome: 'Piegamenti delle scapole', tipo: 'dinamico', livello: 1, zona: 'Scapole e spalle', principali: ['spalle', 'schiena'], modello: 'piegamentiScapole', ripetizioni: 10,
    passi: ['In posizione di plank, braccia tese. Se è dura, ginocchia a terra.', 'Senza piegare i gomiti lascia avvicinare le scapole.', 'Poi spingi via il pavimento e allontanale.'], attenzione: 'Si muovono solo le scapole, di pochi centimetri. Sveglia il muscolo che tiene ferma la spalla in dip e trazioni.' },
  { id: 'squat-alto', nome: 'Squat con le braccia in alto', tipo: 'dinamico', livello: 1, zona: 'Caviglie, anche e schiena alta', principali: ['quadricipiti', 'glutei'], modello: 'squatAlto', ripetizioni: 8,
    passi: ['Braccia tese in alto, piedi larghi come le spalle.', 'Scendi piano tenendo il petto alto.', 'Risali spingendo con tutto il piede.'], attenzione: 'Ginocchia nella direzione delle punte. Fermati prima del dolore: anche metà discesa va bene.' },
  { id: 'cerniera', nome: 'Inchino con le anche', tipo: 'dinamico', livello: 1, zona: 'Femorali e schiena', principali: ['femorali', 'glutei'], modello: 'cerniera', ripetizioni: 10,
    passi: ['In piedi, braccia incrociate sul petto, ginocchia appena morbide.', 'Manda indietro il sedere e inclina il busto a schiena dritta.', 'Torna su stringendo i glutei.'], attenzione: 'Il movimento viene dalle anche, non dalla schiena.' },
  { id: 'sospensione-attiva', nome: 'Sospensione attiva alla sbarra', tipo: 'dinamico', livello: 2, zona: 'Scapole e dorsali', principali: ['dorsali', 'schiena'], modello: 'sospensioneAttiva', ripetizioni: 8,
    passi: ['Appeso alla sbarra a braccia tese.', 'Senza piegare i gomiti abbassa le spalle, lontano dalle orecchie.', 'Tieni 1 secondo e rilascia piano.'], attenzione: 'È l’inizio giusto di ogni trazione. Se la spalla fa male tieni i piedi appoggiati.' },

  // ---------- mobilità: sempre in movimento ----------
  { id: 'scivolamenti-muro', nome: 'Scivolamenti al muro', tipo: 'mobilita', livello: 1, zona: 'Spalle e scapole', principali: ['spalle', 'schiena'], modello: 'scivolamentiMuro', ripetizioni: 10,
    passi: ['Schiena al muro, braccia a «W»: gomiti piegati, dorso delle mani verso il muro.', 'Fai salire le braccia fino a una «Y».', 'Scendi piano tirando giù le scapole.'], attenzione: 'Le costole restano basse: non inarcare la schiena. Se le mani non toccano il muro non forzare.' },
  { id: 'bastone-sopra', nome: 'Asciugamano sopra la testa', tipo: 'mobilita', livello: 1, zona: 'Spalle', principali: ['spalle', 'petto'], modello: 'bastoneSopra', ripetizioni: 10,
    passi: ['In piedi, un asciugamano (o l’elastico lungo) teso tra le mani, presa molto larga.', 'Porta le braccia tese davanti e poi sopra la testa.', 'Se arrivi comodo vai un po’ dietro, poi torna piano.'], attenzione: 'Più la presa è larga, più è facile: stringila di un dito alla volta nelle settimane. Non inarcare la schiena.' },
  { id: 'scala-muro', nome: 'Le dita salgono sul muro', tipo: 'mobilita', livello: 1, zona: 'Spalle', principali: ['spalle', 'dorsali'], modello: 'scalaMuro', ripetizioni: 6, perLato: true,
    passi: ['Davanti al muro, una mano appoggiata.', 'Cammina con le dita verso l’alto, più su che puoi.', 'In cima respira 2 volte e scendi piano.'], attenzione: 'La spalla resta lontana dall’orecchio. Segna mentalmente dove arrivi: nelle settimane deve salire.' },
  { id: 'mento-dietro', nome: 'Mento indietro', tipo: 'mobilita', livello: 1, zona: 'Collo e postura', principali: ['schiena'], modello: 'mentoDietro', ripetizioni: 10,
    passi: ['In piedi con la schiena al muro, sguardo dritto.', 'Porta indietro il mento, come per fare il doppio mento.', 'Tieni 3 secondi e rilascia.'], attenzione: 'La testa scivola indietro, non si piega in alto o in basso. Il muro serve da guida.' },
  { id: 'torsione-quadrupedia', nome: 'Torsione a quattro zampe', tipo: 'mobilita', livello: 1, zona: 'Schiena alta', principali: ['schiena'], modello: 'torsioneQuadrupedia', ripetizioni: 8, perLato: true,
    passi: ['A quattro zampe, una mano dietro la testa.', 'Porta il gomito verso l’altro braccio.', 'Poi aprilo verso il soffitto seguendolo con lo sguardo.'], attenzione: 'Il bacino resta fermo: gira solo la parte alta della schiena.' },
  { id: 'cerchio-anca', nome: 'Cerchio dell’anca', tipo: 'mobilita', livello: 1, zona: 'Anche', principali: ['glutei', 'flessori dell’anca'], modello: 'cerchioAnca', ripetizioni: 5, perLato: true,
    passi: ['In piedi, una mano al muro. Alza il ginocchio davanti a te.', 'Aprilo di lato, poi portalo dietro e torna giù.', 'Disegna il cerchio più grande che riesci, lento.'], attenzione: 'Il resto del corpo è una statua: lavora solo l’anca.' },
  { id: 'dondolio', nome: 'Dondolio a quattro zampe', tipo: 'mobilita', livello: 1, zona: 'Anche e schiena', principali: ['glutei', 'lombari'], modello: 'dondolio', ripetizioni: 10,
    passi: ['A quattro zampe, mani sotto le spalle.', 'Porta il sedere verso i talloni tenendo la schiena dritta.', 'Torna avanti.'], attenzione: 'Cuscino sotto le ginocchia. Vai indietro solo fin dove il ginocchio è comodo.' },
  { id: 'estensione-toracica', nome: 'Apri la schiena alta', tipo: 'mobilita', livello: 1, zona: 'Schiena alta e petto', principali: ['schiena', 'petto'], modello: 'estensioneToracica', ripetizioni: 8,
    passi: ['Sdraiato con un asciugamano arrotolato di traverso sotto le scapole.', 'Inspira e porta le braccia oltre la testa.', 'Espira e torna.'], attenzione: 'L’asciugamano sta sotto le scapole, mai sotto la zona lombare.' },

  // ---------- allungamenti tenuti, solo a muscoli caldi o la sera ----------
  { id: 'soleo-muro', nome: 'Polpaccio basso al muro', tipo: 'statico', livello: 1, zona: 'Polpaccio profondo e tendine', principali: ['polpacci'], modello: 'soleoMuro', secondi: 30, perLato: true,
    passi: ['Come il polpaccio al muro, ma piega anche il ginocchio dietro.', 'Tallone a terra, spingi il ginocchio verso la punta del piede.'], attenzione: 'Allunga il soleo, il muscolo che lavora di più quando corri piano.' },
  { id: 'femorali-supino', nome: 'Femorali da sdraiato', tipo: 'statico', livello: 1, zona: 'Dietro della coscia', principali: ['femorali'], modello: 'femoraliSupino', secondi: 30, perLato: true,
    passi: ['Sdraiato, un asciugamano attorno al piede.', 'Alza la gamba e raddrizzala piano.', 'L’altra gamba resta a terra.'], attenzione: 'Meglio che da seduto: la schiena resta ferma e ben appoggiata.' },
  { id: 'cucciolo', nome: 'Posizione del cucciolo', tipo: 'palestra', livello: 1, zona: 'Dorsali e spalle', principali: ['dorsali', 'spalle'], modello: 'cucciolo', secondi: 30,
    passi: ['In ginocchio, sedere alto sopra le ginocchia.', 'Cammina con le mani in avanti e lascia scendere il petto.', 'Respira lento.'], attenzione: 'Se pizzica sopra la spalla, allarga le mani e gira i pollici in su.' },
  { id: 'respiro', nome: 'Respiro di pancia, gambe su', tipo: 'statico', livello: 1, zona: 'Diaframma e schiena', principali: ['addominali'], modello: 'respiro', secondi: 60,
    passi: ['Sdraiato, polpacci appoggiati su una sedia.', 'Inspira dal naso in 4 secondi gonfiando la pancia.', 'Espira dalla bocca in 6 secondi, lasciando scendere le costole.'], attenzione: 'Non è allungamento: serve a far capire al corpo che la giornata è finita.' },
  { id: 'gambe-muro', nome: 'Gambe al muro', tipo: 'statico', livello: 1, zona: 'Gambe e schiena', principali: ['femorali', 'polpacci'], modello: 'gambeMuro', secondi: 90,
    passi: ['Sdraiato, gambe su contro il muro.', 'Braccia lungo i fianchi, chiudi gli occhi.', 'Respira piano.'], attenzione: 'Se tira dietro le cosce allontana un po’ il sedere dal muro.' },

  // rullo ed elastico: in palestra ci sono
  { id: 'rullo-schiena', nome: 'Schiena alta sul rullo', tipo: 'mobilita', livello: 1, zona: 'Schiena alta', principali: ['schiena'], modello: 'rulloSchiena', ripetizioni: 8,
    passi: ['Rullo di traverso sotto le scapole, sedere a terra, mani dietro la testa.', 'Lascia andare piano la schiena alta all’indietro, sopra il rullo.', 'Torna su e sposta il rullo di due dita ogni 2-3 volte.'], attenzione: 'Mai sotto la zona lombare né sotto il collo. Senza rullo: un asciugamano arrotolato.' },
  { id: 'rullo-cosce', nome: 'Cosce sul rullo', tipo: 'palestra', livello: 1, zona: 'Quadricipiti', principali: ['quadricipiti'], modello: 'rulloCosce', secondi: 40, perLato: true,
    passi: ['A pancia in giù sugli avambracci, il rullo sotto una coscia.', 'Scorri piano dall’anca fino a poco sopra il ginocchio.', 'Dove senti più duro fermati e respira 3 volte.'], attenzione: 'Non passare sul ginocchio. Deve essere sopportabile: se stringi i denti, metti meno peso.' },
  { id: 'rullo-polpacci', nome: 'Polpacci sul rullo', tipo: 'palestra', livello: 1, zona: 'Polpacci', principali: ['polpacci'], modello: 'rulloPolpacci', secondi: 30, perLato: true,
    passi: ['Seduto, mani dietro, il rullo sotto un polpaccio.', 'Scorri piano da sopra la caviglia a sotto il ginocchio.', 'Gira un po’ il piede in dentro e in fuori.'], attenzione: 'Non passare dietro al ginocchio. Per premere meno tieni il sedere a terra.' },
  { id: 'elastico-dorsali', nome: 'Spalla aperta con l’elastico', tipo: 'palestra', livello: 1, zona: 'Dorsali e spalle', principali: ['dorsali', 'spalle'], modello: 'elasticoDorsali', secondi: 30, perLato: true,
    passi: ['Elastico lungo agganciato in alto, infila una mano.', 'Fai due passi indietro e piegati avanti con il sedere indietro.', 'Lascia che l’elastico ti allunghi il braccio, respira.'], attenzione: 'Si sente sotto l’ascella, non in cima alla spalla: se pizzica, abbassa l’aggancio. Senza elastico: tieniti a un palo.' },
  { id: 'passi-elastico', nome: 'Passi di lato con l’elastico', tipo: 'dinamico', livello: 1, zona: 'Fianchi e glutei', principali: ['glutei'], modello: 'passiElastico', ripetizioni: 10, perLato: true,
    passi: ['Elastico corto appena sopra le ginocchia, gambe un po’ piegate.', 'Fai un passo di lato e richiama l’altro piede piano.', 'Tieni sempre l’elastico in tensione.'], attenzione: 'Le ginocchia guardano le punte dei piedi, non cedono in dentro.' },

  // ---------- forza leggera: ginocchia, anche, scapole ----------
  { id: 'sedia-muro', nome: 'Sedia al muro', tipo: 'forza', livello: 1, zona: 'Ginocchia', principali: ['quadricipiti'], modello: 'sediaMuro', secondi: 45,
    passi: ['Schiena al muro, piedi avanti.', 'Scendi come se ti sedessi su una sedia e resta lì.', 'Peso su tutto il piede.'], attenzione: 'Più stai alto, meno carichi il ginocchio. Parti alto e scendi nelle settimane.' },
  { id: 'gamba-tesa', nome: 'Alzate della gamba tesa', tipo: 'forza', livello: 1, zona: 'Ginocchia', principali: ['quadricipiti'], modello: 'gambaTesa', ripetizioni: 10, perLato: true,
    passi: ['Sdraiato, una gamba piegata e l’altra tesa.', 'Stringi forte la coscia della gamba tesa e alzala fino all’altro ginocchio.', 'Tieni 2 secondi e scendi piano.'], attenzione: 'Rinforza la coscia senza piegare il ginocchio: è la scelta giusta anche nei giorni in cui lo senti.' },
  { id: 'gradino', nome: 'Discesa lenta dal gradino', tipo: 'forza', livello: 2, zona: 'Ginocchia e anche', principali: ['quadricipiti', 'glutei'], modello: 'gradino', ripetizioni: 8, perLato: true,
    passi: ['Su un gradino basso con una gamba sola, l’altra davanti nel vuoto.', 'Scendi in 3 secondi finché il tallone sfiora terra.', 'Risali spingendo con la gamba sul gradino.'], attenzione: 'Il ginocchio guarda la punta del piede e non cade in dentro. Se fa male scegli un gradino più basso.' },
  { id: 'alzate-fianco', nome: 'Alzate della gamba sul fianco', tipo: 'forza', livello: 1, zona: 'Fianco e gluteo', principali: ['glutei'], modello: 'alzateFianco', ripetizioni: 12, perLato: true,
    passi: ['Sdraiato su un fianco, gamba sotto piegata e sopra tesa.', 'Alza la gamba di sopra un po’ indietro, punta in avanti.', 'Scendi in 2 secondi.'], attenzione: 'Il bacino non rotola indietro. Tiene in linea il ginocchio quando corri.' },
  { id: 'plank-fianco', nome: 'Plank laterale', tipo: 'forza', livello: 2, zona: 'Fianchi e spalla', principali: ['addominali', 'glutei'], modello: 'plankFianco', secondi: 20, perLato: true,
    passi: ['Su un fianco, gomito sotto la spalla.', 'Alza il bacino finché il corpo è una linea.', 'Respira normale.'], attenzione: 'Se è troppo, appoggia le ginocchia. Spingi il gomito a terra: la spalla non deve affondare.' },
  { id: 'polpacci-piegati', nome: 'Polpacci a ginocchia piegate', tipo: 'forza', livello: 1, zona: 'Polpaccio profondo', principali: ['polpacci'], modello: 'polpacciPiegati', ripetizioni: 15,
    passi: ['Mani al muro, ginocchia piegate come in un mezzo squat.', 'Sali sulle punte senza raddrizzare le gambe.', 'Scendi in 2 secondi.'], attenzione: 'Assorbe i colpi della corsa al posto del ginocchio. Quando è facile fallo con una gamba.' },
  { id: 'punte-su', nome: 'Punte dei piedi in su', tipo: 'forza', livello: 1, zona: 'Davanti della tibia', principali: ['polpacci'], modello: 'punteSu', ripetizioni: 15,
    passi: ['Schiena al muro, talloni un passo avanti.', 'Alza le punte dei piedi più che puoi.', 'Scendi piano.'], attenzione: 'Rinforza il davanti della gamba, che frena il piede a ogni passo.' },
  { id: 'cagnolino', nome: 'Braccio e gamba opposti', tipo: 'forza', livello: 1, zona: 'Schiena e addome', principali: ['lombari', 'glutei', 'spalle'], modello: 'cagnolino', ripetizioni: 8, perLato: true,
    passi: ['A quattro zampe, pancia un po’ tirata.', 'Allunga un braccio avanti e la gamba opposta indietro.', 'Tieni 3 secondi, torna e ripeti.'], attenzione: 'Non inarcare la schiena: immagina un bicchiere d’acqua appoggiato sopra.' },
  { id: 'insetto-morto', nome: 'Insetto', tipo: 'forza', livello: 1, zona: 'Addome profondo', principali: ['addominali'], modello: 'insettoMorto', ripetizioni: 8, perLato: true,
    passi: ['Sdraiato, braccia su e ginocchia sopra le anche.', 'Allunga un braccio dietro e la gamba opposta in avanti.', 'Torna al centro.'], attenzione: 'La zona lombare resta schiacciata a terra: se si stacca, allunga meno.' },
  { id: 'braccio-y', nome: '«Y» a pancia in giù', tipo: 'forza', livello: 1, zona: 'Trapezio basso e scapole', principali: ['schiena', 'spalle'], modello: 'braccioY', ripetizioni: 10,
    passi: ['A pancia in giù, braccia avanti a «Y», pollici verso l’alto.', 'Alza le braccia di pochi centimetri tirando le scapole giù e indietro.', 'Tieni 2 secondi e scendi.'], attenzione: 'Fronte verso terra, collo lungo. Niente pesi: bastano le braccia.' },
  { id: 'apertura-elastico', nome: 'Apri le mani con l’elastico', tipo: 'forza', livello: 1, zona: 'Cuffia dei rotatori', principali: ['spalle'], modello: 'aperturaElastico', ripetizioni: 12,
    passi: ['Gomiti attaccati ai fianchi a 90°, elastico leggero tra le mani.', 'Apri le mani verso fuori.', 'Torna piano.'], attenzione: 'Senza elastico: fianco al muro, spingi il dorso della mano contro il muro per 5 secondi.' },
]
export const MOVIMENTI: Movimento[] = TUTTI.map((m) => ({ ...m, passi: m.passi.map(testo), attenzione: testo(m.attenzione) }))

export const NOMI_TIPO = { dinamico: 'Prima della corsa', statico: 'Dopo la corsa', palestra: 'Dopo la palestra', mobilita: 'Mobilità', forza: 'Ginocchia, anche e postura' } as const

/** I momenti in cui si fa una routine pronta. «mobilita» è quella del mattino. */
export type Momento = 'mobilita' | 'dinamico' | 'statico' | 'primapesi' | 'palestra' | 'ginocchia' | 'postura' | 'sera'

export interface Routine {
  id: string
  nome: string
  descrizione: string
  tipo: Movimento['tipo']
  livello: Livello
  movimenti: string[]
  /** Quante volte ripetere tutto il giro. */
  giri?: number
  momento?: Momento
  personale?: boolean
}

interface Scheda {
  nome: string
  tipo: Movimento['tipo']
  quando: string
  descrizione: string
  /** Perché è fatta così. */
  perche: string
  giri?: number
  movimenti: Record<Livello, string[]>
}

/**
 * Le routine pronte, scelte una per una. Pensate per chi corre e fa palestra e vuole trattare bene ginocchia e spalle:
 * prima ci si muove, gli allungamenti tenuti solo a muscoli caldi o la sera, e la protezione vera viene dalla forza.
 */
export const SCHEDE: Record<Momento, Scheda> = {
  mobilita: {
    nome: 'Risveglio', tipo: 'mobilita', quando: 'Ogni mattina',
    descrizione: 'Schiena alta e spalle prima di tutto, poi anche, caviglie e collo. Sempre in movimento, niente posizioni tenute.',
    perche: 'Appena alzato sei rigido: muoversi piano scioglie senza tirare. Poco ma ogni giorno vale più di tanto una volta.',
    movimenti: {
      1: ['braccia', 'gatto-mucca', 'torsione-quadrupedia', 'dondolio', 'estensione-toracica', 'scivolamenti-muro', 'bastone-sopra', 'scala-muro', 'caviglia-muro', 'cerchio-anca', 'mento-dietro'],
      2: ['gatto-mucca', 'torsione-quadrupedia', 'estensione-toracica', 'scivolamenti-muro', 'bastone-sopra', 'scala-muro', 'caviglia-muro', 'cerchio-anca'],
      3: ['gatto-mucca', 'torsione-quadrupedia', 'scivolamenti-muro', 'bastone-sopra', 'scala-muro', 'caviglia-muro', 'cerchio-anca'],
    },
  },
  dinamico: {
    nome: 'Prima della corsa', tipo: 'dinamico', quando: 'Subito prima di correre',
    descrizione: 'Caviglie, anche e gambe in movimento. Poi parti camminando 5 minuti.',
    perche: 'Gli allungamenti tenuti prima di correre non riducono gli infortuni: meglio preparare il corpo ai gesti della corsa.',
    giri: 2,
    movimenti: {
      1: ['punte-piedi', 'cerchi-anche', 'slanci', 'slanci-laterali', 'affondo-dietro', 'marcia', 'calciata'],
      2: ['punte-piedi', 'slanci', 'slanci-laterali', 'affondo-dietro', 'marcia'],
      3: ['punte-piedi', 'slanci', 'slanci-laterali', 'marcia', 'skip'],
    },
  },
  statico: {
    nome: 'Dopo la corsa', tipo: 'statico', quando: 'Dopo la corsa, da caldo',
    descrizione: 'Polpacci, davanti e dietro delle cosce, anche e glutei.',
    perche: 'Serve a restare elastico, non a togliere i dolori del giorno dopo. Due minuti di camminata prima di fermarti.',
    movimenti: {
      1: ['polpaccio-muro', 'soleo-muro', 'quadricipite', 'flessori', 'femorali-supino', 'figura4', 'farfalla', 'cane-giu', 'gambe-muro'],
      2: ['polpaccio-muro', 'soleo-muro', 'quadricipite', 'flessori', 'femorali-supino', 'figura4', 'farfalla'],
      3: ['polpaccio-muro', 'soleo-muro', 'quadricipite', 'flessori', 'femorali-supino', 'gambe-muro'],
    },
  },
  primapesi: {
    nome: 'Prima dei pesi', tipo: 'dinamico', quando: 'Appena arrivi in palestra',
    descrizione: 'Con rullo ed elastico: schiena alta, scapole, spalle e anche pronte per trazioni, dip e gambe.',
    perche: 'Le spalle lavorano bene se le scapole si muovono bene. Dopo fai comunque 1-2 serie leggere del primo esercizio.',
    giri: 2,
    movimenti: {
      1: ['rullo-schiena', 'bastone-sopra', 'piegamenti-scapole', 'apertura-elastico', 'passi-elastico', 'cerniera', 'squat-alto'],
      2: ['rullo-schiena', 'bastone-sopra', 'apertura-elastico', 'sospensione-attiva', 'passi-elastico', 'squat-alto'],
      3: ['rullo-schiena', 'bastone-sopra', 'apertura-elastico', 'sospensione-attiva', 'passi-elastico'],
    },
  },
  palestra: {
    nome: 'Dopo i pesi', tipo: 'palestra', quando: 'A fine allenamento',
    descrizione: 'Prima il rullo su cosce e polpacci, poi petto, dorsali, spalle e gambe.',
    perche: 'Petto e dorsali accorciati tirano le spalle in avanti: allungarli aiuta a stare dritto.',
    movimenti: {
      1: ['rullo-cosce', 'rullo-polpacci', 'appeso', 'petto-muro', 'elastico-dorsali', 'spalla-incrociata', 'quadricipite', 'femorali-supino', 'figura4'],
      2: ['rullo-cosce', 'rullo-polpacci', 'appeso', 'petto-muro', 'elastico-dorsali', 'quadricipite', 'femorali-supino', 'figura4'],
      3: ['rullo-cosce', 'appeso', 'petto-muro', 'elastico-dorsali', 'quadricipite', 'femorali-supino', 'figura4'],
    },
  },
  ginocchia: {
    nome: 'Ginocchia forti', tipo: 'forza', quando: 'Nei giorni di riposo',
    descrizione: 'Cosce, glutei, fianchi e polpacci: i muscoli che tengono in linea il ginocchio.',
    perche: 'Per il ginocchio di chi corre la strada con più prove è rinforzare anche e cosce insieme. Le gambe in palestra sono la terza volta della settimana.',
    giri: 2,
    movimenti: {
      1: ['sedia-muro', 'gamba-tesa', 'alzate-fianco', 'polpacci-piegati'],
      2: ['sedia-muro', 'gradino', 'ponte', 'alzate-fianco'],
      3: ['sedia-muro', 'gradino', 'ponte-una-gamba', 'plank-fianco'],
    },
  },
  postura: {
    nome: 'Spalle e postura', tipo: 'forza', quando: 'La sera delle corse brevi, se hai voglia',
    descrizione: 'Scapole, cuffia dei rotatori, schiena alta e addome profondo.',
    perche: 'La postura cambia coi muscoli che ti tengono su, non pensandoci. Bilancia tutte le spinte che fai in palestra.',
    giri: 2,
    movimenti: {
      1: ['braccio-y', 'apertura-elastico', 'cagnolino', 'insetto-morto', 'scivolamenti-muro'],
      2: ['braccio-y', 'apertura-elastico', 'cagnolino', 'insetto-morto'],
      3: ['braccio-y', 'apertura-elastico', 'cagnolino', 'plank-fianco'],
    },
  },
  sera: {
    nome: 'Sera tranquilla', tipo: 'statico', quando: 'Prima di dormire',
    descrizione: 'Schiena alta, spalle, anche e respiro lento, sul tappeto vicino al letto.',
    perche: 'Allunghi senza fretta e con l’espirazione lunga ti rilassi prima di dormire.',
    movimenti: {
      1: ['toraciche', 'estensione-toracica', 'scala-muro', 'cucciolo', 'petto-muro', 'flessori', 'figura4', 'gambe-muro', 'respiro'],
      2: ['toraciche', 'estensione-toracica', 'cucciolo', 'flessori', 'figura4', 'gambe-muro', 'respiro'],
      3: ['toraciche', 'estensione-toracica', 'cucciolo', 'flessori', 'piccione', 'gambe-muro', 'respiro'],
    },
  },
}
export const MOMENTI = Object.keys(SCHEDE) as Momento[]

/** Le routine pronte, per momento e per livello (id «momento-livello»). */
export function routinePronte(): Routine[] {
  return MOMENTI.flatMap((momento) =>
    ([1, 2, 3] as Livello[]).map((livello) => {
      const s = SCHEDE[momento]
      return { id: `${momento}-${livello}`, nome: s.nome, descrizione: s.descrizione, tipo: s.tipo, livello, momento, movimenti: s.movimenti[livello], ...(s.giri ? { giri: s.giri } : {}) }
    }),
  )
}

/** Durata con il livello: un po' più lunga salendo (stretching) o più ripetizioni. */
export function dose(m: Movimento, livello: Livello): { secondi?: number; ripetizioni?: number } {
  const f = livello === 1 ? 1 : livello === 2 ? 1.25 : 1.5
  return m.secondi ? { secondi: Math.round((m.secondi * f) / 5) * 5 } : { ripetizioni: Math.round((m.ripetizioni ?? 10) * f) }
}

/** «30 s per lato», «10 volte». */
export function descriviDose(m: Movimento, livello: Livello): string {
  const d = dose(m, livello)
  return `${d.secondi ? `${d.secondi} s` : `${d.ripetizioni} volte`}${m.perLato ? ' per lato' : ''}`
}

/** Quanto dura una routine in minuti (con 10 secondi di passaggio tra un movimento e l'altro). */
export function durataRoutine(r: Routine, trova: (id: string) => Movimento | undefined): number {
  let sec = 0
  for (const id of r.movimenti) {
    const m = trova(id)
    if (!m) continue
    const d = dose(m, r.livello)
    // i gesti di riscaldamento sono svelti, quelli di mobilità e forza lenti e con una pausa
    const una = d.secondi ?? (d.ripetizioni ?? 10) * (m.tipo === 'dinamico' ? 2.5 : 4)
    sec += una * (m.perLato ? 2 : 1) + 10
  }
  return Math.max(1, Math.round((sec * (r.giri ?? 1)) / 60))
}

export function daPersonale(p: EsercizioPersonale): Movimento {
  return {
    id: p.id,
    nome: p.nome,
    tipo: (p.gruppo as Movimento['tipo']) || 'mobilita',
    livello: 1,
    zona: p.principali.join(', ') || 'Personale',
    principali: p.principali,
    modello: p.attrezzo?.startsWith('figura:') ? p.attrezzo.slice(7) : undefined,
    secondi: p.durata,
    ripetizioni: p.durata ? undefined : (p.ripetizioni ?? 10),
    perLato: p.perLato,
    passi: p.passi,
    attenzione: '',
    personale: true,
  }
}

const PER_ID = new Map(MOVIMENTI.map((m) => [m.id, m]))
let personali = new Map<string, Movimento>()
export function impostaMovimentiPersonali(lista: EsercizioPersonale[]) {
  personali = new Map(lista.filter((p) => p.categoria === 'mobilita').map((p) => [p.id, daPersonale(p)]))
}
export const trovaMovimento = (id: string) => PER_ID.get(id) ?? personali.get(id)
export const tuttiIMovimenti = () => [...MOVIMENTI, ...personali.values()]
