export type Priority = 'none' | 'left' | 'right'
type Pair = [left: number, right: number]

/** Shares `total` between two belts that can take at most `max` each. Needs total <= max[0] + max[1]. */
function share(total: number, max: Pair, priority: Priority): Pair {
  const [l, r] = max
  if (priority === 'left') {
    const left = Math.min(l, total)
    return [left, total - left]
  }
  if (priority === 'right') {
    const right = Math.min(r, total)
    return [total - right, right]
  }
  // Even split; what one side cannot take goes to the other
  const left = Math.min(l, Math.max(total / 2, total - r))
  return [left, total - left]
}

/** Belt flows are fractions of a full belt. `demand` is how much each output belt can carry away. */
export function solveSplitter(supply: Pair, demand: Pair, inPriority: Priority, outPriority: Priority) {
  const total = Math.min(supply[0] + supply[1], demand[0] + demand[1])
  return { total, taken: share(total, supply, inPriority), sent: share(total, demand, outPriority) }
}

/** Splitter halves each lane, then each branch is side-loaded onto one lane of the output belt. */
export function solveLaneBalancer(left: number, right: number) {
  return { branch: [left / 2, right / 2] as Pair, out: (left + right) / 2 }
}
