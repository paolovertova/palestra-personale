/**
 * Due versioni della stessa app: quella normale e quella rosa (`VITE_ROSA=1`, pubblicata in /rosa/).
 * La rosa parte vuota: senza il nome, il piano, i pasti e gli obiettivi dell'altra. Stesso codice, quindi i miglioramenti arrivano a tutte e due.
 */
export const ROSA = import.meta.env.VITE_ROSA === '1'

/** Le due versioni stanno sullo stesso indirizzo: ognuna ha il suo cassetto per i dati, anche sullo stesso telefono. */
export const cassetto = (nome: string) => (ROSA ? `${nome}-rosa` : nome)

const FEMMINILE: [RegExp, string][] = [
  [/\b([Ss]draiat|[Ss]edut|[Aa]ppes|[Bb]rav|[Ss]tanc|[Cc]ontent|[Aa]rres|[Pp]artit)o\b/g, '$1a'],
  [/più sano, più sereno/g, 'più sana, più serena'],
]
export const alFemminile = (t: string) => FEMMINILE.reduce((x, [da, a]) => x.replace(da, a), t)
/** Il testo come va scritto in questa versione. */
export const testo = (t: string) => (ROSA ? alFemminile(t) : t)
