import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CONFIGS, type BalancerConfig } from './balancerConfigs'

const SVG_W = 600
const IN_X = 30
const OUT_X = SVG_W - 30
const LANE_H = 32
const TOP = 28
const SP_W = 26
const BELT = '#ffd54f'
const LOOP = '#4fc3f7'

const laneY = (slot: number) => TOP + slot * LANE_H
const stageX = (cfg: BalancerConfig, s: number) =>
  cfg.stages === 1 ? SVG_W / 2 : 130 + (s * (SVG_W - 260)) / (cfg.stages - 1)

export default function Balancers() {
  const { t } = useTranslation()
  const [selected, setSelected] = useState(2) // 4-to-4

  const cfg = CONFIGS[selected]
  const firstX = stageX(cfg, 0) - SP_W / 2
  const lastX = stageX(cfg, cfg.stages - 1) + SP_W / 2
  const bottom = laneY(cfg.lanes - 1)
  const svgH = bottom + 40 + cfg.loops.length * 14
  const splitters = (cfg.stages * cfg.lanes) / 2

  return (
    <div>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>{t('balancer.description')}</p>

      <div className="controls-row">
        <div className="control-group">
          <label>{t('balancer.config')}:</label>
          {CONFIGS.map((c, i) => (
            <button key={c.id} className={`btn ${selected === i ? 'active' : ''}`} onClick={() => setSelected(i)}>
              {t(`balancer.${c.id}`)}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${SVG_W} ${svgH}`}
        style={{ width: '100%', maxWidth: SVG_W, background: '#0d1117', borderRadius: 4, marginTop: 8 }}>

        {/* Belts between stages */}
        {cfg.wires.map((wire, s) => wire.map((to, from) => (
          <line key={`w-${s}-${from}`} stroke={BELT} strokeWidth={2.5} strokeLinecap="round"
            x1={stageX(cfg, s) + SP_W / 2} y1={laneY(from)}
            x2={stageX(cfg, s + 1) - SP_W / 2} y2={laneY(to)} />
        )))}

        {/* Loopback belts, routed under the diagram */}
        {cfg.loops.map(({ from, to }, i) => {
          // The outermost loop takes the upper output and the lower input, so loops never cross
          const inset = 22 + (cfg.lanes - 1 - from) * 14
          const insetIn = 22 + (cfg.lanes - 1 - to) * 14
          const y = bottom + 20 + (cfg.lanes - 1 - from) * 14
          return (
            <g key={`l-${i}`}>
              <polyline fill="none" stroke={LOOP} strokeWidth={2.5} strokeLinejoin="round"
                points={`${lastX},${laneY(from)} ${lastX + inset},${laneY(from)} ${lastX + inset},${y} ${firstX - insetIn},${y} ${firstX - insetIn},${laneY(to)} ${firstX},${laneY(to)}`} />
              <polygon fill={LOOP}
                points={`${firstX - 10},${laneY(to) - 5} ${firstX},${laneY(to)} ${firstX - 10},${laneY(to) + 5}`} />
            </g>
          )
        })}

        {/* Inputs and outputs */}
        {cfg.inputs.map((slot, i) => (
          <g key={`in-${slot}`}>
            <line x1={IN_X} y1={laneY(slot)} x2={firstX} y2={laneY(slot)} stroke={BELT} strokeWidth={2.5} />
            <polygon fill={BELT}
              points={`${firstX - 10},${laneY(slot) - 5} ${firstX},${laneY(slot)} ${firstX - 10},${laneY(slot) + 5}`} />
            <text x={IN_X - 8} y={laneY(slot) + 4} textAnchor="end" fill="#ffffff90" fontSize={11}>{i + 1}</text>
          </g>
        ))}
        {cfg.outputs.map((slot, i) => (
          <g key={`out-${slot}`}>
            <line x1={lastX} y1={laneY(slot)} x2={OUT_X - 8} y2={laneY(slot)} stroke={BELT} strokeWidth={2.5} />
            <polygon fill={BELT}
              points={`${OUT_X - 10},${laneY(slot) - 5} ${OUT_X},${laneY(slot)} ${OUT_X - 10},${laneY(slot) + 5}`} />
            <text x={OUT_X + 8} y={laneY(slot) + 4} fill="#ffffff90" fontSize={11}>{i + 1}</text>
          </g>
        ))}

        {/* Splitters: each spans exactly the two belts it joins */}
        {Array.from({ length: cfg.stages }, (_, s) => Array.from({ length: cfg.lanes / 2 }, (_, i) => (
          <rect key={`s-${s}-${i}`} x={stageX(cfg, s) - SP_W / 2} y={laneY(2 * i) - 8}
            width={SP_W} height={LANE_H + 16} rx={4} fill="#2e7d32" stroke="#66bb6a" strokeWidth={1.5} />
        )))}
      </svg>

      <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
        <PropBadge label={t('balancer.splitters')} value={`${splitters}`} />
        {/* Every layout listed here mixes all inputs evenly into all outputs */}
        <PropBadge label={t('balancer.inputBalanced')} value={t('balancer.yes')} color="#4caf50" />
        <PropBadge label={t('balancer.outputBalanced')} value={t('balancer.yes')} color="#4caf50" />
        <PropBadge label={t('balancer.throughputUnlimited')} value={cfg.throughputUnlimited ? t('balancer.yes') : t('balancer.no')}
          color={cfg.throughputUnlimited ? '#4caf50' : '#ff9800'} />
      </div>
    </div>
  )
}

function PropBadge({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '10px 14px' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ fontSize: 18, color: color || 'var(--accent)', fontWeight: 700, fontFamily: 'monospace' }}>{value}</div>
    </div>
  )
}
