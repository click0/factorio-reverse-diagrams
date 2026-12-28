// Nauvis day/night cycle and solar power, normal quality. Source: wiki.factorio.com (Time, Solar panel)

export const DAY_TICKS = 12600
export const DUSK_TICKS = 5040
export const NIGHT_TICKS = 2520
export const DAWN_TICKS = 5040
export const CYCLE_TICKS = DAY_TICKS + DUSK_TICKS + NIGHT_TICKS + DAWN_TICKS

export const PANEL_PEAK_KW = 60
/** Average over the whole cycle: 42 kW */
export const PANEL_AVG_KW = (PANEL_PEAK_KW * (DAY_TICKS + (DUSK_TICKS + DAWN_TICKS) / 2)) / CYCLE_TICKS
export const ACCUMULATOR_KJ = 5000
/** Accumulators per panel that carry the average output through the night */
export const ACC_PER_PANEL = 0.84672

/** Share of peak output (0..1) at a moment of the cycle; tick 0 is the start of full daylight */
export function daylight(tick: number): number {
  const t = tick % CYCLE_TICKS
  if (t < DAY_TICKS) return 1
  if (t < DAY_TICKS + DUSK_TICKS) return 1 - (t - DAY_TICKS) / DUSK_TICKS
  if (t < DAY_TICKS + DUSK_TICKS + NIGHT_TICKS) return 0
  return (t - DAY_TICKS - DUSK_TICKS - NIGHT_TICKS) / DAWN_TICKS
}

/** Panels and accumulators for a constant load */
export function solarSetup(loadKW: number) {
  const panels = loadKW / PANEL_AVG_KW
  return { panels: Math.ceil(panels - 1e-9), accumulators: Math.ceil(panels * ACC_PER_PANEL - 1e-9) }
}
