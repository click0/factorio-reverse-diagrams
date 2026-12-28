import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { calculate, type Mode } from './oilEngine'

const MODES: Mode[] = ['basic', 'advanced', 'coalLiquefaction']

const COLORS = {
  crude: '#a1887f',
  heavy: '#ff8f00',
  light: '#ffd54f',
  petroleum: '#66bb6a',
  water: '#42a5f5',
  steam: '#cfd8dc',
  coal: '#9e9e9e',
}

const SVG_W = 920
const SVG_H = 490

// Same port arrangement as the in-game refinery: 2 fluid inputs on one side,
// 3 outputs on the other in the order heavy, light, petroleum.
// Keeping that order means no two flows ever cross.
const REFINERY = { x: 210, y: 100, w: 160, h: 320 }
const IN_Y = { first: 200, second: 320 }
const OUT_Y = { heavy: 140, light: 260, petroleum: 380 }
const PIPE = 12

const PLANT = { x: 530, w: 150, h: 70 }
const OUTPUT = { x: 780, y: 220, w: 120, h: 200 }

const REF_LEFT = REFINERY.x - PIPE
const REF_RIGHT = REFINERY.x + REFINERY.w + PIPE
const PLANT_CX = PLANT.x + PLANT.w / 2
const REF_CX = REFINERY.x + REFINERY.w / 2

type Point = [number, number]

export default function OilRefining() {
  const { t } = useTranslation()
  const [mode, setMode] = useState<Mode>('advanced')
  const [target, setTarget] = useState(100)

  const r = useMemo(() => calculate(mode, target), [mode, target])

  const isBasic = mode === 'basic'
  const isCoal = mode === 'coalLiquefaction'

  // Line thickness is proportional to throughput, relative to the largest flow shown
  const maxFlow = Math.max(
    r.crudeIn, r.waterIn, r.steamIn, r.coalIn, r.heavyOut, r.lightOut, r.lightFromHeavy,
    r.petroleumOut, r.petroleumFromLight, r.waterHeavyCracking, r.waterLightCracking,
  )
  const width = (v: number) => Math.max(2, (v / maxFlow) * 14)
  const flow = (id: 'crude' | 'heavy' | 'light' | 'petroleum' | 'water' | 'steam' | 'coal', value: number) => ({
    color: COLORS[id],
    width: width(value),
    label: `${t(`oil.${id}`)} ${value.toFixed(1)}`,
  })

  const balance = isBasic ? [] : [
    { id: 'heavy', color: COLORS.heavy, produced: r.heavyOut, consumed: r.heavyRecycled + r.heavyCracked },
    { id: 'light', color: COLORS.light, produced: r.lightOut + r.lightFromHeavy, consumed: r.lightCracked },
  ]
  balance.push({ id: 'petroleum', color: COLORS.petroleum, produced: r.petroleumTotal, consumed: target })

  const formatBalance = (v: number) => (Math.abs(v) < 0.05 ? t('oil.balanced') : `+${v.toFixed(1)}`)

  return (
    <div>
      <div className="controls-row">
        <div className="control-group">
          {MODES.map(m => (
            <button key={m} className={`btn ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>
              {t(`oil.${m}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="controls-row">
        <div className="control-group">
          <label>{t('oil.targetPetroleum')}:</label>
          <input type="range" min={10} max={1000} step={10} value={target}
            onChange={(e) => setTarget(Number(e.target.value))} />
          <span style={{ fontSize: 13, color: 'var(--accent)', minWidth: 80, fontWeight: 700 }}>
            {target} {t('oil.unitsPerSec')}
          </span>
        </div>
      </div>

      <div style={{ overflowX: 'auto', marginTop: 8 }}>
        <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          style={{ width: '100%', minWidth: 640, maxWidth: SVG_W, display: 'block', background: '#0d1117', borderRadius: 6 }}>

          {/* Refinery inputs */}
          {!isCoal && (
            <Flow {...flow('crude', r.crudeIn)} points={[[40, IN_Y.first], [REF_LEFT, IN_Y.first]]} labelAt={[108, IN_Y.first]} />
          )}
          {mode === 'advanced' && (
            <Flow {...flow('water', r.waterIn)} points={[[40, IN_Y.second], [REF_LEFT, IN_Y.second]]} labelAt={[108, IN_Y.second]} />
          )}
          {isCoal && (
            <>
              <Flow {...flow('steam', r.steamIn)} points={[[40, IN_Y.second], [REF_LEFT, IN_Y.second]]} labelAt={[108, IN_Y.second]} />
              {/* Coal is a solid item: delivered by inserter, not through a fluid port */}
              <Flow {...flow('coal', r.coalIn)} dashed
                points={[[REF_CX, SVG_H - 8], [REF_CX, REFINERY.y + REFINERY.h]]}
                labelAt={[REF_CX, SVG_H - 28]} labelSide="right" />
              {/* Part of the heavy output is piped back into the refinery */}
              <Flow {...flow('heavy', r.heavyRecycled)}
                label={`${t('oil.recycled')} ${r.heavyRecycled.toFixed(1)}`}
                points={[[394, OUT_Y.heavy], [394, 50], [160, 50], [160, IN_Y.first], [REF_LEFT, IN_Y.first]]}
                labelAt={[REF_CX, 50]} />
            </>
          )}

          {/* Refinery outputs */}
          {!isBasic && (
            <>
              <Flow {...flow('heavy', r.heavyCracked)} points={[[REF_RIGHT, OUT_Y.heavy], [PLANT.x, OUT_Y.heavy]]}
                labelAt={[466, OUT_Y.heavy]} />
              <Flow {...flow('light', r.lightOut)} points={[[REF_RIGHT, OUT_Y.light], [PLANT.x, OUT_Y.light]]}
                labelAt={[450, OUT_Y.light]} />
              <Flow {...flow('light', r.lightFromHeavy)}
                points={[[PLANT_CX, OUT_Y.heavy + PLANT.h / 2], [PLANT_CX, OUT_Y.light - PLANT.h / 2]]}
                labelAt={[PLANT_CX, (OUT_Y.heavy + OUT_Y.light) / 2]} labelSide="right" />
              <Flow {...flow('petroleum', r.petroleumFromLight)} label={r.petroleumFromLight.toFixed(1)}
                points={[[PLANT.x + PLANT.w, OUT_Y.light], [OUTPUT.x, OUT_Y.light]]} labelAt={[728, OUT_Y.light]} />
              <Flow {...flow('water', r.waterHeavyCracking)}
                points={[[PLANT_CX, 58], [PLANT_CX, OUT_Y.heavy - PLANT.h / 2]]} labelAt={[PLANT_CX, 74]} labelSide="right" />
              <Flow {...flow('water', r.waterLightCracking)}
                points={[[PLANT_CX, 344], [PLANT_CX, OUT_Y.light + PLANT.h / 2]]} labelAt={[PLANT_CX, 332]} labelSide="right" />
              <Plant y={OUT_Y.heavy} label={t('oil.heavyCracking')} count={r.heavyCrackers} />
              <Plant y={OUT_Y.light} label={t('oil.lightCracking')} count={r.lightCrackers} />
            </>
          )}
          <Flow {...flow('petroleum', r.petroleumOut)} points={[[REF_RIGHT, OUT_Y.petroleum], [OUTPUT.x, OUT_Y.petroleum]]}
            labelAt={[450, OUT_Y.petroleum]} />

          {/* Refinery: all five ports are always there, unused ones stay grey */}
          <Port x={REF_LEFT} y={IN_Y.first} color={isCoal ? COLORS.heavy : COLORS.crude} />
          <Port x={REF_LEFT} y={IN_Y.second} color={isBasic ? undefined : isCoal ? COLORS.steam : COLORS.water} />
          <Port x={REF_RIGHT - PIPE} y={OUT_Y.heavy} color={isBasic ? undefined : COLORS.heavy} />
          <Port x={REF_RIGHT - PIPE} y={OUT_Y.light} color={isBasic ? undefined : COLORS.light} />
          <Port x={REF_RIGHT - PIPE} y={OUT_Y.petroleum} color={COLORS.petroleum} />
          <rect x={REFINERY.x} y={REFINERY.y} width={REFINERY.w} height={REFINERY.h} rx={8}
            fill="#2a2a3e" stroke="var(--accent)" strokeWidth={2} />
          <text x={REF_CX} y={REFINERY.y + 145} textAnchor="middle" fill="#ffffffcc" fontSize={14} fontWeight={700}>
            {t('oil.refineries')}
          </text>
          <text x={REF_CX} y={REFINERY.y + 185} textAnchor="middle" fill="var(--accent)" fontSize={32}
            fontWeight={700} fontFamily="monospace">
            ×{r.refineries}
          </text>

          {/* Petroleum total */}
          <rect x={OUTPUT.x} y={OUTPUT.y} width={OUTPUT.w} height={OUTPUT.h} rx={6}
            fill="#1a2a1a" stroke={COLORS.petroleum} strokeWidth={2} />
          <text x={OUTPUT.x + OUTPUT.w / 2} y={OUTPUT.y + 76} textAnchor="middle" fill="#ffffffcc" fontSize={12} fontWeight={700}>
            {t('oil.petroleum')}
          </text>
          <text x={OUTPUT.x + OUTPUT.w / 2} y={OUTPUT.y + 108} textAnchor="middle" fill={COLORS.petroleum}
            fontSize={24} fontWeight={700} fontFamily="monospace">
            {r.petroleumTotal.toFixed(1)}
          </text>
          <text x={OUTPUT.x + OUTPUT.w / 2} y={OUTPUT.y + 128} textAnchor="middle" fill="#ffffff80" fontSize={11}>
            {t('oil.unitsPerSec')}
          </text>
        </svg>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, marginTop: 12 }}>
        <Stat label={t('oil.refineries')} value={`${r.refineries}`} />
        {!isBasic && (
          <>
            <Stat label={t('oil.heavyCracking')} value={`${r.heavyCrackers}`}
              sub={`${t('oil.load')} ${(r.heavyCrackerLoad * 100).toFixed(0)}%`} />
            <Stat label={t('oil.lightCracking')} value={`${r.lightCrackers}`}
              sub={`${t('oil.load')} ${(r.lightCrackerLoad * 100).toFixed(0)}%`} />
            <Stat label={t('oil.waterConsumption')} value={`${r.waterTotal.toFixed(1)} ${t('oil.unitsPerSec')}`} />
          </>
        )}
      </div>

      <div style={{ overflowX: 'auto', marginTop: 12 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              <th style={thStyle}>{t('oil.balance')}, {t('oil.unitsPerSec')}</th>
              <th style={thStyle}>{t('oil.produced')}</th>
              <th style={thStyle}>{t('oil.consumed')}</th>
              <th style={thStyle}>{t('oil.surplus')}</th>
            </tr>
          </thead>
          <tbody>
            {balance.map(b => (
              <tr key={b.id} style={{ borderTop: '1px solid var(--border)' }}>
                <td style={{ ...tdStyle, color: b.color, fontWeight: 600 }}>{t(`oil.${b.id}`)}</td>
                <td style={tdStyle}>{b.produced.toFixed(1)}</td>
                <td style={tdStyle}>
                  {b.consumed.toFixed(1)}{b.id === 'petroleum' ? ` (${t('oil.target')})` : ''}
                </td>
                <td style={tdStyle}>{formatBalance(b.produced - b.consumed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Polyline with an arrowhead sized from the line itself, so thick flows keep sane heads. */
function Flow({ points, color, width, label, labelAt, labelSide = 'above', dashed = false }: {
  points: Point[]
  color: string
  width: number
  label: string
  labelAt: Point
  labelSide?: 'above' | 'right'
  dashed?: boolean
}) {
  const [px, py] = points[points.length - 2]
  const [tx, ty] = points[points.length - 1]
  const len = Math.hypot(tx - px, ty - py)
  const ux = (tx - px) / len
  const uy = (ty - py) / len
  const headLen = 9 + width * 0.4
  const headHalf = 4 + width * 0.6
  const bx = tx - ux * headLen
  const by = ty - uy * headLen
  const path = [...points.slice(0, -1), [bx, by] as Point]

  return (
    <g>
      <polyline points={path.map(p => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={width}
        strokeLinejoin="round" strokeDasharray={dashed ? '6 4' : undefined} />
      <polygon fill={color}
        points={`${tx},${ty} ${bx - uy * headHalf},${by + ux * headHalf} ${bx + uy * headHalf},${by - ux * headHalf}`} />
      <text
        x={labelSide === 'right' ? labelAt[0] + headHalf + 6 : labelAt[0]}
        y={labelSide === 'right' ? labelAt[1] + 4 : labelAt[1] - width / 2 - 6}
        textAnchor={labelSide === 'right' ? 'start' : 'middle'}
        fill="#ffffffdd" fontSize={12} fontWeight={600}>
        {label}
      </text>
    </g>
  )
}

function Port({ x, y, color = '#4a4a5e' }: { x: number; y: number; color?: string }) {
  return <rect x={x} y={y - 10} width={PIPE} height={20} fill={color} stroke="#0d1117" strokeWidth={1} />
}

function Plant({ y, label, count }: { y: number; label: string; count: number }) {
  return (
    <g>
      <rect x={PLANT.x} y={y - PLANT.h / 2} width={PLANT.w} height={PLANT.h} rx={6}
        fill="#2a2a3e" stroke="#ffffff50" strokeWidth={1.5} />
      <text x={PLANT_CX} y={y - 6} textAnchor="middle" fill="#ffffffcc" fontSize={12} fontWeight={600}>{label}</text>
      <text x={PLANT_CX} y={y + 18} textAnchor="middle" fill="var(--accent)" fontSize={18} fontWeight={700}
        fontFamily="monospace">×{count}</text>
    </g>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 12px' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ fontSize: 16, color: 'var(--accent)', fontWeight: 700, fontFamily: 'monospace' }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

const thStyle: React.CSSProperties = {
  textAlign: 'left', padding: '6px 10px', color: 'var(--text-muted)', fontSize: 11, fontWeight: 600,
}

const tdStyle: React.CSSProperties = { padding: '6px 10px', fontFamily: 'monospace' }
