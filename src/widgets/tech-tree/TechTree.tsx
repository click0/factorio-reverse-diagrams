import { useState, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

interface Technology {
  id: string
  tier: number
  prerequisites: string[]
  sciencePacks: string[]
  cost: number
}

// Factorio 2.1 with Space Age. Source: wube/factorio-data 2.1.28 (technology prototypes).
// Only key technologies are listed; an edge may skip technologies in between.
// cost 0: unlocked by a trigger (see tech.trigger.*) instead of science packs.
const TECHS: Technology[] = [
  { id: 'steam-power', tier: 0, prerequisites: [], sciencePacks: [], cost: 0 },
  { id: 'electronics', tier: 0, prerequisites: [], sciencePacks: [], cost: 0 },
  { id: 'automation-science-pack', tier: 1, prerequisites: ['steam-power', 'electronics'], sciencePacks: [], cost: 0 },
  { id: 'automation', tier: 2, prerequisites: ['automation-science-pack'], sciencePacks: ['automation'], cost: 10 },
  { id: 'logistics', tier: 2, prerequisites: ['automation-science-pack'], sciencePacks: ['automation'], cost: 20 },
  { id: 'steel-processing', tier: 2, prerequisites: ['automation-science-pack'], sciencePacks: ['automation'], cost: 50 },
  { id: 'logistic-science-pack', tier: 2, prerequisites: ['automation-science-pack'], sciencePacks: ['automation'], cost: 75 },
  { id: 'military', tier: 2, prerequisites: ['automation-science-pack'], sciencePacks: ['automation'], cost: 10 },
  { id: 'oil-processing', tier: 3, prerequisites: ['automation', 'steel-processing', 'logistic-science-pack'], sciencePacks: [], cost: 0 },
  { id: 'military-science-pack', tier: 3, prerequisites: ['steel-processing', 'logistic-science-pack', 'military'], sciencePacks: ['automation', 'logistic'], cost: 30 },
  { id: 'advanced-circuit', tier: 4, prerequisites: ['oil-processing'], sciencePacks: ['automation', 'logistic'], cost: 200 },
  { id: 'modules', tier: 5, prerequisites: ['advanced-circuit'], sciencePacks: ['automation', 'logistic'], cost: 100 },
  { id: 'chemical-science-pack', tier: 5, prerequisites: ['advanced-circuit'], sciencePacks: ['automation', 'logistic'], cost: 75 },
  { id: 'processing-unit', tier: 6, prerequisites: ['chemical-science-pack'], sciencePacks: ['automation', 'logistic', 'chemical'], cost: 300 },
  { id: 'robotics', tier: 6, prerequisites: ['chemical-science-pack'], sciencePacks: ['automation', 'logistic', 'chemical'], cost: 75 },
  { id: 'nuclear-power', tier: 6, prerequisites: ['chemical-science-pack'], sciencePacks: ['automation', 'logistic', 'chemical'], cost: 800 },
  { id: 'production-science-pack', tier: 6, prerequisites: ['logistics', 'modules', 'chemical-science-pack'], sciencePacks: ['automation', 'logistic', 'chemical'], cost: 100 },
  { id: 'logistics-3', tier: 7, prerequisites: ['production-science-pack'], sciencePacks: ['automation', 'logistic', 'chemical', 'production'], cost: 300 },
  { id: 'rocket-silo', tier: 7, prerequisites: ['processing-unit', 'robotics'], sciencePacks: ['automation', 'logistic', 'chemical'], cost: 1000 },
  { id: 'utility-science-pack', tier: 7, prerequisites: ['processing-unit', 'robotics'], sciencePacks: ['automation', 'logistic', 'chemical'], cost: 100 },
  { id: 'space-platform', tier: 8, prerequisites: ['rocket-silo'], sciencePacks: [], cost: 0 },
  { id: 'space-science-pack', tier: 9, prerequisites: ['space-platform'], sciencePacks: [], cost: 0 },
  { id: 'planet-discovery-vulcanus', tier: 10, prerequisites: ['space-science-pack'], sciencePacks: ['automation', 'logistic', 'chemical', 'space'], cost: 1000 },
  { id: 'planet-discovery-gleba', tier: 10, prerequisites: ['space-science-pack'], sciencePacks: ['automation', 'logistic', 'chemical', 'space'], cost: 1000 },
  { id: 'planet-discovery-fulgora', tier: 10, prerequisites: ['space-science-pack'], sciencePacks: ['automation', 'logistic', 'chemical', 'space'], cost: 1000 },
  { id: 'planet-discovery-aquilo', tier: 11, prerequisites: ['military-science-pack', 'production-science-pack', 'utility-science-pack', 'planet-discovery-vulcanus', 'planet-discovery-gleba', 'planet-discovery-fulgora'], sciencePacks: ['automation', 'logistic', 'chemical', 'production', 'utility', 'space', 'metallurgic', 'agricultural', 'electromagnetic'], cost: 3000 },
  { id: 'spidertron', tier: 11, prerequisites: ['military-science-pack', 'nuclear-power', 'production-science-pack', 'utility-science-pack', 'planet-discovery-gleba'], sciencePacks: ['automation', 'logistic', 'military', 'chemical', 'production', 'utility', 'space', 'agricultural'], cost: 2500 },
]

const TIER_COLORS = ['#8bc34a', '#8bc34a', '#4caf50', '#26a69a', '#00bcd4', '#2196f3', '#5c6bc0', '#9c27b0', '#ff9800', '#ff7043', '#f44336', '#e91e63']
const NODE_W = 116
const NODE_H = 30
const TIER_GAP = 146
const PAD_X = 12
const SVG_W = PAD_X * 2 + NODE_W + TIER_GAP * Math.max(...TECHS.map(tech => tech.tier))
const SVG_H = 330

function layoutTechs(techs: Technology[]) {
  const tiers = new Map<number, Technology[]>()
  for (const tech of techs) {
    if (!tiers.has(tech.tier)) tiers.set(tech.tier, [])
    tiers.get(tech.tier)!.push(tech)
  }

  const positions = new Map<string, { x: number; y: number }>()
  for (const [tier, list] of tiers) {
    const x = PAD_X + NODE_W / 2 + tier * TIER_GAP
    const startY = (SVG_H - list.length * (NODE_H + 26) + 26) / 2
    list.forEach((tech, i) => {
      positions.set(tech.id, { x, y: startY + i * (NODE_H + 26) })
    })
  }
  return positions
}

export default function TechTree() {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<string | null>(null)
  const [searchFilter, setSearchFilter] = useState('')

  const positions = useMemo(() => layoutTechs(TECHS), [])

  const getUpstream = useCallback((techId: string): Set<string> => {
    const set = new Set<string>()
    const queue = [techId]
    while (queue.length) {
      const cur = queue.pop()!
      const tech = TECHS.find(t => t.id === cur)
      if (!tech) continue
      for (const pre of tech.prerequisites) {
        if (!set.has(pre)) { set.add(pre); queue.push(pre) }
      }
    }
    return set
  }, [])

  const upstream = selected ? getUpstream(selected) : null
  const selectedTech = TECHS.find(t => t.id === selected)
  const lowerFilter = searchFilter.toLowerCase()

  return (
    <div>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('tech.search')}:</label>
          <input type="text" value={searchFilter} onChange={(e) => setSearchFilter(e.target.value)}
            placeholder={t('tech.filterPlaceholder')}
            style={{ background: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 4, padding: '4px 8px', fontSize: 13, width: 180 }} />
        </div>
        {selected && <button className="btn" onClick={() => setSelected(null)}>{t('recipe.clearHighlight')}</button>}
      </div>

      <div style={{ overflowX: 'auto', background: '#0d1117', borderRadius: 4, marginTop: 8 }}>
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} width={SVG_W} height={SVG_H} style={{ display: 'block' }}>
        <defs>
          <marker id="tech-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#ffffff40" />
          </marker>
        </defs>

        {/* Edges */}
        {TECHS.map(tech => tech.prerequisites.map(pre => {
          const from = positions.get(pre)
          const to = positions.get(tech.id)
          if (!from || !to) return null
          const isHL = upstream && (upstream.has(pre) || pre === selected) && (upstream.has(tech.id) || tech.id === selected)
          return (
            <line key={`${pre}-${tech.id}`}
              x1={from.x + NODE_W / 2 + 2} y1={from.y + NODE_H / 2}
              x2={to.x - NODE_W / 2 - 6} y2={to.y + NODE_H / 2}
              stroke={isHL ? '#e9a820' : '#ffffff20'} strokeWidth={isHL ? 2 : 1}
              markerEnd="url(#tech-arrow)" />
          )
        }))}

        {/* Nodes */}
        {TECHS.map(tech => {
          const pos = positions.get(tech.id)!
          const isHL = selected === tech.id
          const isUpstream = upstream && upstream.has(tech.id)
          const dim = upstream && !isUpstream && !isHL
          const matchesFilter = searchFilter === '' || t(`tech.${tech.id}`).toLowerCase().includes(lowerFilter) || tech.id.includes(lowerFilter)

          return (
            <g key={tech.id} onClick={() => setSelected(selected === tech.id ? null : tech.id)}
              style={{ cursor: 'pointer', opacity: dim ? 0.15 : matchesFilter ? 1 : 0.2 }}>
              <rect x={pos.x - NODE_W / 2} y={pos.y} width={NODE_W} height={NODE_H} rx={4} fill="#0d1117" />
              <rect x={pos.x - NODE_W / 2} y={pos.y} width={NODE_W} height={NODE_H} rx={4}
                fill={isHL ? TIER_COLORS[tech.tier] + '40' : TIER_COLORS[tech.tier] + '15'}
                stroke={isHL ? '#ffffff' : isUpstream ? '#e9a820' : TIER_COLORS[tech.tier]}
                strokeWidth={isHL ? 2 : 1} />
              <text x={pos.x} y={pos.y + NODE_H / 2 + 4} textAnchor="middle"
                fill={dim ? '#ffffff30' : '#ffffffcc'} fontSize={9} fontFamily="sans-serif">
                {t(`tech.${tech.id}`)}
              </text>
            </g>
          )
        })}
      </svg>
      </div>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{t('tech.note')}</p>

      {/* Info panel */}
      {selectedTech && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, padding: 14, marginTop: 10 }}>
          <strong style={{ color: 'var(--accent)' }}>{t(`tech.${selectedTech.id}`)}</strong>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 8 }}>{t('common.tier')} {selectedTech.tier}</span>
          <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
            {selectedTech.cost > 0
              ? <>{t('tech.cost')}: {selectedTech.cost.toLocaleString()} × ({selectedTech.sciencePacks.map(p => t(`tech.pack.${p}`)).join(', ')})</>
              : <>{t('tech.trigger')}: {t(`tech.trigger.${selectedTech.id}`)}</>}
          </div>
          {selectedTech.prerequisites.length > 0 && (
            <div style={{ marginTop: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              {t('tech.requires')}: {selectedTech.prerequisites.map(p => t(`tech.${p}`)).join(', ')}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
