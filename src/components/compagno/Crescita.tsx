import { useEffect } from 'react'
import { cassetto } from '../../app/versione'
import { useCompagno } from '../../hooks/useCompagno'
import { FORME } from '../../lib/diario/compagno'
import { festeggia } from '../ui/Festa'

const LIVELLO = cassetto('compagno-livello')

/** Non si vede: in qualunque schermata sei, quando il drago sale di livello lo dice. */
export function Crescita() {
  const c = useCompagno()
  const livello = c?.livello
  const nome = c?.nome
  useEffect(() => {
    if (!livello) return
    let prima = 0
    try {
      prima = Number(localStorage.getItem(LIVELLO)) || 0
      localStorage.setItem(LIVELLO, String(livello))
    } catch {
      return // navigazione privata: pazienza
    }
    if (!prima || livello <= prima) return
    const nuova = FORME.find((f) => f.da > prima && f.da <= livello)
    const chi = nome || 'Il tuo drago'
    const t = setTimeout(() => festeggia(nuova ? `${chi} si è trasformato: ${nuova.nome}!` : `${chi} è al livello ${livello}!`), 900)
    return () => clearTimeout(t)
  }, [livello, nome])
  return null
}
