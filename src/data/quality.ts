// Factorio 2.1 quality tiers. Source: wube/factorio-data 2.1.28 (quality prototypes)
export type QualityId = 'normal' | 'uncommon' | 'rare' | 'epic' | 'legendary'

export interface QualityTier {
  id: QualityId
  /** Most stats scale with the level; legendary is level 5, not 4 */
  level: number
  color: string
  cargoWagonSlots: number
  locomotivePower: number
  rollingStockSpeed: number
}

export const QUALITIES: QualityTier[] = [
  { id: 'normal', level: 0, color: '#8a8a8a', cargoWagonSlots: 1, locomotivePower: 1, rollingStockSpeed: 1 },
  { id: 'uncommon', level: 1, color: '#4caf50', cargoWagonSlots: 1.25, locomotivePower: 1.2, rollingStockSpeed: 1.03 },
  { id: 'rare', level: 2, color: '#2196f3', cargoWagonSlots: 1.5, locomotivePower: 1.4, rollingStockSpeed: 1.06 },
  { id: 'epic', level: 3, color: '#9c27b0', cargoWagonSlots: 1.75, locomotivePower: 1.6, rollingStockSpeed: 1.09 },
  { id: 'legendary', level: 5, color: '#ff9800', cargoWagonSlots: 2.5, locomotivePower: 2, rollingStockSpeed: 1.15 },
]

/** +30% per level: crafting speed, pump rate, tank and fluid wagon capacity, health */
export const qualityBonus = (q: QualityTier) => 1 + 0.3 * q.level
