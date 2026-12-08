import { Link } from 'react-router'
import { classiBottone } from '../components/ui/Bottone'
import { StatoVuoto } from '../components/ui/StatoVuoto'

export default function NonTrovata() {
  return (
    <StatoVuoto
      titolo="Pagina non trovata"
      testo="Questa pagina non esiste: torna all’allenamento di oggi."
      azione={<Link to="/" className={classiBottone('primario')}>Torna a Oggi</Link>}
    />
  )
}
