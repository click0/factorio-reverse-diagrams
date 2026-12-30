import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { QUALITIES } from '../../data/quality'

// Selector combinator, Factorio 2.1 (index comparator, time and quality select modes are new).
// Source: wiki.factorio.com (Selector combinator)
type SelectorMode = 'index' | 'count' | 'random' | 'stack-size' | 'quality' | 'time'
const MODES: SelectorMode[] = ['index', 'count', 'random', 'stack-size', 'quality', 'time']
const NEW_MODES: SelectorMode[] = ['quality', 'time']

type Comparator = '=' | '<' | '<=' | '>' | '>=' | '!='
const COMPARATORS: Comparator[] = ['=', '<', '<=', '>', '>=', '!=']

interface SelectorConfig {
  mode: SelectorMode
  order: 'desc' | 'asc'
  comparator: Comparator
  index: number
  quality: 'highest' | 'lowest'
}

interface Signal {
  type: string
  value: number
  /** Index in QUALITIES */
  quality: number
}

// null: a virtual signal, it has no stack size
const STACK_SIZES: Record<string, number | null> = {
  A: null, B: null, C: null,
  'iron-plate': 100, 'iron-ore': 50, 'green-circuit': 200, 'rocket-fuel': 20,
}

const DEMO_SIGNALS: Signal[] = [
  { type: 'iron-plate', value: 42, quality: 0 },
  { type: 'iron-plate', value: 7, quality: 2 },
  { type: 'iron-ore', value: 100, quality: 0 },
  { type: 'green-circuit', value: 55, quality: 0 },
  { type: 'rocket-fuel', value: 23, quality: 0 },
  { type: 'A', value: -7, quality: 0 },
]

const DAY_LENGTH = 25200 // ticks on Nauvis

function compare(a: number, op: Comparator, b: number): boolean {
  switch (op) {
    case '=': return a === b
    case '<': return a < b
    case '<=': return a <= b
    case '>': return a > b
    case '>=': return a >= b
    case '!=': return a !== b
  }
}

/** `roll` in [0, 1) drives the random mode, `tick` the time mode */
function evaluateSelector(signals: Signal[], config: SelectorConfig, roll: number, tick: number): Signal[] {
  const inputs = signals.filter(s => s.value !== 0)

  switch (config.mode) {
    case 'index': {
      // A single input always passes, whatever the index is
      if (inputs.length === 1) return inputs
      const sorted = [...inputs].sort((a, b) => (config.order === 'desc' ? b.value - a.value : a.value - b.value))
      return sorted.filter((_, i) => compare(i, config.comparator, config.index))
    }
    case 'count':
      return inputs.length > 0 ? [{ type: '#', value: inputs.length, quality: 0 }] : []
    case 'random':
      return inputs.length > 0 ? [inputs[Math.floor(roll * inputs.length)]] : []
    case 'stack-size':
      return inputs.flatMap(s => {
        const stack = STACK_SIZES[s.type]
        return stack ? [{ ...s, value: stack }] : []
      })
    case 'quality': {
      const sign = config.quality === 'highest' ? 1 : -1
      return inputs.filter(s => !inputs.some(o => o.type === s.type && sign * o.quality > sign * s.quality))
    }
    case 'time':
      return [
        { type: 'T', value: tick, quality: 0 },
        { type: 'D', value: tick % DAY_LENGTH, quality: 0 },
        { type: 'L', value: DAY_LENGTH, quality: 0 },
      ]
  }
}

const SVG_W = 700
const SVG_H = 280

const inputStyle: React.CSSProperties = {
  background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border)',
  borderRadius: 3, padding: '2px 4px', fontSize: 12, minWidth: 0,
}

export default function Circuit2() {
  const { t } = useTranslation()
  const [signals, setSignals] = useState<Signal[]>(DEMO_SIGNALS)
  const [config, setConfig] = useState<SelectorConfig>({ mode: 'index', order: 'desc', comparator: '<', index: 3, quality: 'highest' })
  const [displayMode, setDisplayMode] = useState<'value' | 'bar' | 'icon'>('value')
  const [roll, setRoll] = useState(0)
  const [tick, setTick] = useState(30000)

  const result = evaluateSelector(signals, config, roll, tick)
  const nameOf = (type: string) => (STACK_SIZES[type] ? t(`item.${type}`) : type)

  const labelSize = (s: Signal) => (STACK_SIZES[s.type] ? 11 : 16)

  const updateSignal = (idx: number, patch: Partial<Signal>) => {
    setSignals(prev => prev.map((s, i) => i === idx ? { ...s, ...patch } : s))
  }

  const nonZero = signals.filter(s => s.value !== 0)
  const maxVal = Math.max(1, ...signals.map(s => Math.abs(s.value)))

  return (
    <div>
      {/* Input signals editor */}
      <h4 style={{ color: 'var(--accent)', fontSize: 14 }}>{t('circuit2.inputSignals')}</h4>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 6, marginTop: 6 }}>
        {signals.map((sig, i) => (
          <div key={i} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 4, padding: '4px 8px', display: 'flex', gap: 4, alignItems: 'center' }}>
            <select value={sig.type} onChange={(e) => updateSignal(i, { type: e.target.value })} style={{ ...inputStyle, flex: 1.6 }}>
              {Object.keys(STACK_SIZES).map(s => <option key={s} value={s}>{nameOf(s)}</option>)}
            </select>
            <select value={sig.quality} onChange={(e) => updateSignal(i, { quality: Number(e.target.value) })}
              title={t('circuit2.quality')} style={{ ...inputStyle, flex: 1, color: QUALITIES[sig.quality].color }}>
              {QUALITIES.map((q, qi) => <option key={q.id} value={qi}>{t(`electric.q.${q.id}`)}</option>)}
            </select>
            <input type="number" value={sig.value} onChange={(e) => updateSignal(i, { value: Number(e.target.value) })}
              style={{ ...inputStyle, width: 55 }} />
          </div>
        ))}
      </div>

      {/* Selector Combinator */}
      <h4 style={{ color: '#9c27b0', fontSize: 14, marginTop: 16 }}>{t('circuit2.selector')}</h4>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('circuit2.mode')}:</label>
          {MODES.map(m => (
            <button key={m} className={`btn ${config.mode === m ? 'active' : ''}`}
              onClick={() => setConfig({ ...config, mode: m })}>
              {t(`circuit2.mode.${m}`)}{NEW_MODES.includes(m) && <sup style={{ color: '#4caf50', marginLeft: 3 }}>2.1</sup>}
            </button>
          ))}
        </div>
      </div>
      <div className="controls-row">
        {config.mode === 'index' && (
          <div className="control-group">
            <button className={`btn ${config.order === 'desc' ? 'active' : ''}`} onClick={() => setConfig({ ...config, order: 'desc' })}>{t('circuit2.desc')}</button>
            <button className={`btn ${config.order === 'asc' ? 'active' : ''}`} onClick={() => setConfig({ ...config, order: 'asc' })}>{t('circuit2.asc')}</button>
            <label>{t('circuit2.index')}</label>
            <select value={config.comparator} onChange={(e) => setConfig({ ...config, comparator: e.target.value as Comparator })} style={inputStyle}>
              {COMPARATORS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="number" min={0} max={signals.length} value={config.index}
              onChange={(e) => setConfig({ ...config, index: Number(e.target.value) })} style={{ ...inputStyle, width: 50 }} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('circuit2.indexNote')}</span>
          </div>
        )}
        {config.mode === 'random' && (
          <button className="btn" style={{ borderColor: '#9c27b0', color: '#9c27b0' }} onClick={() => setRoll(Math.random())}>
            {t('circuit2.evaluate')} ↻
          </button>
        )}
        {config.mode === 'stack-size' && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('circuit2.stackNote')}</span>}
        {config.mode === 'quality' && (
          <div className="control-group">
            {(['highest', 'lowest'] as const).map(v => (
              <button key={v} className={`btn ${config.quality === v ? 'active' : ''}`} onClick={() => setConfig({ ...config, quality: v })}>
                {t(`circuit2.${v}`)}
              </button>
            ))}
          </div>
        )}
        {config.mode === 'time' && (
          <div className="control-group">
            <label>{t('circuit2.gameTick')}:</label>
            <input type="range" min={0} max={DAY_LENGTH * 4} step={60} value={tick} onChange={(e) => setTick(Number(e.target.value))} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('circuit2.timeNote')}</span>
          </div>
        )}
      </div>

      {/* Result display */}
      <div style={{ background: '#0d1117', borderRadius: 4, padding: 16, marginTop: 8 }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>{t('circuit2.output')}:</div>
        {result.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 20px', fontSize: 18, color: '#ce93d8', fontWeight: 700, fontFamily: 'monospace' }}>
            {result.map((s, i) => (
              <span key={i}>
                {s.quality > 0 && <span style={{ color: QUALITIES[s.quality].color }}>◆ </span>}
                {nameOf(s.type)} = {s.value}
              </span>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>—</div>
        )}
      </div>

      {/* Display Panel preview */}
      <h4 style={{ color: '#2196f3', fontSize: 14, marginTop: 16 }}>{t('circuit2.displayPanel')}</h4>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('circuit2.displayMode')}:</label>
          {(['value', 'bar', 'icon'] as const).map(m => (
            <button key={m} className={`btn ${displayMode === m ? 'active' : ''}`}
              onClick={() => setDisplayMode(m)}>{t(`circuit2.display.${m}`)}</button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ width: '100%', maxWidth: SVG_W, background: '#0a0a12', borderRadius: 4, marginTop: 8, border: '2px solid #2196f340' }}>
        {/* Display panel frame */}
        <rect x={20} y={20} width={SVG_W - 40} height={SVG_H - 40} rx={4}
          fill="none" stroke="#2196f320" strokeWidth={1} />

        {nonZero.map((sig, i) => {
          const x = 40 + i * ((SVG_W - 80) / Math.max(1, nonZero.length))
          const w = ((SVG_W - 80) / Math.max(1, nonZero.length)) - 8

          if (displayMode === 'value') {
            return (
              <g key={i}>
                <text x={x + w / 2} y={100} textAnchor="middle" fill="#2196f3" fontSize={labelSize(sig)} fontWeight="bold">{nameOf(sig.type)}</text>
                <text x={x + w / 2} y={140} textAnchor="middle" fill="#ffffffcc" fontSize={24} fontFamily="monospace" fontWeight="bold">
                  {sig.value}
                </text>
              </g>
            )
          }

          if (displayMode === 'bar') {
            const barH = (Math.abs(sig.value) / maxVal) * 120
            const barY = sig.value >= 0 ? 200 - barH : 200
            return (
              <g key={i}>
                <rect x={x + 4} y={barY} width={w - 8} height={barH} rx={2}
                  fill={sig.value >= 0 ? '#4caf5080' : '#f4433680'} />
                <text x={x + w / 2} y={230} textAnchor="middle" fill="#ffffff80" fontSize={10}>{nameOf(sig.type)}</text>
                <text x={x + w / 2} y={barY - 4} textAnchor="middle" fill="#ffffffcc" fontSize={10}>{sig.value}</text>
              </g>
            )
          }

          // icon mode
          return (
            <g key={i}>
              <circle cx={x + w / 2} cy={120} r={20} fill={sig.value > 0 ? '#4caf5030' : '#f4433630'}
                stroke={sig.value > 0 ? '#4caf50' : '#f44336'} strokeWidth={1.5} />
              <text x={x + w / 2} y={124} textAnchor="middle" fill="#ffffffcc" fontSize={14} fontWeight="bold">{nameOf(sig.type)[0]}</text>
              <text x={x + w / 2} y={160} textAnchor="middle" fill="#ffffff80" fontSize={12} fontFamily="monospace">{sig.value}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
