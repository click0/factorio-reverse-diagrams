// Factorio 2.1, normal quality. Source: wiki.factorio.com (Inserters, Inserter capacity bonus)

export type InserterId = 'burner' | 'basic' | 'longHanded' | 'fast' | 'bulk' | 'stack'

export interface InserterSpec {
  id: InserterId
  color: string
  /** Full chest-to-chest arm cycle, in ticks */
  cycleTicks: number
  /** Hand size at capacity bonus research level 0..7 */
  capacity: number[]
}

const NON_BULK = [1, 1, 2, 2, 2, 2, 2, 3]

export const INSERTERS: InserterSpec[] = [
  { id: 'burner', color: '#8a6a3a', cycleTicks: 76, capacity: NON_BULK },
  { id: 'basic', color: '#e0a020', cycleTicks: 70, capacity: NON_BULK },
  { id: 'longHanded', color: '#e04040', cycleTicks: 48, capacity: NON_BULK },
  { id: 'fast', color: '#4080e0', cycleTicks: 24, capacity: NON_BULK },
  { id: 'bulk', color: '#9c27b0', cycleTicks: 24, capacity: [2, 3, 4, 5, 6, 8, 10, 12] },
  { id: 'stack', color: '#40e080', cycleTicks: 24, capacity: [6, 7, 8, 9, 10, 12, 14, 16] },
]

/** Chest-to-chest items per second */
export const itemsPerSecond = (ins: InserterSpec, level: number) => (ins.capacity[level] * 60) / ins.cycleTicks
