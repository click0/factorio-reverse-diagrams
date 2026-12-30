import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

// Factorio 2.1 default map settings. Source: wube/factorio-data 2.1.28 (map-settings, unit-spawner)
// Every contribution is multiplied by (1 - evolution)^2. That makes u = evolution / (1 - evolution)
// grow linearly, so the curve has a closed form: evolution = u / (1 + u).
const TIME_FACTOR = 0.000004 // per second
const POLLUTION_FACTOR = 0.0000009 // per unit of pollution produced
const DESTROY_FACTOR = 0.002 // per spawner destroyed

/** [evolution, weight] points, linear in between, flat outside */
type SpawnCurve = [number, number][]

const BITER_SPAWNER: { id: string; color: string; curve: SpawnCurve }[] = [
  { id: 'small-biter', color: '#8a6a3a', curve: [[0, 0.3], [0.6, 0]] },
  { id: 'medium-biter', color: '#c09030', curve: [[0.2, 0], [0.6, 0.3], [0.7, 0.1]] },
  { id: 'big-biter', color: '#e04040', curve: [[0.5, 0], [1, 0.4]] },
  { id: 'behemoth-biter', color: '#9c27b0', curve: [[0.9, 0], [1, 0.3]] },
]

const SPITTER_SPAWNER: typeof BITER_SPAWNER = [
  { id: 'small-biter', color: '#8a6a3a', curve: [[0, 0.3], [0.35, 0]] },
  { id: 'small-spitter', color: '#4a8a4a', curve: [[0.25, 0], [0.5, 0.3], [0.7, 0]] },
  { id: 'medium-spitter', color: '#6ab06a', curve: [[0.4, 0], [0.7, 0.3], [0.9, 0.1]] },
  { id: 'big-spitter', color: '#40c040', curve: [[0.5, 0], [1, 0.4]] },
  { id: 'behemoth-spitter', color: '#20e0a0', curve: [[0.9, 0], [1, 0.3]] },
]

// Evolution at which medium biters, big biters and behemoths start to appear
const THRESHOLDS = [0.2, 0.5, 0.9]

function simulateEvolution(hours: number, pollutionRate: number, spawnersDestroyed: number) {
  const steps = 200
  // Nests are assumed to be destroyed evenly over the whole time
  const perHour = TIME_FACTOR * 3600
    + POLLUTION_FACTOR * pollutionRate * 60
    + (DESTROY_FACTOR * spawnersDestroyed) / hours
  return Array.from({ length: steps + 1 }, (_, i) => {
    const hour = (i / steps) * hours
    const u = perHour * hour
    return { hour, evo: u / (1 + u) }
  })
}

function weightAt(curve: SpawnCurve, evo: number): number {
  if (evo <= curve[0][0]) return curve[0][1]
  for (let i = 1; i < curve.length; i++) {
    const [x0, y0] = curve[i - 1]
    const [x1, y1] = curve[i]
    if (evo <= x1) return y0 + ((y1 - y0) * (evo - x0)) / (x1 - x0)
  }
  return curve[curve.length - 1][1]
}

function getUnitComposition(spawner: typeof BITER_SPAWNER, evo: number) {
  const weights = spawner.map(u => ({ ...u, weight: weightAt(u.curve, evo) }))
  const total = weights.reduce((sum, u) => sum + u.weight, 0)
  return weights.filter(u => u.weight > 0).map(u => ({ ...u, weight: u.weight / total }))
}

const CHART_W = 680
const CHART_H = 200
const CHART_PAD = 40

export default function EvolutionCurve() {
  const { t } = useTranslation()
  const [hours, setHours] = useState(10)
  const [pollutionRate, setPollutionRate] = useState(500)
  const [spawnersDestroyed, setSpawnersDestroyed] = useState(20)

  const data = useMemo(() => simulateEvolution(hours, pollutionRate, spawnersDestroyed), [hours, pollutionRate, spawnersDestroyed])
  const finalEvo = data.length > 0 ? data[data.length - 1].evo : 0
  const spawners = [
    { id: 'biterSpawner', units: getUnitComposition(BITER_SPAWNER, finalEvo) },
    { id: 'spitterSpawner', units: getUnitComposition(SPITTER_SPAWNER, finalEvo) },
  ]

  const xScale = (h: number) => CHART_PAD + (h / hours) * (CHART_W - CHART_PAD * 2)
  const yScale = (e: number) => CHART_H - CHART_PAD - e * (CHART_H - CHART_PAD * 2)

  return (
    <div>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('evolution.hours')}:</label>
          <input type="range" min={1} max={50} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', minWidth: 30 }}>{hours}h</span>
        </div>
        <div className="control-group">
          <label>{t('evolution.pollution')}:</label>
          <input type="range" min={0} max={5000} step={50} value={pollutionRate}
            onChange={(e) => setPollutionRate(Number(e.target.value))} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', minWidth: 50 }}>{pollutionRate}/m</span>
        </div>
        <div className="control-group">
          <label>{t('evolution.spawners')}:</label>
          <input type="range" min={0} max={200} step={5} value={spawnersDestroyed}
            onChange={(e) => setSpawnersDestroyed(Number(e.target.value))} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', minWidth: 30 }}>{spawnersDestroyed}</span>
        </div>
      </div>

      {/* Evolution curve */}
      <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} style={{ width: '100%', maxWidth: CHART_W, background: '#0d1117', borderRadius: 4, marginTop: 8 }}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map(e => (
          <g key={e}>
            <line x1={CHART_PAD} y1={yScale(e)} x2={CHART_W - CHART_PAD} y2={yScale(e)} stroke="#ffffff10" />
            <text x={CHART_PAD - 4} y={yScale(e) + 3} textAnchor="end" fill="#ffffff40" fontSize={9}>{(e * 100).toFixed(0)}%</text>
          </g>
        ))}

        {/* Evolution curve */}
        <polyline
          points={data.map(d => `${xScale(d.hour)},${yScale(d.evo)}`).join(' ')}
          fill="none" stroke="#f44336" strokeWidth={2} />

        {/* Threshold lines for unit tiers */}
        {THRESHOLDS.map(e => (
          <line key={e} x1={CHART_PAD} y1={yScale(e)} x2={CHART_W - CHART_PAD} y2={yScale(e)}
            stroke="#ffffff15" strokeDasharray="3,3" />
        ))}

        {/* X axis labels */}
        {Array.from({ length: Math.min(hours, 10) + 1 }, (_, i) => Math.round(i * hours / Math.min(hours, 10))).map(h => (
          <text key={h} x={xScale(h)} y={CHART_H - 8} textAnchor="middle" fill="#ffffff40" fontSize={9}>{h}h</text>
        ))}
      </svg>

      {/* Results */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginTop: 12 }}>
        <ResultCard label={t('evolution.finalEvo')} value={`${(finalEvo * 100).toFixed(1)}%`} color="#f44336" />
        <ResultCard label={t('evolution.timeFactor')} value={`${(TIME_FACTOR * 100000).toFixed(1)}`} color="#ffffff80" />
        <ResultCard label={t('evolution.pollFactor')} value={`${(POLLUTION_FACTOR * 1000000).toFixed(1)}`} color="#4caf50" />
      </div>

      {/* Unit composition bar */}
      <h4 style={{ color: '#f44336', marginTop: 16, fontSize: 14 }}>{t('evolution.unitComposition')} ({(finalEvo * 100).toFixed(0)}%)</h4>
      {spawners.map(sp => (
        <div key={sp.id} style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t(`evolution.${sp.id}`)}</div>
          <div style={{ display: 'flex', height: 28, borderRadius: 4, overflow: 'hidden', marginTop: 4 }}>
            {sp.units.map(u => (
              <div key={u.id} title={`${t(`evolution.unit.${u.id}`)}: ${(u.weight * 100).toFixed(0)}%`}
                style={{ flex: `${u.weight} 1 0`, minWidth: 0, overflow: 'hidden', background: u.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 9, color: '#0d1117', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {t(`evolution.unit.${u.id}`)} {(u.weight * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{t('evolution.note')}</p>
    </div>
  )
}

function ResultCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '10px 14px' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ fontSize: 18, color, fontWeight: 700, fontFamily: 'monospace' }}>{value}</div>
    </div>
  )
}
