import clsx from 'clsx'
import { useRef, type HTMLAttributes } from 'react'
import { usaEntrata } from './movimento'

export function Card({ className, ...resto }: HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null)
  usaEntrata(ref)
  return <section ref={ref} className={clsx('rounded-3xl border border-line bg-s1 p-5 shadow-card', className)} {...resto} />
}
