// Factorio 2.0 recipes, normal quality. Source: wiki.factorio.com

export interface Tier {
  id: 'asm1' | 'asm2' | 'asm3' | 'em'
  speed: number
  slots: number
  baseProd: number
}

export const TIERS: Tier[] = [
  { id: 'asm1', speed: 0.5, slots: 0, baseProd: 0 },
  { id: 'asm2', speed: 0.75, slots: 2, baseProd: 0 },
  { id: 'asm3', speed: 1.25, slots: 4, baseProd: 0 },
  { id: 'em', speed: 2, slots: 5, baseProd: 0.5 },
]
const [, ASM2, ASM3] = TIERS

// Productivity module 3
const MODULE_PROD = 0.1
const MODULE_SPEED = -0.15

type Maker = 'assembler' | 'em' | 'furnace' | 'chemical'

interface Item {
  time: number
  output: number
  /** 'em' = assembler recipe that an electromagnetic plant can also make */
  maker: Maker
  /** Has a fluid ingredient, so assembler 1 cannot craft it */
  fluid?: boolean
  /** Productivity modules are only allowed for intermediate products */
  prodAllowed: boolean
}

const ITEMS = {
  copperCable: { time: 0.5, output: 2, maker: 'em', prodAllowed: true },
  greenCircuit: { time: 0.5, output: 1, maker: 'em', prodAllowed: true },
  redCircuit: { time: 6, output: 1, maker: 'em', prodAllowed: true },
  blueCircuit: { time: 10, output: 1, maker: 'em', fluid: true, prodAllowed: true },
  plastic: { time: 1, output: 2, maker: 'chemical', prodAllowed: true },
  sulfur: { time: 1, output: 2, maker: 'chemical', prodAllowed: true },
  solidFuel: { time: 1, output: 1, maker: 'chemical', prodAllowed: true },
  rocketFuel: { time: 15, output: 1, maker: 'assembler', fluid: true, prodAllowed: true },
  ironPlate: { time: 3.2, output: 1, maker: 'furnace', prodAllowed: true },
  steel: { time: 16, output: 1, maker: 'furnace', prodAllowed: true },
  gear: { time: 0.5, output: 1, maker: 'assembler', prodAllowed: true },
  engine: { time: 10, output: 1, maker: 'assembler', prodAllowed: true },
  inserter: { time: 0.5, output: 1, maker: 'assembler', prodAllowed: false },
  belt: { time: 0.5, output: 2, maker: 'assembler', prodAllowed: false },
  piercingRounds: { time: 6, output: 2, maker: 'assembler', prodAllowed: false },
  grenade: { time: 8, output: 1, maker: 'assembler', prodAllowed: false },
  wall: { time: 0.5, output: 1, maker: 'assembler', prodAllowed: false },
  scienceRed: { time: 5, output: 1, maker: 'assembler', prodAllowed: true },
  scienceGreen: { time: 6, output: 1, maker: 'assembler', prodAllowed: true },
  scienceBlue: { time: 24, output: 2, maker: 'assembler', prodAllowed: true },
  scienceBlack: { time: 10, output: 2, maker: 'assembler', prodAllowed: true },
  rail: { time: 0.5, output: 2, maker: 'assembler', prodAllowed: false },
  electricFurnace: { time: 5, output: 1, maker: 'assembler', prodAllowed: false },
  prodModule: { time: 15, output: 1, maker: 'em', prodAllowed: false },
  robotFrame: { time: 20, output: 1, maker: 'assembler', prodAllowed: true },
  lowDensity: { time: 15, output: 1, maker: 'assembler', prodAllowed: true },
  sciencePurple: { time: 21, output: 3, maker: 'assembler', prodAllowed: true },
  scienceYellow: { time: 21, output: 3, maker: 'assembler', prodAllowed: true },
} satisfies Record<string, Item>

export type ItemId = keyof typeof ITEMS

export interface Chain {
  product: ItemId
  /** Ingredients made in machines, amount per craft */
  ingredients: [ItemId, number][]
}

export const CHAINS: Chain[] = [
  { product: 'greenCircuit', ingredients: [['copperCable', 3]] },
  { product: 'redCircuit', ingredients: [['copperCable', 4], ['greenCircuit', 2], ['plastic', 2]] },
  { product: 'blueCircuit', ingredients: [['greenCircuit', 20], ['redCircuit', 2]] },
  { product: 'steel', ingredients: [['ironPlate', 5]] },
  { product: 'rocketFuel', ingredients: [['solidFuel', 10]] },
]

export const SCIENCE_CHAINS: Chain[] = [
  { product: 'scienceRed', ingredients: [['gear', 1]] },
  { product: 'scienceGreen', ingredients: [['inserter', 1], ['belt', 1]] },
  { product: 'scienceBlack', ingredients: [['piercingRounds', 1], ['grenade', 1], ['wall', 2]] },
  { product: 'scienceBlue', ingredients: [['redCircuit', 3], ['engine', 2], ['sulfur', 1]] },
  { product: 'sciencePurple', ingredients: [['rail', 30], ['electricFurnace', 1], ['prodModule', 1]] },
  { product: 'scienceYellow', ingredients: [['lowDensity', 3], ['blueCircuit', 2], ['robotFrame', 1]] },
]

export type MachineId = Tier['id'] | 'stoneFurnace' | 'chemicalPlant'

function machineFor(item: Item, tier: Tier): { id: MachineId; speed: number; slots: number; baseProd: number } {
  if (item.maker === 'furnace') return { id: 'stoneFurnace', speed: 1, slots: 0, baseProd: 0 }
  if (item.maker === 'chemical') return { id: 'chemicalPlant', speed: 1, slots: 3, baseProd: 0 }
  if (tier.id === 'em' && item.maker !== 'em') return ASM3
  if (tier.id === 'asm1' && item.fluid) return ASM2
  return tier
}

/** Crafts per second and output multiplier of one machine */
function machineRate(item: Item, tier: Tier, modules: boolean) {
  const m = machineFor(item, tier)
  const slots = modules && item.prodAllowed ? m.slots : 0
  return {
    machine: m.id,
    crafts: (m.speed * (1 + slots * MODULE_SPEED)) / item.time,
    prod: 1 + m.baseProd + slots * MODULE_PROD,
  }
}

export interface MachineCount {
  item: ItemId
  machine: MachineId
  count: number
}

/** Machines needed to keep `productMachines` machines of the final product running non-stop. */
export function solveChain(chain: Chain, tier: Tier, modules: boolean, productMachines: number) {
  const product: Item = ITEMS[chain.product]
  const rate = machineRate(product, tier, modules)
  const craftsPerSec = productMachines * rate.crafts

  const machines: MachineCount[] = [{ item: chain.product, machine: rate.machine, count: productMachines }]
  for (const [id, amount] of chain.ingredients) {
    const item: Item = ITEMS[id]
    const r = machineRate(item, tier, modules)
    machines.push({ item: id, machine: r.machine, count: (craftsPerSec * amount) / (r.crafts * item.output * r.prod) })
  }
  return { machines, outputPerMin: craftsPerSec * product.output * rate.prod * 60 }
}

/** Smallest whole-number ratio, or null when there is none of a practical size. */
export function wholeRatio(counts: number[]): number[] | null {
  for (let k = 1; k <= 60; k++) {
    const scaled = counts.map(c => (c / counts[0]) * k)
    if (scaled.every(c => Math.abs(c - Math.round(c)) < 1e-6)) return scaled.map(Math.round)
  }
  return null
}
