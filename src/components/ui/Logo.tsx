import { ROSA } from '../../app/versione'

/** Il logo: la stessa icona dell'app. */
export function Logo({ dimensione = 32 }: { dimensione?: number }) {
  return <img src={`${import.meta.env.BASE_URL}${ROSA ? 'icona-rosa' : 'icona'}.svg`} width={dimensione} height={dimensione} alt="" draggable={false} className="shrink-0" />
}
