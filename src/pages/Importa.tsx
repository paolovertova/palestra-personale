import clsx from "clsx";
import {
  Check,
  ClipboardCopy,
  FileUp,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { Bottone, classiBottone } from "../components/ui/Bottone";
import { Card } from "../components/ui/Card";
import { Interruttore } from "../components/ui/Interruttore";
import { IntestazionePagina } from "../components/ui/IntestazionePagina";
import {
  dataBreve,
  daGiorno,
  giorno,
  NOMI_GIORNI,
  NOMI_TIPO_GIORNO,
  numero,
  piuGiorni,
} from "../lib/allenamento/piano";
import { settimanaProgramma } from "../lib/corsa/corsa";
import {
  GRUPPI,
  trovaEsercizio,
  tuttiGliEsercizi,
} from "../lib/esercizi/catalogo";
import {
  abbinamentiIniziali,
  faseAttuale,
  faseProssima,
  giorniIniziali,
  importa,
  interpreta,
  nomiTrovati,
  programmaDaSettimane,
  type Abbinamenti,
  type Lettura,
  type Risultato,
  type Scelte,
} from "../lib/importa/applica";
import { daTesto, leggiFile, type Documento } from "../lib/importa/file";
import {
  eVuota,
  RICHIESTA_CHAT,
  type Importazione,
} from "../lib/importa/formato";
import { chiaveNome } from "../lib/importa/riconosci";
import { useImpostazioni } from "../store/impostazioni";

const campo = "min-h-11 rounded-xl border border-line bg-s1 px-3";

export default function Importa() {
  const imp = useImpostazioni();
  const [testo, setTesto] = useState("");
  const [usaGemini, setUsaGemini] = useState(true);
  const [stato, setStato] = useState<
    "scegli" | "leggo" | "anteprima" | "salvo" | "fatto"
  >("scegli");
  const [errore, setErrore] = useState<string | null>(null);
  const [lettura, setLettura] = useState<Lettura | null>(null);
  const [risultato, setRisultato] = useState<Risultato | null>(null);
  const [copiato, setCopiato] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const leggi = async (doc: Documento | Promise<Documento>) => {
    setErrore(null);
    setStato("leggo");
    try {
      const d = await doc;
      if (!d.testo.trim())
        throw new Error(
          "Il file è vuoto, oppure è un PDF fatto di immagini (una scansione): in quel caso copia il testo a mano o fai la richiesta alla chat.",
        );
      const l = await interpreta(
        d,
        usaGemini && imp.chiaveGemini
          ? { chiave: imp.chiaveGemini, modello: imp.modelloGemini }
          : undefined,
      );
      if (eVuota(l.imp))
        throw new Error(
          `Non ho trovato né esercizi né allenamenti.${l.avviso ? ` (${l.avviso})` : ""} Prova con la richiesta per la chat qui sotto: è il modo più sicuro.`,
        );
      setLettura(l);
      setStato("anteprima");
      window.scrollTo({ top: 0 });
    } catch (e) {
      setErrore(
        e instanceof Error ? e.message : "Non sono riuscito a leggerlo.",
      );
      setStato("scegli");
    }
  };

  const copia = async () => {
    try {
      await navigator.clipboard.writeText(RICHIESTA_CHAT);
      setCopiato(true);
      setTimeout(() => setCopiato(false), 2500);
    } catch {
      setErrore(
        "Non riesco a copiare: tieni premuto sul testo della richiesta e copialo a mano.",
      );
    }
  };

  if (stato === "fatto" && risultato)
    return (
      <>
        <IntestazionePagina
          titolo="Fatto!"
          sottotitolo="Il tuo piano è nell'app."
        />
        <Card className="grid gap-3">
          <ul className="grid gap-1 text-[17px]">
            {risultato.giorni > 0 && (
              <li>
                ✅{" "}
                {risultato.giorni === 1
                  ? "1 giorno"
                  : `${risultato.giorni} giorni`}{" "}
                nel piano della settimana
              </li>
            )}
            {risultato.settimaneCorsa > 0 && (
              <li>
                ✅ Il piano delle corse: {risultato.settimaneCorsa} settimane,
                con i km di ogni settimana
              </li>
            )}
            {risultato.sedute > 0 && (
              <li>✅ {risultato.sedute} esercizi fatti, con i loro carichi</li>
            )}
            {risultato.corse > 0 && (
              <li>
                ✅{" "}
                {risultato.corse === 1 ? "1 corsa" : `${risultato.corse} corse`}
              </li>
            )}
            {risultato.misure > 0 && (
              <li>
                ✅{" "}
                {risultato.misure === 1
                  ? "1 misurazione"
                  : `${risultato.misure} misurazioni`}{" "}
                del corpo
              </li>
            )}
            {risultato.nuovi > 0 && (
              <li>
                ➕{" "}
                {risultato.nuovi === 1
                  ? "1 esercizio nuovo"
                  : `${risultato.nuovi} esercizi nuovi`}{" "}
                tra i tuoi esercizi
              </li>
            )}
          </ul>
          <p className="text-mut">
            Da adesso l'app ti propone i carichi partendo da quello che hai
            fatto. Puoi sempre cambiare il piano da «Il mio piano».
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/" className={classiBottone("primario")}>
              Vai a Oggi
            </Link>
            <Link to="/piano" className={classiBottone()}>
              Vedi il piano
            </Link>
          </div>
        </Card>
      </>
    );

  if ((stato === "anteprima" || stato === "salvo") && lettura)
    return (
      <Anteprima
        lettura={lettura}
        salvando={stato === "salvo"}
        onIndietro={() => setStato("scegli")}
        onImporta={async (scelte) => {
          setStato("salvo");
          try {
            setRisultato(await importa(lettura.imp, scelte));
            setStato("fatto");
            window.scrollTo({ top: 0 });
          } catch (e) {
            setErrore(
              e instanceof Error ? e.message : "Non sono riuscito a salvare.",
            );
            setStato("anteprima");
          }
        }}
        errore={errore}
      />
    );

  const occupato = stato === "leggo";
  return (
    <>
      <IntestazionePagina
        titolo="Importa il tuo piano"
        sottotitolo="Porta qui il piano e quello che hai segnato finora: compilo tutto io e ripartiamo da lì."
      />

      {errore && (
        <p
          role="alert"
          className="mb-4 flex gap-2 rounded-xl border border-rosso/40 bg-rosso/10 p-3 text-[15px]"
        >
          <TriangleAlert
            className="mt-0.5 size-5 shrink-0 text-rosso"
            aria-hidden="true"
          />{" "}
          {errore}
        </p>
      )}
      {occupato && (
        <p role="status" className="mb-4 rounded-xl bg-s2 p-3 text-[15px]">
          Sto leggendo…{" "}
          {usaGemini && imp.chiaveGemini
            ? "Con Gemini può volerci fino a un minuto."
            : ""}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3">
        <Card className="grid gap-3">
          <h2 className="text-xl font-bold">1. Da un file</h2>
          <p className="text-[15px] text-mut">
            Excel (.xlsx), CSV, PDF o testo. Va bene anche il file dove hai
            segnato i carichi settimana per settimana.
          </p>
          <input
            ref={file}
            type="file"
            accept=".xlsx,.xlsm,.csv,.pdf,.txt,.md,.json,text/plain,application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void leggi(leggiFile(f));
            }}
          />
          <Bottone
            variante="primario"
            disabled={occupato}
            onClick={() => file.current?.click()}
            className="justify-self-start"
          >
            <FileUp aria-hidden="true" /> Scegli il file
          </Bottone>
        </Card>

        <Card className="grid gap-3">
          <h2 className="text-xl font-bold">2. Oppure incolla il testo</h2>
          <p className="text-[15px] text-mut">
            Copia il piano (o la risposta della chat, vedi sotto) e incollalo
            qui.
          </p>
          <textarea
            value={testo}
            onChange={(e) => setTesto(e.target.value)}
            rows={8}
            placeholder={
              "Lunedì – Petto\nPanca piana 4x8 60 kg\nCroci ai cavi 3x12\n…\n\n3/11/2026\nPanca piana 60x8, 60x8, 62,5x6"
            }
            className="min-h-40 rounded-xl border border-line bg-s1 p-3 font-mono text-sm"
            aria-label="Testo del piano"
          />
          <Bottone
            variante="primario"
            disabled={occupato || !testo.trim()}
            onClick={() => void leggi(daTesto(testo))}
            className="justify-self-start"
          >
            Leggi il testo
          </Bottone>
        </Card>

        <Card className="grid gap-3 border-acct/40">
          <h2 className="text-xl font-bold">
            Il piano te l'ha fatto Claude (o un'altra chat)?
          </h2>
          <p className="text-[15px]">
            È il modo più preciso, anche senza file:
          </p>
          <ol className="grid list-decimal gap-1 pl-6 text-[15px]">
            <li>Tocca «Copia la richiesta».</li>
            <li>
              Apri la chat dove c'è il tuo piano e incolla la richiesta come
              messaggio.
            </li>
            <li>
              Copia tutta la risposta e incollala qui sopra, nel riquadro 2, poi
              «Leggi il testo».
            </li>
          </ol>
          <Bottone onClick={() => void copia()} className="justify-self-start">
            {copiato ? (
              <Check aria-hidden="true" />
            ) : (
              <ClipboardCopy aria-hidden="true" />
            )}{" "}
            {copiato ? "Copiata!" : "Copia la richiesta"}
          </Bottone>
          <details className="text-sm text-mut">
            <summary className="cursor-pointer">Vedi la richiesta</summary>
            <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-s2 p-3 whitespace-pre-wrap">
              {RICHIESTA_CHAT}
            </pre>
          </details>
        </Card>

        {imp.chiaveGemini ? (
          <Card>
            <Interruttore
              attivo={usaGemini}
              onCambia={setUsaGemini}
              etichetta="Fatti aiutare da Gemini"
              descrizione="Capisce anche i file più disordinati. Il contenuto viene mandato a Google solo per leggerlo."
            />
          </Card>
        ) : (
          <p className="flex gap-2 text-sm text-mut">
            <Sparkles className="size-4 shrink-0" aria-hidden="true" /> Senza
            chiave Gemini leggo da solo i formati più comuni. Se il tuo file è
            disordinato, usa la richiesta per la chat qui sopra.
          </p>
        )}
      </div>
    </>
  );
}

/* ---------- anteprima: controlla e correggi prima di salvare ---------- */

function Anteprima({
  lettura,
  salvando,
  errore,
  onIndietro,
  onImporta,
}: {
  lettura: Lettura;
  salvando: boolean;
  errore: string | null;
  onIndietro: () => void;
  onImporta: (s: Scelte) => void;
}) {
  const i: Importazione = lettura.imp;
  const nomi = useMemo(() => nomiTrovati(i), [i]);
  const [abbinamenti, setAbbinamenti] = useState<Abbinamenti>(() =>
    abbinamentiIniziali(i),
  );
  const fase = useMemo(() => faseAttuale(i), [i]);
  const pross = useMemo(() => faseProssima(i), [i]);
  const [settimana, setSettimana] = useState(() =>
    giorniIniziali(i.giorni, fase),
  );
  const [piano, setPiano] = useState(i.giorni.length > 0);
  const [storico, setStorico] = useState(true);
  const [altriRiposo, setAltriRiposo] = useState(true);
  const [corse, setCorse] = useState(true);
  const prog = useMemo(() => programmaDaSettimane(i), [i]);
  const settOggi = prog
    ? settimanaProgramma(prog.programma, daGiorno(prog.inizio), new Date())
    : null;
  const tutti = tuttiGliEsercizi();
  const nomeApp = (nome: string) => {
    const id = abbinamenti[chiaveNome(nome)];
    return (id && trovaEsercizio(id)?.nome) || nome;
  };
  const haStorico = i.sedute.length + i.corse.length + i.misure.length > 0;
  const date = [
    ...i.sedute.map((s) => s.data),
    ...i.corse.map((c) => c.data),
  ].sort();
  const nuovi = nomi.filter((n) => !abbinamenti[n.chiave]).length;

  return (
    <>
      <IntestazionePagina
        titolo="Controlla e importa"
        sottotitolo="Ecco cosa ho capito. Correggi quello che non va, poi tocca «Importa»."
      />
      <p className="mb-4 text-sm text-mut">
        {lettura.come === "json"
          ? "Letto dal formato della chat."
          : lettura.come === "gemini"
            ? "Letto con l’aiuto di Gemini."
            : "Letto con le regole dell’app."}
        {lettura.avviso ? ` ${lettura.avviso}` : ""}
      </p>

      {i.giorni.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-2xl font-bold">Il piano della settimana</h2>
          <Card className="mb-3">
            <Interruttore
              attivo={piano}
              onCambia={setPiano}
              etichetta="Usa questo piano"
              descrizione="Prende il posto dei giorni scelti nel tuo piano attuale."
            />
          </Card>
          {piano && (
            <>
              {fase !== undefined && (
                <p className="mb-3 text-[15px] text-mut">
                  La scheda ha più fasi: adesso sei nella Fase {fase}.
                  {pross
                    ? ` La Fase ${pross.fase} parte da sola il ${dataBreve(pross.dal)}.`
                    : ""}
                </p>
              )}
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {i.giorni.map((g, k) => {
                  const doppio =
                    settimana[k] !== null &&
                    settimana.filter((x) => x === settimana[k]).length > 1;
                  return (
                    <li key={k}>
                      <Card
                        className={clsx(
                          "grid gap-2",
                          settimana[k] === null &&
                            !(pross && g.fase === pross.fase) &&
                            "opacity-60",
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {g.fase !== undefined &&
                          fase !== undefined &&
                          g.fase !== fase ? (
                            <span className="rounded-lg bg-s2 px-3 py-2 text-[15px] font-semibold">
                              {g.giorno !== undefined
                                ? NOMI_GIORNI[g.giorno]
                                : ""}
                              {pross?.fase === g.fase
                                ? ` · dal ${dataBreve(pross.dal)}`
                                : " · non usato"}
                            </span>
                          ) : (
                            <select
                              aria-label={`Giorno della settimana per ${g.nome}`}
                              value={settimana[k] ?? ""}
                              onChange={(e) =>
                                setSettimana(
                                  settimana.map((x, j) =>
                                    j === k
                                      ? e.target.value === ""
                                        ? null
                                        : Number(e.target.value)
                                      : x,
                                  ),
                                )
                              }
                              className={clsx(campo, doppio && "border-rosso")}
                            >
                              {NOMI_GIORNI.map((n, d) => (
                                <option key={n} value={d}>
                                  {n}
                                </option>
                              ))}
                              <option value="">Non usare</option>
                            </select>
                          )}
                          <span className="min-w-0 flex-1 font-titolo text-lg font-bold">
                            {g.nome}
                          </span>
                          {g.fase !== undefined && (
                            <span className="rounded-full bg-s3 px-2 py-0.5 text-xs font-semibold">
                              Fase {g.fase}
                            </span>
                          )}
                        </div>
                        {doppio && (
                          <p className="text-sm text-rosso">
                            Due allenamenti nello stesso giorno: resta solo
                            l’ultimo.
                          </p>
                        )}
                        {g.tipo !== "palestra" ? (
                          <p className="text-mut">
                            {NOMI_TIPO_GIORNO[g.tipo]}
                            {g.corsa ? `, ${numero(g.corsa.km)} km` : ""}
                          </p>
                        ) : (
                          <ul className="grid gap-1 text-[15px]">
                            {g.esercizi.map((e, j) => (
                              <li key={j} className="flex gap-2">
                                <span className="min-w-0 flex-1 truncate">
                                  {e.superserie && (
                                    <span className="mr-1 rounded bg-s3 px-1 text-xs font-bold">
                                      {e.superserie}
                                    </span>
                                  )}
                                  {nomeApp(e.nome)}
                                </span>
                                <span className="shrink-0 whitespace-nowrap text-mut">
                                  {e.serie}×{e.rip}
                                  {e.kg ? ` · ${numero(e.kg)} kg` : ""}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </Card>
                    </li>
                  );
                })}
              </ul>
              <Card className="mt-3">
                <Interruttore
                  attivo={altriRiposo}
                  onCambia={setAltriRiposo}
                  etichetta="Gli altri giorni: riposo"
                  descrizione="Spento: i giorni che non usi restano come sono adesso nel piano (corsa, mobilità…)."
                />
              </Card>
            </>
          )}
        </section>
      )}

      {prog && (
        <section className="mb-6">
          <h2 className="mb-2 text-2xl font-bold">Il piano delle corse</h2>
          <Card className="grid gap-3">
            <p className="text-[15px]">
              {prog.programma.settimane.length} settimane dal{" "}
              {dataBreve(prog.inizio)}: ogni giorno di corsa avrà i km giusti di
              quella settimana.
            </p>
            <ol className="grid gap-2 text-[15px]">
              {prog.programma.settimane.map((w, n) => (
                <li
                  key={n}
                  className={clsx(
                    "rounded-lg p-2",
                    n === settOggi ? "bg-corsa-bg" : "bg-s2",
                  )}
                >
                  <span className="text-[13px] text-mut">
                    Dal{" "}
                    {dataBreve(giorno(piuGiorni(daGiorno(prog.inizio), n * 7)))}
                    {n === settOggi ? " · questa settimana" : ""}
                  </span>
                  <span className="block">
                    {w.map((x) => x.testo).join(" · ") || "Nessuna corsa"}
                  </span>
                </li>
              ))}
            </ol>
            <Interruttore
              attivo={corse}
              onCambia={setCorse}
              etichetta="Usa questo piano delle corse"
              descrizione="Prende il posto del programma di corsa attivo."
            />
          </Card>
        </section>
      )}

      {nomi.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-1 text-2xl font-bold">Gli esercizi</h2>
          <p className="mb-3 text-[15px] text-mut">
            Li ho abbinati a quelli dell’app (così hai figure e spiegazioni).{" "}
            {nuovi > 0
              ? `${nuovi === 1 ? "Uno non l’ho riconosciuto: diventerà" : `${nuovi} non li ho riconosciuti: diventeranno`} un esercizio tuo, oppure sceglilo tu.`
              : ""}
          </p>
          <Card className="p-0">
            <ul className="divide-y divide-line">
              {nomi.map((n) => (
                <li
                  key={n.chiave}
                  className="grid grid-cols-1 gap-1 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-3"
                >
                  <span className="min-w-0 truncate font-semibold">
                    {n.nome}
                  </span>
                  <select
                    aria-label={`Esercizio dell'app per ${n.nome}`}
                    value={abbinamenti[n.chiave] ?? ""}
                    onChange={(e) =>
                      setAbbinamenti({
                        ...abbinamenti,
                        [n.chiave]: e.target.value,
                      })
                    }
                    className={clsx(
                      campo,
                      "min-w-0",
                      !abbinamenti[n.chiave] && "border-acct",
                    )}
                  >
                    <option value="">➕ Nuovo: «{n.nome}»</option>
                    {[...GRUPPI, "Altro"].map((gr) => {
                      const lista = tutti.filter((e) =>
                        GRUPPI.includes(e.gruppo)
                          ? e.gruppo === gr
                          : gr === "Altro",
                      );
                      return lista.length ? (
                        <optgroup key={gr} label={gr}>
                          {lista.map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.nome}
                            </option>
                          ))}
                        </optgroup>
                      ) : null;
                    })}
                  </select>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      {haStorico && (
        <section className="mb-6">
          <h2 className="mb-2 text-2xl font-bold">Quello che hai già fatto</h2>
          <Card className="grid gap-3">
            <ul className="grid gap-1 text-[15px]">
              {i.sedute.length > 0 && (
                <li>
                  🏋️{" "}
                  {((n) => (n === 1 ? "1 allenamento" : `${n} allenamenti`))(
                    new Set(i.sedute.map((s) => s.data)).size,
                  )}
                  , {i.sedute.reduce((t, s) => t + s.serie.length, 0)} serie
                </li>
              )}
              {i.corse.length > 0 && (
                <li>
                  🏃{" "}
                  {i.corse.length === 1 ? "1 corsa" : `${i.corse.length} corse`}
                </li>
              )}
              {i.misure.length > 0 && (
                <li>
                  📏{" "}
                  {i.misure.length === 1
                    ? "1 misurazione"
                    : `${i.misure.length} misurazioni`}{" "}
                  del corpo
                </li>
              )}
              {date.length > 0 && (
                <li className="text-mut">
                  dal {dataBreve(date[0])} al {dataBreve(date[date.length - 1])}
                </li>
              )}
            </ul>
            <UltimiCarichi imp={i} nomeApp={nomeApp} />
            <Interruttore
              attivo={storico}
              onCambia={setStorico}
              etichetta="Importa anche questi"
              descrizione="Così i grafici, i record e i carichi proposti partono da qui."
            />
          </Card>
        </section>
      )}

      {errore && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-rosso/40 bg-rosso/10 p-3 text-[15px]"
        >
          {errore}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Bottone
          variante="primario"
          disabled={
            salvando || (!piano && !(storico && haStorico) && !(corse && prog))
          }
          onClick={() =>
            onImporta({
              abbinamenti,
              settimana,
              piano,
              storico: storico && haStorico,
              altriRiposo,
              corse: corse && !!prog,
            })
          }
        >
          {salvando ? "Salvo…" : "Importa"}
        </Bottone>
        <Bottone onClick={onIndietro} disabled={salvando}>
          Indietro
        </Bottone>
      </div>
    </>
  );
}

/** L'ultimo carico di ogni esercizio: per controllare a colpo d'occhio che i numeri tornino. */
function UltimiCarichi({
  imp,
  nomeApp,
}: {
  imp: Importazione;
  nomeApp: (n: string) => string;
}) {
  const ultimi = new Map<
    string,
    { data: string; kg: number; rip: number; nome: string }
  >();
  for (const s of imp.sedute) {
    const nome = nomeApp(s.nome);
    const top = s.serie.reduce((a, b) => (b.kg > a.kg ? b : a), s.serie[0]);
    const prima = ultimi.get(nome);
    if (!prima || s.data >= prima.data)
      ultimi.set(nome, { data: s.data, kg: top.kg, rip: top.rip, nome });
  }
  if (!ultimi.size) return null;
  return (
    <details>
      <summary className="cursor-pointer text-[15px] font-semibold text-acct">
        Ultimo carico per esercizio
      </summary>
      <ul className="mt-2 grid gap-1 text-[15px]">
        {[...ultimi.values()]
          .sort((a, b) => a.nome.localeCompare(b.nome))
          .map((u) => (
            <li key={u.nome} className="flex gap-2">
              <span className="min-w-0 flex-1 truncate">{u.nome}</span>
              <span className="shrink-0 whitespace-nowrap text-mut">
                {u.kg ? `${numero(u.kg)} kg × ${u.rip}` : `${u.rip} rip.`} ·{" "}
                {dataBreve(u.data)}
              </span>
            </li>
          ))}
      </ul>
    </details>
  );
}
