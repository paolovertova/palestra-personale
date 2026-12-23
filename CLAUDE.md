# Istruzioni di lavoro

App personale di allenamento (palestra, corsa, mobilità, cibo, integratori, coach), pubblicata su GitHub Pages:
https://paolovertova.github.io/palestra-personale/

## Come parlare
- Rispondi sempre in **italiano**, semplice e diretto: chi usa l'app non è un programmatore.
- Alla fine di ogni lavoro un breve riepilogo: cosa è cambiato, dove si trova nell'app, cosa è stato provato.
- Ricorda di dire «apri l'app e premi **Aggiorna**» dopo ogni pubblicazione.
- Se l'utente dice «aspetta» o «stop», fermati e aspetta.

## Regole
- Tutto **gratis**: niente servizi o librerie a pagamento.
- La chiave di Gemini è segreta: si incolla nell'app (Impostazioni), **mai** in chat. Non chiederla.
- Niente identificativi di modelli AI nel codice o nei commit.
- Niente pull request se non richieste: si lavora su `main`.
- Disegni degli esercizi: rispetta la licenza Everkinetic CC BY-SA 4.0. Non copiare immagini protette.

## Tecnica
- Vite, React 19, TypeScript, Tailwind 4, Dexie (IndexedDB), zustand, Vitest, oxlint, PWA, HashRouter.
- Stile: niente punto e virgola, apici singoli, righe lunghe, commenti in italiano. Non lanciare Prettier sui file esistenti.
- I dati si sincronizzano con Firebase (configurazione web non segreta). I dati nuovi stanno di solito in `db.meta` con una chiave (es. `piano`, `piano-cibo`, `pasti:<data>`, `cibo-fatti:<data>`).
- Le modifiche **una tantum** ai dati dell'utente (cambiare un giorno del piano, un pasto, aggiungere una corsa) si fanno con una migrazione in `src/lib/allenamento/sostituzioni.ts` → `applicaSostituzioni()`: un id nuovo, un flag, e l'id aggiunto alla lista salvata in meta `sostituzioni`. Girano all'apertura dell'app.
- Piano allenamento: `src/lib/allenamento/piano.ts` (`cambi`, `aggiunte`). Piano alimentare: `src/lib/diario/pianoCibo.ts`. Corsa che si adatta: `src/lib/corsa/adattiva.ts`.

## Prima di pubblicare
1. `npx tsc -b`, `npx oxlint src`, `npx vitest run`: tutto pulito.
2. Prova nel browser (Playwright è già installato): per saltare l'accesso, fai una copia di `src/app/layout/Struttura.tsx`, cambia `if (configurato && !utente)` in `if (false && configurato && !utente)`, `npx vite build --outDir <cartella temporanea>`, poi **rimetti il file dalla copia** e controlla con `git status` che non sia rimasto modificato. Avvia `vite preview` sulla cartella e usa `page.clock.install` per simulare la data.
3. Commit con:
   `git -c user.name="paolovertova" -c user.email="paolovertova@users.noreply.github.com" commit`
4. `git push`, poi controlla che il workflow `deploy.yml` finisca con successo (`gh run list` / `gh run view`).
