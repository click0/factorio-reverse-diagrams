import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import FlowDots, { type Point } from './FlowDots'
import PropBadge from './PropBadge'
import { solveLaneBalancer } from './flowEngine'

// Tile layout of the lane balancer from wiki.factorio.com (Balancer mechanics), belts run upwards
const C = 46
const X0 = 81
const SVG_W = 300
const ROWS = 7
const LANE = 10
const LEFT = '#ff9f43'
const RIGHT = '#4fc3f7'
const MIXED = '#ffd54f'

const cx = (col: number) => X0 + col * C + C / 2
const cy = (row: number) => row * C + C / 2

const BELTS: { col: number; row: number; angle: number }[] = [
  { col: 1, row: 0, angle: 0 }, { col: 1, row: 1, angle: 0 },
  { col: 0, row: 2, angle: 90 }, { col: 1, row: 2, angle: 0 }, { col: 2, row: 2, angle: -90 },
  { col: 0, row: 3, angle: 0 }, { col: 1, row: 3, angle: 90 }, { col: 2, row: 3, angle: 0 },
  { col: 1, row: 5, angle: 0 }, { col: 1, row: 6, angle: 0 },
]

const INPUT: Point[] = [[cx(1), ROWS * C], [cx(1), 5 * C]]
const BRANCHES: Point[][] = [
  [[cx(0), 4 * C], [cx(0), cy(2)], [cx(1) - LANE, cy(2)]],
  [[cx(1), 4 * C], [cx(1), cy(3)], [cx(2), cy(3)], [cx(2), cy(2)], [cx(1) + LANE, cy(2)]],
]

/** Shifts an axis-aligned path sideways: negative = left lane, positive = right lane */
function lanePath(points: Point[], offset: number): Point[] {
  const normals = points.slice(1).map(([x, y], i): Point => {
    const [px, py] = points[i]
    return [-Math.sign(y - py), Math.sign(x - px)]
  })
  return points.map(([x, y], i) => {
    const a = normals[Math.max(0, i - 1)]
    const b = normals[Math.min(normals.length - 1, i)]
    const straight = a[0] === b[0] && a[1] === b[1]
    return [x + offset * (straight ? a[0] : a[0] + b[0]), y + offset * (straight ? a[1] : a[1] + b[1])]
  })
}

const pct = (v: number) => `${Math.round(v * 100)}%`

export default function LaneBalancer({ animate }: { animate: boolean }) {
  const { t } = useTranslation()
  const [left, setLeft] = useState(100)
  const [right, setRight] = useState(0)
  const { branch, out } = solveLaneBalancer(left / 100, right / 100)

  const sliders = [
    { key: 'laneLeft', value: left, set: setLeft, color: LEFT },
    { key: 'laneRight', value: right, set: setRight, color: RIGHT },
  ]

  return (
    <div>
      <div className="controls-row">
        {sliders.map(s => (
          <div className="control-group" key={s.key}>
            <label>{t(`balancer.${s.key}`)}:</label>
            <input type="range" min={0} max={100} step={5} value={s.value} style={{ accentColor: s.color }}
              onChange={(e) => s.set(Number(e.target.value))} />
            <span style={{ fontSize: 13, color: s.color, minWidth: 44, fontWeight: 700 }}>{s.value}%</span>
          </div>
        ))}
      </div>

      <svg viewBox={`0 0 ${SVG_W} ${ROWS * C}`}
        style={{ display: 'block', width: '100%', maxWidth: 340, background: '#0d1117', borderRadius: 4, marginTop: 8 }}>
        {BELTS.map(({ col, row, angle }) => (
          <g key={`${col}-${row}`} transform={`translate(${cx(col)} ${cy(row)}) rotate(${angle})`}>
            <rect x={-C / 2 + 1} y={-C / 2 + 1} width={C - 2} height={C - 2} rx={3} fill="#252b35" />
            <path d="M-7 4 L0 -4 L7 4" fill="none" stroke="#ffffff30" strokeWidth={2} />
          </g>
        ))}

        <FlowDots points={lanePath(INPUT, -LANE)} flow={left / 100} color={LEFT} animate={animate} />
        <FlowDots points={lanePath(INPUT, LANE)} flow={right / 100} color={RIGHT} animate={animate} />
        {BRANCHES.map((path, i) => (
          <g key={i}>
            <FlowDots points={lanePath(path, -LANE)} flow={branch[0]} color={LEFT} animate={animate} />
            <FlowDots points={lanePath(path, LANE)} flow={branch[1]} color={RIGHT} animate={animate} />
          </g>
        ))}
        {[-LANE, LANE].map(offset => (
          <FlowDots key={offset} points={[[cx(1) + offset, cy(2) - LANE - 6], [cx(1) + offset, 0]]}
            flow={out} color={MIXED} animate={animate} />
        ))}

        <rect x={cx(0) - C / 2 + 3} y={4 * C + 5} width={2 * C - 6} height={C - 10} rx={4}
          fill="#2e7d32" stroke="#66bb6a" strokeWidth={1.5} />

        {[
          { y: cy(6), l: left / 100, r: right / 100, lc: LEFT, rc: RIGHT, name: t('balancer.input') },
          { y: cy(0), l: out, r: out, lc: MIXED, rc: MIXED, name: t('balancer.output') },
        ].map(row => (
          <g key={row.y} fontSize={13} fontWeight={700} fontFamily="monospace">
            <text x={cx(0) + C / 2 - 8} y={row.y + 5} textAnchor="end" fill={row.lc}>{pct(row.l)}</text>
            <text x={cx(2) - C / 2 + 8} y={row.y + 5} fill={row.rc}>{pct(row.r)}</text>
            <text x={SVG_W - 8} y={row.y + 5} textAnchor="end" fill="#ffffff80" fontSize={11} fontWeight={400}>{row.name}</text>
          </g>
        ))}
      </svg>

      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 10 }}>{t('balancer.laneNote')}</p>

      <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
        <PropBadge label={t('balancer.splitters')} value="1" />
        <PropBadge label={t('balancer.lanesInputBalanced')} value={t('balancer.no')} color="#ff9800" />
        <PropBadge label={t('balancer.lanesOutputBalanced')} value={t('balancer.yes')} color="#4caf50" />
        <PropBadge label={t('balancer.throughputUnlimited')} value={t('balancer.yes')} color="#4caf50" />
      </div>
    </div>
  )
}
