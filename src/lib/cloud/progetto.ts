import type { ConfigFirebase } from './firebase'

/**
 * Il progetto Firebase dell'app (configurazione web di Firebase: non è segreta,
 * i dati sono protetti dal login e dalle regole in firestore.rules).
 * Finché è null l'app funziona solo su questo dispositivo; si può anche incollare
 * la configurazione in Impostazioni → Cloud e sincronizzazione.
 */
export const PROGETTO_FIREBASE: ConfigFirebase | null = null
