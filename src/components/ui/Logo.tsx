/** Il logo: un manubrio azzurro. */
export function Logo({ dimensione = 30 }: { dimensione?: number }) {
  return (
    <svg width={dimensione} height={dimensione} viewBox="0 0 30 30" aria-hidden="true" className="shrink-0">
      <rect width="30" height="30" rx="8" fill="var(--acc)" />
      <path d="M9 9v12M21 9v12M5.5 12v6M24.5 12v6M9 15h12" stroke="var(--acc-ink)" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  )
}
