import { leggiMeta, scriviMeta } from '../../db/db'
import { routinePronte, type Routine } from './movimenti'

/** Le routine create da te (stretching o mobilità con i movimenti che scegli). */
export const leggiRoutinePersonali = () => leggiMeta<Routine[]>('routine-personali', [])
export const salvaRoutinePersonali = (r: Routine[]) => scriviMeta('routine-personali', r)

/** Tutte le routine: quelle pronte e le tue. */
export async function tutteLeRoutine(): Promise<Routine[]> {
  return [...routinePronte(), ...(await leggiRoutinePersonali()).map((r) => ({ ...r, personale: true }))]
}
