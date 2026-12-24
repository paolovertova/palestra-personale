import Dexie from 'dexie'

/** I database della vecchia sezione Album, tolta dall'app: col nome di oggi e con quello di prima. */
const VECCHI = ['album-foto', 'cassaforte']

/** Cancella dal telefono quello che resta della sezione Album. Se non c'è più niente non fa nulla; se non riesce riprova alla prossima apertura. */
export async function togliAlbum(): Promise<void> {
  localStorage.removeItem('locale:album-rimasti')
  for (const nome of VECCHI) await Dexie.delete(nome).catch(() => undefined)
}
