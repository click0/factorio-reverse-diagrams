import { useState } from 'react'
import { useTranslation } from 'react-i18next'

// Factorio 2.1, normal quality. Source: wube/factorio-data 2.1.28
// (space_platform_acceleration_expression, thruster, space-connection prototypes)
const LOCATIONS = [
  { id: 'vulcanus', x: 90, y: 80, r: 18, color: '#ff5722' },
  { id: 'nauvis', x: 90, y: 230, r: 20, color: '#4caf50' },
  { id: 'gleba', x: 300, y: 80, r: 18, color: '#8bc34a' },
  { id: 'fulgora', x: 300, y: 230, r: 18, color: '#2196f3' },
  { id: 'aquilo', x: 480, y: 155, r: 18, color: '#00bcd4' },
  { id: 'edge', x: 630, y: 155, r: 10, color: '#9e9e9e' },
]

const ROUTES = [
  { from: 'nauvis', to: 'vulcanus', km: 15000 },
  { from: 'nauvis', to: 'gleba', km: 15000 },
  { from: 'nauvis', to: 'fulgora', km: 15000 },
  { from: 'vulcanus', to: 'gleba', km: 15000 },
  { from: 'gleba', to: 'fulgora', km: 15000 },
  { from: 'gleba', to: 'aquilo', km: 30000 },
  { from: 'fulgora', to: 'aquilo', km: 30000 },
  { from: 'aquilo', to: 'edge', km: 100000 },
]

const TILE_MASS = 200 // kg per foundation tile; buildings on it add nothing
const HUB_MASS = 40000
const GRAVITY_PULL = 10 // km/s towards the nearer location
const ENGINE_FORCE_PER_GN = 1e6 / 60 // GN -> force unit of the game's formula

/**
 * One thruster at a fill level between 0.1 and 0.8: fuel flow in units/s (oxidizer is the same)
 * and thrust in GN. A higher fill level burns 20 times more but only 51% as efficiently.
 */
function thruster(fill: number) {
  const f = (Math.min(0.8, Math.max(0.1, fill)) - 0.1) / 0.7
  const flow = 60 * (0.1 + 1.9 * f)
  const efficiency = 1 - 0.49 * f
  return { flow, thrust: flow * efficiency * 0.1 }
}

/**
 * Top speed in km/s, where thrust equals drag. Since 2.1 drag depends on the weight:
 * thrust / (1 + weight / 1e7) = 90 * v^2 * (weight / 200)^0.8 + 10000, v in tiles per tick
 */
function topSpeed(thrustGN: number, weight: number): number {
  const net = (thrustGN * ENGINE_FORCE_PER_GN) / (1 + weight / 1e7) - 10000
  if (net <= 0) return 0
  return 60 * Math.sqrt(net / (90 * Math.pow(weight / 200, 0.8)))
}

const SVG_W = 700
const SVG_H = 300

export default function SpacePlatform() {
  const { t } = useTranslation()
  const [thrusters, setThrusters] = useState(4)
  const [tiles, setTiles] = useState(1000)
  const [fill, setFill] = useState(80)
  const [selectedRoute, setSelectedRoute] = useState(0)

  const route = ROUTES[selectedRoute]
  const engine = thruster(fill / 100)
  const thrust = thrusters * engine.thrust
  const weight = HUB_MASS + tiles * TILE_MASS
  const speed = topSpeed(thrust, weight)
  // Gravity slows the first half of the trip and speeds up the second one
  const moves = speed > GRAVITY_PULL
  const seconds = moves ? route.km / 2 / (speed - GRAVITY_PULL) + route.km / 2 / (speed + GRAVITY_PULL) : Infinity
  const fuel = seconds * thrusters * engine.flow

  const at = (id: string) => LOCATIONS.find(l => l.id === id)!
  const from = at(route.from)
  const to = at(route.to)
  const time = moves ? `${(seconds / 60).toFixed(1)} ${t('space.minutes')}` : '∞'
  const routeName = (r: typeof route) => `${t(`space.planet.${r.from}`)} → ${t(`space.planet.${r.to}`)}`

  return (
    <div>
      <div className="controls-row">
        <Slider label={t('space.thrusters')} value={thrusters} min={1} max={40} step={1} onChange={setThrusters} />
        <Slider label={t('space.tiles')} value={tiles} min={100} max={5000} step={50} onChange={setTiles} />
        <Slider label={t('space.fill')} value={fill} min={10} max={80} step={5} unit="%" onChange={setFill} />
      </div>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('space.route')}:</label>
          <select value={selectedRoute} onChange={(e) => setSelectedRoute(Number(e.target.value))}
            style={{ background: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 4, padding: '4px 8px', fontSize: 13 }}>
            {ROUTES.map((r, i) => (
              <option key={i} value={i}>{routeName(r)} ({r.km.toLocaleString()} {t('space.km')})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Map of connections; click a route to select it */}
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ width: '100%', maxWidth: SVG_W, background: '#0d1117', borderRadius: 4, marginTop: 8 }}>
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={(i * 97 + 13) % SVG_W} cy={(i * 71 + 29) % SVG_H} r={0.8}
            fill="#ffffff" opacity={0.1 + (i % 3) * 0.1} />
        ))}

        {ROUTES.map((r, i) => {
          const a = at(r.from)
          const b = at(r.to)
          const active = i === selectedRoute
          return (
            <g key={i} onClick={() => setSelectedRoute(i)} style={{ cursor: 'pointer' }}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={16} />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                stroke={active ? '#e9a820' : '#ffffff25'} strokeWidth={active ? 2.5 : 1.2}
                strokeDasharray={active ? '8,4' : undefined} />
            </g>
          )
        })}

        {/* Platform on the selected route */}
        <rect x={(from.x + to.x) / 2 - 9} y={(from.y + to.y) / 2 - 6} width={18} height={12} rx={2}
          fill="#0d1117" stroke="#e9a820" strokeWidth={1.5} />
        <text x={(from.x + to.x) / 2 + (from.x === to.x ? 16 : 0)} y={(from.y + to.y) / 2 + (from.x === to.x ? 4 : -12)}
          textAnchor={from.x === to.x ? 'start' : 'middle'} fill="#e9a820" fontSize={12} fontWeight={700}
          stroke="#0d1117" strokeWidth={4} paintOrder="stroke">
          {time}
        </text>

        {LOCATIONS.map(l => (
          <g key={l.id}>
            <circle cx={l.x} cy={l.y} r={l.r} fill="#0d1117" />
            <circle cx={l.x} cy={l.y} r={l.r} fill={l.color + '30'} stroke={l.color} strokeWidth={1.5} />
            <text x={l.x} y={l.y + l.r + 15} textAnchor="middle" fill={l.color} fontSize={11} fontWeight="bold"
              stroke="#0d1117" strokeWidth={3} paintOrder="stroke">
              {t(`space.planet.${l.id}`)}
            </text>
          </g>
        ))}
      </svg>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginTop: 12 }}>
        <Stat label={t('space.speed')} value={`${speed.toFixed(0)} ${t('space.kms')}`} />
        <Stat label={t('space.travelTime')} value={time} />
        <Stat label={t('space.weight')} value={`${(weight / 1000).toLocaleString()} ${t('space.tons')}`} color="#9e9e9e" />
        <Stat label={t('space.force')} value={`${thrust.toFixed(1)} GN`} color="#4caf50" />
        <Stat label={t('space.fuel')} value={moves ? Math.round(fuel).toLocaleString() : '∞'} color="#ff9800" />
        <Stat label={t('space.fuelRate')} value={`${(thrusters * engine.flow).toFixed(0)}/s`} color="#ff9800" />
      </div>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{t('space.note')}</p>
    </div>
  )
}

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  onChange: (v: number) => void
}

function Slider({ label, value, min, max, step, unit = '', onChange }: SliderProps) {
  return (
    <div className="control-group">
      <label>{label}:</label>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span style={{ fontSize: 13, color: 'var(--text-secondary)', minWidth: 40 }}>{value.toLocaleString()}{unit}</span>
    </div>
  )
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '10px 14px' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ fontSize: 18, color: color || 'var(--accent)', fontWeight: 700, fontFamily: 'monospace' }}>{value}</div>
    </div>
  )
}
