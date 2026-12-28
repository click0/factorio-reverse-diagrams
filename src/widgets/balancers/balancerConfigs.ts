export interface BalancerConfig {
  id: string
  /** Belts per stage. Splitter i of every stage joins slots 2i and 2i+1. */
  lanes: number
  inputs: number[]
  outputs: number[]
  stages: number
  /** wires[s][slot] = slot of stage s+1 that this output of stage s feeds */
  wires: number[][]
  /** Belts returning from a last-stage output slot to a first-stage input slot */
  loops: { from: number; to: number }[]
  throughputUnlimited: boolean
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const CROSS_4 = [0, 2, 1, 3]
const WIRES_8 = [[0, 2, 1, 3, 4, 6, 5, 7], [0, 2, 4, 6, 1, 3, 5, 7]]

export const CONFIGS: BalancerConfig[] = [
  { id: '1to2', lanes: 2, inputs: [0], outputs: range(2), stages: 1, wires: [], loops: [], throughputUnlimited: true },
  { id: '2to2', lanes: 2, inputs: range(2), outputs: range(2), stages: 1, wires: [], loops: [], throughputUnlimited: true },
  { id: '4to4', lanes: 4, inputs: range(4), outputs: range(4), stages: 2, wires: [CROSS_4], loops: [], throughputUnlimited: false },
  // A third stage removes the bottleneck of the two-stage 4→4
  { id: '4to4tu', lanes: 4, inputs: range(4), outputs: range(4), stages: 3, wires: [CROSS_4, CROSS_4], loops: [], throughputUnlimited: true },
  // 8→8 with two outputs looped back to the two spare inputs
  { id: '6to6', lanes: 8, inputs: range(6), outputs: range(6), stages: 3, wires: WIRES_8, loops: [{ from: 6, to: 6 }, { from: 7, to: 7 }], throughputUnlimited: false },
  { id: '8to8', lanes: 8, inputs: range(8), outputs: range(8), stages: 3, wires: WIRES_8, loops: [], throughputUnlimited: false },
]
