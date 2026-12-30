import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { QUALITIES, qualityBonus } from '../../data/quality'
import QualityButtons from '../../components/QualityButtons'

// Factorio 2.1, normal quality. Source: wiki.factorio.com (Fluid wagon, Pump, Fluid system)
const BASE_CAPACITY = 50000 // units per fluid wagon, grows with quality since 2.1
const PUMP_THROUGHPUT = 1200 // units/s per pump
const MAX_PUMPS = 3 // connections per wagon

// A pipeline up to 320 tiles long has no flow loss; only its end connections limit it.
// Longer lines must be split by pumps, so one pump's rate becomes the limit.
const PIPELINE_EXTENT = 320
const PIPE_CONNECTION_LIMIT = 4200 // practical units/s per connection

const TRAIN_SPEED = 30 // tiles/s, assumed average including acceleration

function getPipeThroughput(distance: number): number {
  return distance <= PIPELINE_EXTENT ? PIPE_CONNECTION_LIMIT : PUMP_THROUGHPUT
}

function getFillTime(pumps: number, capacity: number): number {
  return capacity / (pumps * PUMP_THROUGHPUT)
}

/** One train: fill, travel, unload, return */
function getWagonThroughput(pumps: number, wagons: number, distance: number, capacity: number): number {
  const cycle = 2 * getFillTime(pumps, capacity) + (2 * distance) / TRAIN_SPEED
  return (wagons * capacity) / cycle
}

// Since 2.0 every fluid flows at the same rate, so the choice only changes the picture
const FLUIDS = [
  { id: 'crudeOil', color: '#4a4a52' },
  { id: 'water', color: '#1f6fc4' },
  { id: 'sulfuricAcid', color: '#a89a10' },
]

const SVG_W = 520
const SVG_H = 120
const BAR_W = 520
const BAR_H = 100

export default function FluidWagon() {
  const { t } = useTranslation()
  const [fluidIdx, setFluidIdx] = useState(0)
  const [pumps, setPumps] = useState(2)
  const [wagons, setWagons] = useState(2)
  const [pipeDistance, setPipeDistance] = useState(500)
  const [qualityIdx, setQualityIdx] = useState(0)

  const capacity = Math.round(BASE_CAPACITY * qualityBonus(QUALITIES[qualityIdx]))

  const fillTime = useMemo(() => getFillTime(pumps, capacity), [pumps, capacity])
  const throughputPerWagon = useMemo(() => pumps * PUMP_THROUGHPUT, [pumps])
  const totalCapacity = useMemo(() => wagons * capacity, [wagons, capacity])

  const wagonThroughput = useMemo(
    () => getWagonThroughput(pumps, wagons, pipeDistance, capacity),
    [pumps, wagons, pipeDistance, capacity]
  )
  const pipeThroughput = useMemo(() => getPipeThroughput(pipeDistance), [pipeDistance])

  const wagonWins = wagonThroughput > pipeThroughput
  const maxThroughput = Math.max(wagonThroughput, pipeThroughput, 1)

  // SVG wagon drawing helpers
  const wagonX = 160
  const wagonY = 30
  const wagonW = 200
  const wagonH = 60

  return (
    <div>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('fluidWagon.fluid')}:</label>
          {FLUIDS.map((f, i) => (
            <button key={f.id} className={`btn ${fluidIdx === i ? 'active' : ''}`} onClick={() => setFluidIdx(i)}>
              {t(`fluidWagon.${f.id}`)}
            </button>
          ))}
        </div>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('fluidWagon.fluidNote')}</span>
      </div>

      {/* Pump count selector */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('fluidWagon.pumps')}:</label>
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              className={`btn ${pumps === n ? 'active' : ''}`}
              onClick={() => setPumps(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Wagons slider */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('fluidWagon.wagons')}:</label>
          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={wagons}
            onChange={(e) => setWagons(Number(e.target.value))}
          />
          <span style={{ fontSize: 13, color: 'var(--accent)', minWidth: 30, fontWeight: 700 }}>
            {wagons}
          </span>
        </div>
        <div className="control-group">
          <label>{t('fluidWagon.pipeDistance')}:</label>
          <input
            type="range"
            min={1}
            max={3000}
            step={1}
            value={pipeDistance}
            onChange={(e) => setPipeDistance(Number(e.target.value))}
          />
          <span style={{ fontSize: 13, color: 'var(--text-muted)', minWidth: 60 }}>
            {pipeDistance} {t('fluidWagon.tiles')}
          </span>
        </div>
      </div>

      <div className="controls-row">
        <QualityButtons label={t('fluidWagon.quality')} value={qualityIdx} onChange={setQualityIdx} />
      </div>

      {/* SVG wagon diagram */}
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        style={{ width: '100%', maxWidth: SVG_W, background: '#0d1117', borderRadius: 4, marginTop: 8 }}
      >
        {/* Wagon body */}
        <rect
          x={wagonX}
          y={wagonY}
          width={wagonW}
          height={wagonH}
          rx={6}
          fill={FLUIDS[fluidIdx].color}
          stroke="#4080e0"
          strokeWidth={2}
        />
        {/* Wagon label */}
        <text
          x={wagonX + wagonW / 2}
          y={wagonY + wagonH / 2 + 14}
          textAnchor="middle"
          fill="#ffffffcc"
          fontSize={12}
          fontFamily="monospace"
        >
          {capacity.toLocaleString()} u
        </text>
        <text x={wagonX + wagonW / 2} y={wagonY + wagonH / 2 - 4} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={700}>
          {t(`fluidWagon.${FLUIDS[fluidIdx].id}`)}
        </text>
        {/* Wheels */}
        <circle cx={wagonX + 30} cy={wagonY + wagonH + 6} r={6} fill="#333" stroke="#555" strokeWidth={1.5} />
        <circle cx={wagonX + wagonW - 30} cy={wagonY + wagonH + 6} r={6} fill="#333" stroke="#555" strokeWidth={1.5} />
        {/* Couplers */}
        <rect x={wagonX - 14} y={wagonY + wagonH / 2 - 4} width={14} height={8} rx={2} fill="#555" />
        <rect x={wagonX + wagonW} y={wagonY + wagonH / 2 - 4} width={14} height={8} rx={2} fill="#555" />

        {/* Pump connections */}
        {Array.from({ length: MAX_PUMPS }).map((_, i) => {
          const active = i < pumps
          const pumpX = wagonX + 40 + i * 65
          const pumpY = wagonY - 24
          return (
            <g key={i}>
              {/* Pump box */}
              <rect
                x={pumpX}
                y={pumpY}
                width={40}
                height={18}
                rx={3}
                fill={active ? '#1a3320' : '#1a1a1a'}
                stroke={active ? '#4caf50' : '#444'}
                strokeWidth={active ? 2 : 1}
              />
              <text
                x={pumpX + 20}
                y={pumpY + 13}
                textAnchor="middle"
                fill={active ? '#4caf50' : '#555'}
                fontSize={9}
                fontFamily="monospace"
              >
                PUMP
              </text>
              {/* Arrow from pump to wagon */}
              <line
                x1={pumpX + 20}
                y1={pumpY + 18}
                x2={pumpX + 20}
                y2={wagonY}
                stroke={active ? '#4caf50' : '#333'}
                strokeWidth={active ? 2 : 1}
              />
            </g>
          )
        })}
      </svg>

      {/* Comparison bar chart */}
      <div style={{ marginTop: 16 }}>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
          {t('fluidWagon.comparison')}
        </div>
        <svg
          viewBox={`0 0 ${BAR_W} ${BAR_H}`}
          style={{ width: '100%', maxWidth: BAR_W, background: '#0d1117', borderRadius: 4 }}
        >
          {/* Wagon throughput bar */}
          <text x={10} y={24} fill="#ffffffcc" fontSize={11} fontFamily="monospace">
            {t('fluidWagon.wagonThroughput')}
          </text>
          <rect
            x={10}
            y={30}
            width={Math.max(2, (wagonThroughput / maxThroughput) * (BAR_W - 120))}
            height={20}
            rx={3}
            fill={wagonWins ? '#4caf50' : '#4080e0'}
          />
          <text
            x={Math.max(2, (wagonThroughput / maxThroughput) * (BAR_W - 120)) + 16}
            y={44}
            fill="#ffffffcc"
            fontSize={11}
            fontFamily="monospace"
          >
            {wagonThroughput.toFixed(0)} {t('fluidWagon.unitsPerSec')}
          </text>

          {/* Pipe throughput bar */}
          <text x={10} y={68} fill="#ffffffcc" fontSize={11} fontFamily="monospace">
            {t('fluidWagon.pipeThroughput')}
          </text>
          <rect
            x={10}
            y={74}
            width={Math.max(2, (pipeThroughput / maxThroughput) * (BAR_W - 120))}
            height={20}
            rx={3}
            fill={!wagonWins ? '#4caf50' : '#e9a820'}
          />
          <text
            x={Math.max(2, (pipeThroughput / maxThroughput) * (BAR_W - 120)) + 16}
            y={88}
            fill="#ffffffcc"
            fontSize={11}
            fontFamily="monospace"
          >
            {pipeThroughput.toFixed(0)} {t('fluidWagon.unitsPerSec')}
          </text>
        </svg>

        {/* Winner label */}
        <div
          style={{
            marginTop: 8,
            padding: '6px 12px',
            borderRadius: 6,
            background: wagonWins ? '#1a3320' : '#33291a',
            border: `1px solid ${wagonWins ? '#4caf50' : '#e9a820'}`,
            color: wagonWins ? '#4caf50' : '#e9a820',
            fontSize: 13,
            fontWeight: 700,
            fontFamily: 'monospace',
            width: 'fit-content',
          }}
        >
          {wagonWins ? t('fluidWagon.wagonWins') : t('fluidWagon.pipeWins')}
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{t('fluidWagon.note')} {t('fluidWagon.pumpNote')}</p>
      </div>

      {/* Stats grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: 10,
          marginTop: 14,
        }}
      >
        <Stat label={t('fluidWagon.fillTime')} value={`${fillTime.toFixed(1)}s`} />
        <Stat label={t('fluidWagon.throughput')} value={`${throughputPerWagon.toLocaleString()} ${t('fluidWagon.unitsPerSec')}`} />
        <Stat label={t('fluidWagon.totalCapacity')} value={`${totalCapacity.toLocaleString()} u`} />
        <Stat
          label={t('fluidWagon.pipeThroughput')}
          value={`${pipeThroughput.toFixed(0)} ${t('fluidWagon.unitsPerSec')}`}
          color="#e9a820"
        />
      </div>
    </div>
  )
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 6,
        padding: '10px 14px',
      }}
    >
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
      <div
        style={{
          fontSize: 16,
          color: color || 'var(--accent)',
          fontWeight: 700,
          fontFamily: 'monospace',
        }}
      >
        {value}
      </div>
    </div>
  )
}
