// Costs are built up from Factorio 2.1 base game recipes (wiki.factorio.com) in "raw units":
// an iron or copper plate, coal or stone is 1, and 10 units of a processed oil fluid are 1.
// Water is free. The fluid rate is a modelling choice, the game defines no exchange rate.
const FLUID = 0.1
const STEEL = 5
const CABLE = 0.5
const PLASTIC = (1 + 20 * FLUID) / 2
const SULFUR = (30 * FLUID) / 2
const ACID = (1 + 5 * SULFUR) / 50
const GREEN = 1 + 3 * CABLE
const RED = 4 * CABLE + 2 * GREEN + 2 * PLASTIC
const BLUE = 20 * GREEN + 2 * RED + 5 * ACID
const LDS = 20 + 2 * STEEL + 5 * PLASTIC
const ROCKET_FUEL = 10 * FLUID + 10 * (10 * FLUID)
const ROCKET_PART = 10 * (LDS + BLUE + ROCKET_FUEL)

const MODULE_1 = 5 * RED + 5 * GREEN
const MODULE_2 = 5 * RED + 5 * BLUE + 4 * MODULE_1
const MODULE_3 = 5 * RED + 5 * BLUE + 4 * MODULE_2

export const MODULES = [
  { tier: 1, prodBonus: 0.04, speedPenalty: -0.05, cost: MODULE_1 },
  { tier: 2, prodBonus: 0.06, speedPenalty: -0.10, cost: MODULE_2 },
  { tier: 3, prodBonus: 0.10, speedPenalty: -0.15, cost: MODULE_3 },
]

export const RECIPES = [
  { id: 'greenCircuit', value: GREEN, craftTime: 0.5, silo: false },
  { id: 'redCircuit', value: RED, craftTime: 6, silo: false },
  { id: 'blueCircuit', value: BLUE, craftTime: 10, silo: false },
  { id: 'lowDensity', value: LDS, craftTime: 15, silo: false },
  { id: 'rocketFuel', value: ROCKET_FUEL, craftTime: 15, silo: false },
  { id: 'rocketPart', value: ROCKET_PART, craftTime: 3, silo: true },
]

export const MACHINES = [
  { id: 'asm1', speed: 0.5, slots: 0 },
  { id: 'asm2', speed: 0.75, slots: 2 },
  { id: 'asm3', speed: 1.25, slots: 4 },
]

/** Rocket parts can only be made in the silo */
export const SILO = { id: 'silo', speed: 1, slots: 4 }
