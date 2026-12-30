import { type ModuleConfig, QUALITY_MODULES, QUALITY_TIERS } from './types'

/** After a successful roll the product has this chance to climb one more tier, repeatedly */
const CHAIN_CHANCE = 0.1
/** A recycler returns a quarter of the ingredients */
const RECYCLER_RETURN = 0.25
const RECYCLER_SLOTS = 4

export function qualityChance(moduleIdx: number, moduleCount: number): number {
  return Math.min(1, (QUALITY_MODULES[moduleIdx].qualityChance * moduleCount) / 100)
}

/**
 * matrix[i][j] = probability that tier-i ingredients give a tier-j product.
 * The first upgrade succeeds with `chance`, every further one with 10%.
 */
export function buildTransitionMatrix(chance: number): number[][] {
  const n = QUALITY_TIERS.length
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (j < i) return 0
      if (i === n - 1) return 1
      if (j === i) return 1 - chance
      const reached = chance * Math.pow(CHAIN_CHANCE, j - i - 1)
      return j === n - 1 ? reached : reached * (1 - CHAIN_CHANCE)
    })
  )
}

export interface GrindResult {
  /** Crafts per product of the target tier or better */
  crafts: number
  /** Normal ingredient sets spent per product of the target tier or better */
  cost: number
}

/**
 * Start from Normal ingredients. Without a recycler, products below the target are discarded.
 * With one, they are recycled (the recycler holds four of the same quality modules) and
 * the returned ingredients are crafted again at whatever tier they came back.
 */
export function grind(config: ModuleConfig, target: number): GrindResult {
  const craft = buildTransitionMatrix(qualityChance(config.moduleIdx, config.moduleCount))
  const recycle = buildTransitionMatrix(qualityChance(config.moduleIdx, RECYCLER_SLOTS))
  const n = QUALITY_TIERS.length

  // Per ingredient set of each tier: expected target products and expected crafts.
  // Ingredients of the target tier always give a target product.
  const products = new Array<number>(n).fill(1)
  const crafts = new Array<number>(n).fill(1)

  for (let i = target - 1; i >= 0; i--) {
    let direct = 0
    for (let j = target; j < n; j++) direct += craft[i][j]

    // back[k] = ingredient sets of tier k returned by recycling the failed products
    const back = new Array<number>(n).fill(0)
    if (config.useRecycler) {
      for (let j = i; j < target; j++) {
        for (let k = j; k < n; k++) back[k] += craft[i][j] * RECYCLER_RETURN * recycle[j][k]
      }
    }

    let p = direct
    let c = 1
    for (let k = i + 1; k < n; k++) {
      p += back[k] * products[k]
      c += back[k] * crafts[k]
    }
    products[i] = p / (1 - back[i])
    crafts[i] = c / (1 - back[i])
  }

  return { crafts: crafts[0] / products[0], cost: 1 / products[0] }
}
