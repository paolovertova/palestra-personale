# Palestra Personale

App personale (PWA) per palestra, corsa, stretching e mobilità: piano settimanale, serie e carichi con figure
degli esercizi e muscoli in rosso, timer di recupero, corse con ritmi e zone, peso e foto dei progressi, coach con
regole proprie e (facoltativo) Google Gemini. Funziona offline su iPhone, iPad e computer; i dati restano sul
dispositivo e, se vuoi, si sincronizzano con un progetto Firebase gratuito.

## Cosa c'è

- **Oggi**: check-in (sonno, fatica, umore, dolori) con giornata leggera, la settimana, l'allenamento del giorno,
  stretching prima e dopo la corsa, «Cosa migliorare», serie di giorni.
- **Allenamento**: figure di partenza e arrivo, mappa dei muscoli, la tua foto della macchina, consiglio del carico
  (doppia progressione), serie da spuntare con riscaldamento, timer di recupero con bip, superserie, dischi per lato,
  massimale stimato, storico.
- **Piano**: settimana modificabile, superserie, programmi di corsa (primi 5 km, 10 km, mezza), promemoria nel
  calendario (file .ics).
- **Esercizi**: libreria con ricerca per muscolo, esercizi tuoi, grafico e record.
- **Corsa**: registrazione, import GPX/TCX (Strava, Garmin, Apple Watch), km per settimana, ritmi dal 5 km, zone del battito.
- **Mobilità**: riscaldamento dinamico, stretching e mobilità su 3 livelli, routine e movimenti tuoi, routine
  guidata con timer e voce.
- **Progressi** e **Corpo**: resoconto, punti forti, record, medaglie, peso e misure, foto del fisico da confrontare.
- **Coach**: domande pronte sempre disponibili, domande libere con Gemini, voce, «Applica al piano».

## Comandi

```bash
npm install
npm run dev       # sviluppo
npm test          # test
npm run build     # build di produzione in dist/
```

Per GitHub Pages la build usa `BASE_PATH=/palestra-personale/`; senza variabile la base è `/` (Firebase Hosting).

## Pubblicare su GitHub Pages

1. Su GitHub crea il repository **`palestra-personale`** (vuoto, senza README).
2. Carica il codice (`git push` sul ramo `main`).
3. Nel repository: **Settings → Pages → Source: GitHub Actions**.
   A ogni push il workflow `.github/workflows/deploy.yml` fa test, build e pubblica su
   `https://<tuo-utente>.github.io/palestra-personale/`.
4. Sull'iPhone apri l'indirizzo in Safari → Condividi → **Aggiungi alla schermata Home**.

## Versione rosa

La stessa app, vuota e rosa, è pubblicata in `/rosa/` (`npm run build:rosa`, vedi `src/app/versione.ts`). Ha un suo cassetto per i dati.

## Cloud con Firebase (facoltativo, gratis)

1. Su <https://console.firebase.google.com> crea un progetto (Google Analytics non serve).
2. **Authentication → Inizia → Metodo di accesso → Email/password**: attivalo.
   In **Impostazioni → Domini autorizzati** aggiungi `<tuo-utente>.github.io`.
3. **Firestore Database → Crea database** (modalità produzione, località `eur3` o vicina).
   Nella scheda **Regole** incolla il contenuto di `firestore.rules` e pubblica.
4. **Impostazioni progetto → Le tue app → Web (`</>`)**: registra l'app e copia il blocco `firebaseConfig`.
5. Tre modi per darlo all'app (basta uno):
   - scriverlo in `src/lib/cloud/progetto.ts` (al posto di `null`);
   - su GitHub: **Settings → Secrets and variables → Actions → Variables**, variabile `FIREBASE_CONFIG` con il JSON;
   - nell'app: **Impostazioni → Cloud e sincronizzazione**, incollarlo e salvare.
6. Nell'app «Crea l'account» con email e password; sugli altri dispositivi accedi con le stesse.

La configurazione web di Firebase non è segreta: a proteggere i dati sono le regole (`utenti/{uid}` leggibile e
scrivibile solo da quell'utente). Il sito su GitHub Pages non contiene dati.

## Coach con Gemini (facoltativo, gratis)

Crea una chiave su <https://aistudio.google.com/apikey> e incollala nell'app in **Impostazioni → Coach**.
La chiave resta solo sul dispositivo e non va mai scritta nel codice.

## Note

- Le figure degli esercizi sono disegnate dal codice dell'app (`src/lib/esercizi/figure.ts`): nessuna immagine di terzi.
- La vibrazione del timer funziona su Android; su iPhone il browser non la permette (restano i bip).
- Le notifiche push su iPhone richiederebbero un server: i promemoria passano dal calendario del telefono.
