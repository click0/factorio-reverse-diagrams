export type Mode = 'basic' | 'advanced' | 'coalLiquefaction'

type Fluid = 'crude' | 'water' | 'steam' | 'coal' | 'heavy' | 'light' | 'petroleum'
type Amounts = Partial<Record<Fluid, number>>

interface Recipe {
  craftTime: number
  inputs: Amounts
  outputs: Amounts
}

const REFINERY_RECIPES: Record<Mode, Recipe> = {
  basic: { craftTime: 5, inputs: { crude: 100 }, outputs: { petroleum: 45 } },
  advanced: {
    craftTime: 5,
    inputs: { crude: 100, water: 50 },
    outputs: { heavy: 25, light: 45, petroleum: 55 },
  },
  coalLiquefaction: {
    craftTime: 5,
    inputs: { coal: 10, heavy: 25, steam: 50 },
    outputs: { heavy: 90, light: 20, petroleum: 10 },
  },
}

const HEAVY_CRACKING = { craftTime: 2, heavy: 40, water: 30, light: 30 }
const LIGHT_CRACKING = { craftTime: 2, light: 30, water: 30, petroleum: 20 }

export interface OilResult {
  refineries: number
  heavyCrackers: number
  lightCrackers: number
  /** Share of the built cracking capacity that is actually used, 0..1 */
  heavyCrackerLoad: number
  lightCrackerLoad: number
  /** All flows are in units per second */
  crudeIn: number
  waterIn: number
  steamIn: number
  coalIn: number
  heavyOut: number
  heavyRecycled: number
  heavyCracked: number
  lightOut: number
  lightFromHeavy: number
  lightCracked: number
  petroleumOut: number
  petroleumFromLight: number
  petroleumTotal: number
  waterHeavyCracking: number
  waterLightCracking: number
  waterTotal: number
}

// Tolerance keeps float noise (e.g. 6.0000000001) from adding a machine
const ceilCount = (x: number) => Math.max(0, Math.ceil(x - 1e-9))

/**
 * Whole refineries run at full speed; crackers process exactly what they are
 * fed, so rounding their count up lowers their load instead of inventing fluid.
 */
export function calculate(mode: Mode, targetPetroleum: number): OilResult {
  const { craftTime, inputs, outputs } = REFINERY_RECIPES[mode]
  const inRate = (f: Fluid) => (inputs[f] ?? 0) / craftTime
  const outRate = (f: Fluid) => (outputs[f] ?? 0) / craftTime

  const lightPerHeavy = HEAVY_CRACKING.light / HEAVY_CRACKING.heavy
  const petroleumPerLight = LIGHT_CRACKING.petroleum / LIGHT_CRACKING.light

  const netHeavy = outRate('heavy') - inRate('heavy')
  const petroleumPerRefinery =
    outRate('petroleum') + (outRate('light') + netHeavy * lightPerHeavy) * petroleumPerLight

  const refineries = ceilCount(targetPetroleum / petroleumPerRefinery)

  const heavyCracked = refineries * netHeavy
  const lightFromHeavy = heavyCracked * lightPerHeavy
  const lightOut = refineries * outRate('light')
  const lightCracked = lightOut + lightFromHeavy
  const petroleumOut = refineries * outRate('petroleum')
  const petroleumFromLight = lightCracked * petroleumPerLight

  const heavyPlants = heavyCracked / (HEAVY_CRACKING.heavy / HEAVY_CRACKING.craftTime)
  const lightPlants = lightCracked / (LIGHT_CRACKING.light / LIGHT_CRACKING.craftTime)
  const heavyCrackers = ceilCount(heavyPlants)
  const lightCrackers = ceilCount(lightPlants)

  const waterIn = refineries * inRate('water')
  const waterHeavyCracking = heavyCracked * (HEAVY_CRACKING.water / HEAVY_CRACKING.heavy)
  const waterLightCracking = lightCracked * (LIGHT_CRACKING.water / LIGHT_CRACKING.light)

  return {
    refineries,
    heavyCrackers,
    lightCrackers,
    heavyCrackerLoad: heavyCrackers > 0 ? heavyPlants / heavyCrackers : 0,
    lightCrackerLoad: lightCrackers > 0 ? lightPlants / lightCrackers : 0,
    crudeIn: refineries * inRate('crude'),
    waterIn,
    steamIn: refineries * inRate('steam'),
    coalIn: refineries * inRate('coal'),
    heavyOut: refineries * outRate('heavy'),
    heavyRecycled: refineries * inRate('heavy'),
    heavyCracked,
    lightOut,
    lightFromHeavy,
    lightCracked,
    petroleumOut,
    petroleumFromLight,
    petroleumTotal: petroleumOut + petroleumFromLight,
    waterHeavyCracking,
    waterLightCracking,
    waterTotal: waterIn + waterHeavyCracking + waterLightCracking,
  }
}
