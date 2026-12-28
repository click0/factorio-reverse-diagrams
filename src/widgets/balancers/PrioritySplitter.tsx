import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import FlowDots from './FlowDots'
import PropBadge from './PropBadge'
import { solveSplitter, type Priority } from './flowEngine'

const PRIORITIES: Priority[] = ['none', 'left', 'right']
const SVG_W = 340
const SVG_H = 260
const BELT_X = [130, 210]
const SP_TOP = 110
const SP_BOTTOM = 150
const LEFT = '#ff9f43'
const RIGHT = '#4fc3f7'
const OUT = '#ffd54f'
const PRIO = '#fff176'

const pct = (v: number) => `${Math.round(v * 100)}%`

export default function PrioritySplitter({ animate }: { animate: boolean }) {
  const { t } = useTranslation()
  const [supply, setSupply] = useState<[number, number]>([100, 50])
  const [demand, setDemand] = useState<[number, number]>([100, 100])
  const [inPriority, setInPriority] = useState<Priority>('none')
  const [outPriority, setOutPriority] = useState<Priority>('left')

  const { total, taken, sent } = solveSplitter(
    [supply[0] / 100, supply[1] / 100], [demand[0] / 100, demand[1] / 100], inPriority, outPriority)

  const sliderRow = (prefix: string, value: [number, number], set: (v: [number, number]) => void) => (
    <div className="controls-row">
      {[0, 1].map(i => (
        <div className="control-group" key={i}>
          <label>{t(`balancer.${prefix}${i ? 'Right' : 'Left'}`)}:</label>
          <input type="range" min={0} max={100} step={5} value={value[i]}
            onChange={(e) => {
              const v = Number(e.target.value)
              set(i ? [value[0], v] : [v, value[1]])
            }} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', minWidth: 44 }}>{value[i]}%</span>
        </div>
      ))}
    </div>
  )

  const priorityRow = (key: string, value: Priority, set: (p: Priority) => void) => (
    <div className="control-group">
      <label>{t(`balancer.${key}`)}:</label>
      {PRIORITIES.map(p => (
        <button key={p} className={`btn ${value === p ? 'active' : ''}`} onClick={() => set(p)}>
          {t(`balancer.priority.${p}`)}
        </button>
      ))}
    </div>
  )

  const marker = (priority: Priority, y: number) => {
    if (priority === 'none') return null
    const x = BELT_X[priority === 'left' ? 0 : 1]
    return <polygon points={`${x - 9},${y + 5} ${x},${y - 6} ${x + 9},${y + 5}`} fill={PRIO} stroke="#1b1b1b" strokeWidth={1} />
  }

  return (
    <div>
      <div className="controls-row">
        {priorityRow('inPriority', inPriority, setInPriority)}
        {priorityRow('outPriority', outPriority, setOutPriority)}
      </div>
      {sliderRow('supply', supply, setSupply)}
      {sliderRow('demand', demand, setDemand)}

      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        style={{ display: 'block', width: '100%', maxWidth: 400, background: '#0d1117', borderRadius: 4, marginTop: 8 }}>
        {BELT_X.map((x, i) => (
          <g key={x}>
            <rect x={x - 12} y={0} width={24} height={SP_TOP} fill="#252b35" />
            <rect x={x - 12} y={SP_BOTTOM} width={24} height={SVG_H - SP_BOTTOM} fill="#252b35" />
            <FlowDots points={[[x, SVG_H], [x, SP_BOTTOM]]} flow={taken[i]} color={i ? RIGHT : LEFT} animate={animate} size={7} />
            <FlowDots points={[[x, SP_TOP], [x, 0]]} flow={sent[i]} color={OUT} animate={animate} size={7} />
            <text x={i ? x + 22 : x - 22} y={215} textAnchor={i ? 'start' : 'end'} fill={i ? RIGHT : LEFT}
              fontSize={14} fontWeight={700} fontFamily="monospace">{pct(taken[i])}</text>
            <text x={i ? x + 22 : x - 22} y={55} textAnchor={i ? 'start' : 'end'} fill={OUT}
              fontSize={14} fontWeight={700} fontFamily="monospace">{pct(sent[i])}</text>
          </g>
        ))}
        <rect x={BELT_X[0] - 20} y={SP_TOP} width={BELT_X[1] - BELT_X[0] + 40} height={SP_BOTTOM - SP_TOP} rx={5}
          fill="#2e7d32" stroke="#66bb6a" strokeWidth={1.5} />
        {marker(inPriority, SP_BOTTOM - 8)}
        {marker(outPriority, SP_TOP + 9)}
        <text x={10} y={18} fill="#ffffff80" fontSize={11}>{t('balancer.output')}</text>
        <text x={10} y={SVG_H - 10} fill="#ffffff80" fontSize={11}>{t('balancer.input')}</text>
      </svg>

      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 10 }}>{t('balancer.priorityNote')}</p>

      <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
        <PropBadge label={t('balancer.passed')} value={pct(total)} />
        <PropBadge label={t('balancer.waiting')} value={pct((supply[0] + supply[1]) / 100 - total)}
          color={(supply[0] + supply[1]) / 100 - total > 0.005 ? '#ff9800' : '#4caf50'} />
      </div>
    </div>
  )
}
