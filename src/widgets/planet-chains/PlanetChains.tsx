import { useState } from 'react'
import { useTranslation } from 'react-i18next'

interface PlanetItem {
  id: string
  color: string
  export?: string // planet or 'nauvis' where this item is shipped to
}

interface PlanetResource {
  id: string
  items: PlanetItem[]
  recipes: { from: string; to: string }[]
  uniqueBuildings: string[]
}

// Factorio 2.1. Source: wube/factorio-data 2.1.28 (recipe prototypes).
// Ingredients brought from other planets or made by basic recipes are left out.
const PLANETS: PlanetResource[] = [
  {
    id: 'vulcanus',
    items: [
      { id: 'lava', color: '#ff4400' },
      { id: 'calcite', color: '#e0d0b0', export: 'nauvis' },
      { id: 'coal', color: '#5a5a5a' },
      { id: 'acid', color: '#c0ff00' },
      { id: 'tungsten-ore', color: '#708090' },
      { id: 'molten-iron', color: '#c06030' },
      { id: 'molten-copper', color: '#d08040' },
      { id: 'iron-plate', color: '#8a9bae' },
      { id: 'copper-plate', color: '#d4874e' },
      { id: 'steel-plate', color: '#b0b0b0' },
      { id: 'carbon', color: '#707070' },
      { id: 'tungsten-carbide', color: '#607080', export: 'nauvis' },
      { id: 'tungsten-plate', color: '#8a9aaa', export: 'nauvis' },
      { id: 'met-science', color: '#ff7043', export: 'nauvis' },
      { id: 'x-big-drill', color: '#c0a040' },
      { id: 'x-concrete', color: '#8a8a8a' },
      { id: 'x-artillery-shell', color: '#f44336' },
    ],
    recipes: [
      { from: 'lava', to: 'molten-iron' },
      { from: 'calcite', to: 'molten-iron' },
      { from: 'lava', to: 'molten-copper' },
      { from: 'calcite', to: 'molten-copper' },
      { from: 'molten-iron', to: 'iron-plate' },
      { from: 'molten-copper', to: 'copper-plate' },
      { from: 'molten-iron', to: 'steel-plate' },
      { from: 'coal', to: 'carbon' },
      { from: 'acid', to: 'carbon' },
      { from: 'tungsten-ore', to: 'tungsten-carbide' },
      { from: 'acid', to: 'tungsten-carbide' },
      { from: 'carbon', to: 'tungsten-carbide' },
      { from: 'tungsten-ore', to: 'tungsten-plate' },
      { from: 'molten-iron', to: 'tungsten-plate' },
      { from: 'tungsten-carbide', to: 'met-science' },
      { from: 'tungsten-plate', to: 'met-science' },
      { from: 'molten-copper', to: 'met-science' },
      { from: 'tungsten-carbide', to: 'x-big-drill' },
      { from: 'molten-iron', to: 'x-big-drill' },
      { from: 'molten-iron', to: 'x-concrete' },
      { from: 'tungsten-plate', to: 'x-artillery-shell' },
      { from: 'calcite', to: 'x-artillery-shell' },
    ],
    uniqueBuildings: ['foundry', 'big-mining-drill'],
  },
  {
    id: 'fulgora',
    items: [
      { id: 'scrap', color: '#8a8a6a' },
      { id: 'heavy-oil', color: '#a05030' },
      { id: 'holmium-ore', color: '#4080c0' },
      { id: 'stone', color: '#a09070' },
      { id: 'ice', color: '#a0d0f0' },
      { id: 'battery', color: '#80c080' },
      { id: 'blue-circuit', color: '#4060ff' },
      { id: 'steel-plate', color: '#b0b0b0' },
      { id: 'holmium-solution', color: '#c060a0' },
      { id: 'electrolyte', color: '#7060d0' },
      { id: 'holmium-plate', color: '#5090d0', export: 'nauvis' },
      { id: 'superconductor', color: '#60c0e0', export: 'nauvis' },
      { id: 'supercapacitor', color: '#40b0d0', export: 'nauvis' },
      { id: 'x-em-science', color: '#2196f3' },
      { id: 'x-quality-module', color: '#9c27b0' },
    ],
    recipes: [
      { from: 'scrap', to: 'holmium-ore' },
      { from: 'scrap', to: 'stone' },
      { from: 'scrap', to: 'ice' },
      { from: 'scrap', to: 'battery' },
      { from: 'scrap', to: 'blue-circuit' },
      { from: 'scrap', to: 'steel-plate' },
      { from: 'holmium-ore', to: 'holmium-solution' },
      { from: 'stone', to: 'holmium-solution' },
      { from: 'ice', to: 'holmium-solution' },
      { from: 'holmium-solution', to: 'electrolyte' },
      { from: 'stone', to: 'electrolyte' },
      { from: 'heavy-oil', to: 'electrolyte' },
      { from: 'holmium-solution', to: 'holmium-plate' },
      { from: 'holmium-plate', to: 'superconductor' },
      { from: 'holmium-plate', to: 'supercapacitor' },
      { from: 'superconductor', to: 'supercapacitor' },
      { from: 'battery', to: 'supercapacitor' },
      { from: 'electrolyte', to: 'supercapacitor' },
      { from: 'supercapacitor', to: 'x-em-science' },
      { from: 'electrolyte', to: 'x-em-science' },
      { from: 'holmium-solution', to: 'x-em-science' },
      { from: 'superconductor', to: 'x-quality-module' },
    ],
    uniqueBuildings: ['em-plant', 'lightning-rod', 'recycler'],
  },
  {
    id: 'gleba',
    items: [
      { id: 'yumako-seed', color: '#ff9800' },
      { id: 'jellynut-seed', color: '#e91e63' },
      { id: 'spoilage', color: '#8a7a6a' },
      { id: 'yumako-fruit', color: '#ffb040' },
      { id: 'jellynut', color: '#f06292' },
      { id: 'yumako-mash', color: '#ffc060' },
      { id: 'jelly', color: '#ff4081' },
      { id: 'bioflux', color: '#4caf50', export: 'nauvis' },
      { id: 'nutrients', color: '#8bc34a' },
      { id: 'pentapod-egg', color: '#9c27b0' },
      { id: 'carbon', color: '#707070' },
      { id: 'carbon-fiber', color: '#9a9ab0', export: 'nauvis' },
      { id: 'ag-science', color: '#66bb6a', export: 'nauvis' },
      { id: 'x-rocket-fuel', color: '#ff9800' },
      { id: 'x-capture-rocket', color: '#f44336' },
    ],
    recipes: [
      { from: 'yumako-seed', to: 'yumako-fruit' },
      { from: 'jellynut-seed', to: 'jellynut' },
      { from: 'yumako-fruit', to: 'yumako-mash' },
      { from: 'jellynut', to: 'jelly' },
      { from: 'yumako-mash', to: 'bioflux' },
      { from: 'jelly', to: 'bioflux' },
      { from: 'bioflux', to: 'nutrients' },
      { from: 'nutrients', to: 'pentapod-egg' },
      { from: 'spoilage', to: 'carbon' },
      { from: 'yumako-mash', to: 'carbon-fiber' },
      { from: 'carbon', to: 'carbon-fiber' },
      { from: 'bioflux', to: 'ag-science' },
      { from: 'pentapod-egg', to: 'ag-science' },
      { from: 'jelly', to: 'x-rocket-fuel' },
      { from: 'bioflux', to: 'x-rocket-fuel' },
      { from: 'bioflux', to: 'x-capture-rocket' },
    ],
    uniqueBuildings: ['biochamber', 'agricultural-tower', 'heating-tower'],
  },
  {
    id: 'aquilo',
    items: [
      { id: 'ammoniacal-solution', color: '#0097a7' },
      { id: 'lithium-brine', color: '#90caf0' },
      { id: 'fluorine', color: '#c0e060' },
      { id: 'ammonia', color: '#00bcd4' },
      { id: 'ice', color: '#a0d0f0' },
      { id: 'lithium', color: '#b0c4de' },
      { id: 'lithium-plate', color: '#c0d4ee', export: 'nauvis' },
      { id: 'fluoroketone-hot', color: '#d07070' },
      { id: 'fluoroketone-cold', color: '#70b0d0' },
      { id: 'quantum-processor', color: '#e040ff', export: 'nauvis' },
      { id: 'fusion-cell', color: '#ff6090', export: 'nauvis' },
      { id: 'x-cryo-science', color: '#00bcd4' },
      { id: 'x-fusion-reactor', color: '#ff6090' },
      { id: 'x-railgun', color: '#b0b0ff' },
    ],
    recipes: [
      { from: 'ammoniacal-solution', to: 'ammonia' },
      { from: 'ammoniacal-solution', to: 'ice' },
      { from: 'lithium-brine', to: 'lithium' },
      { from: 'ammonia', to: 'lithium' },
      { from: 'lithium', to: 'lithium-plate' },
      { from: 'fluorine', to: 'fluoroketone-hot' },
      { from: 'ammonia', to: 'fluoroketone-hot' },
      { from: 'lithium', to: 'fluoroketone-hot' },
      { from: 'fluoroketone-hot', to: 'fluoroketone-cold' },
      { from: 'lithium-plate', to: 'quantum-processor' },
      { from: 'fluoroketone-cold', to: 'quantum-processor' },
      { from: 'lithium-plate', to: 'fusion-cell' },
      { from: 'ammonia', to: 'fusion-cell' },
      { from: 'ice', to: 'x-cryo-science' },
      { from: 'lithium-plate', to: 'x-cryo-science' },
      { from: 'fluoroketone-cold', to: 'x-cryo-science' },
      { from: 'quantum-processor', to: 'x-fusion-reactor' },
      { from: 'quantum-processor', to: 'x-railgun' },
      { from: 'fluoroketone-cold', to: 'x-railgun' },
    ],
    uniqueBuildings: ['cryogenic-plant', 'fusion-reactor'],
  },
]

const PLANET_COLORS: Record<string, string> = {
  vulcanus: '#ff5722',
  fulgora: '#2196f3',
  gleba: '#8bc34a',
  aquilo: '#00bcd4',
}

const SVG_H = 380
const NODE_W = 108
const NODE_H = 26

export default function PlanetChains() {
  const { t } = useTranslation()
  const [planetIdx, setPlanetIdx] = useState(0)

  const planet = PLANETS[planetIdx]
  const color = PLANET_COLORS[planet.id]

  // Layout: BFS depth assignment
  const depths = new Map<string, number>()
  for (const it of planet.items) {
    if (!planet.recipes.some(r => r.to === it.id && r.from !== it.id)) {
      depths.set(it.id, 0)
    }
  }

  let changed = true
  let safety = 0
  while (changed && safety++ < 20) {
    changed = false
    for (const r of planet.recipes) {
      if (r.from === r.to) continue
      const fromDepth = depths.get(r.from)
      if (fromDepth === undefined) continue
      const newDepth = fromDepth + 1
      if (!depths.has(r.to) || depths.get(r.to)! < newDepth) {
        depths.set(r.to, newDepth)
        changed = true
      }
    }
  }

  for (const it of planet.items) {
    if (!depths.has(it.id)) depths.set(it.id, 0)
  }

  const maxDepth = Math.max(...depths.values(), 1)
  const SVG_W = Math.max(700, (maxDepth + 1) * (NODE_W + 34) + 30)

  const tiers = new Map<number, string[]>()
  for (const [id, depth] of depths) {
    if (!tiers.has(depth)) tiers.set(depth, [])
    tiers.get(depth)!.push(id)
  }

  const PAD = 30
  const positions = new Map<string, { x: number; y: number }>()
  for (const [depth, ids] of tiers) {
    const x = PAD + NODE_W / 2 + (depth / maxDepth) * (SVG_W - PAD * 2 - NODE_W)
    const totalH = ids.length * (NODE_H + 8) - 8
    const startY = (SVG_H - totalH) / 2
    ids.forEach((id, i) => {
      positions.set(id, { x, y: startY + i * (NODE_H + 8) })
    })
  }

  const itemMap = new Map(planet.items.map(it => [it.id, it]))

  return (
    <div>
      <div className="controls-row">
        {PLANETS.map((p, i) => (
          <button key={p.id} className={`btn ${i === planetIdx ? 'active' : ''}`}
            style={i === planetIdx ? { borderColor: PLANET_COLORS[p.id], color: PLANET_COLORS[p.id] } : {}}
            onClick={() => setPlanetIdx(i)}>
            {t(`surface.${p.id}`)}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ width: '100%', maxWidth: SVG_W, background: '#0d1117', borderRadius: 4, marginTop: 8 }}>
        <defs>
          <marker id="planet-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill={color + '80'} />
          </marker>
          <marker id="export-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#ffffff40" />
          </marker>
        </defs>

        {/* Recipe edges */}
        {planet.recipes.map((r, i) => {
          if (r.from === r.to) return null
          const from = positions.get(r.from)
          const to = positions.get(r.to)
          if (!from || !to) return null
          const isExport = r.to.startsWith('x-')
          return (
            <line key={i} x1={from.x + NODE_W / 2 + 2} y1={from.y + NODE_H / 2}
              x2={to.x - NODE_W / 2 - 6} y2={to.y + NODE_H / 2}
              stroke={isExport ? '#ffffff30' : color + '50'} strokeWidth={isExport ? 1 : 1.5}
              strokeDasharray={isExport ? '4,3' : 'none'}
              markerEnd={isExport ? 'url(#export-arrow)' : 'url(#planet-arrow)'} />
          )
        })}

        {/* Item nodes */}
        {planet.items.map(it => {
          const pos = positions.get(it.id)
          if (!pos) return null
          const isExport = it.id.startsWith('x-')
          const hasExport = it.export && !isExport
          return (
            <g key={it.id}>
              <rect x={pos.x - NODE_W / 2} y={pos.y} width={NODE_W} height={NODE_H} rx={4} fill="#0d1117" />
              <rect x={pos.x - NODE_W / 2} y={pos.y} width={NODE_W} height={NODE_H} rx={4}
                fill={it.color + (isExport ? '10' : '20')}
                stroke={isExport ? '#ffffff30' : it.color + '80'}
                strokeWidth={1}
                strokeDasharray={isExport ? '3,2' : 'none'} />
              <text x={pos.x} y={pos.y + NODE_H / 2 + 4} textAnchor="middle"
                fill={isExport ? '#ffffff60' : '#ffffffcc'} fontSize={8}>
                {t(`planet.item.${it.id}`)}
              </text>
              {hasExport && (
                <text x={pos.x + NODE_W / 2 - 2} y={pos.y + 8} textAnchor="end"
                  fill="#4caf5080" fontSize={7}>→ {t(`surface.${it.export}`)}</text>
              )}
            </g>
          )
        })}
      </svg>

      <div style={{ marginTop: 8, display: 'flex', gap: 12, fontSize: 10, color: '#ffffff60' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <span style={{ width: 16, height: 2, background: color, display: 'inline-block' }} />
          {t('planet.localRecipe')}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <span style={{ width: 16, height: 2, background: '#ffffff30', display: 'inline-block', borderTop: '1px dashed #ffffff60' }} />
          {t('planet.exportUse')}
        </span>
      </div>

      <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
        <strong style={{ color }}>{t('planet.uniqueBuildings')}:</strong>{' '}
        {planet.uniqueBuildings.map(b => t(`planet.building.${b}`)).join(', ')}
      </div>
    </div>
  )
}
