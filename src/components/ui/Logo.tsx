/** Il logo: la stessa icona dell'app. Non riceve il tocco, così tenendo premuto non si apre il menu delle immagini. */
export function Logo({ dimensione = 32 }: { dimensione?: number }) {
  return <img src={`${import.meta.env.BASE_URL}icona.svg`} width={dimensione} height={dimensione} alt="" draggable={false} className="pointer-events-none shrink-0 select-none" />
}
