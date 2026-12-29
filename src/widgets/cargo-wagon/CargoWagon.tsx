import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { INSERTERS, itemsPerSecond } from '../../data/inserters'
import { QUALITIES } from '../../data/quality'
import QualityButtons from '../../components/QualityButtons'

const BASE_WAGON_SLOTS = 40 // grows with quality since Factorio 2.1

export default function CargoWagon() {
  const { t } = useTranslation()
  const [inserterIdx, setInserterIdx] = useState(4) // bulk inserter default
  const [inserterCount, setInserterCount] = useState(6)
  const [stackLevel, setStackLevel] = useState(0)
  const [itemStackSize, setItemStackSize] = useState(50)

  const [qualityIdx, setQualityIdx] = useState(0)

  const ins = INSERTERS[inserterIdx]
  const wagonSlots = BASE_WAGON_SLOTS * QUALITIES[qualityIdx].cargoWagonSlots

  const results = useMemo(() => {
    const perInserter = itemsPerSecond(ins, stackLevel)
    const totalRate = perInserter * inserterCount
    const totalItems = wagonSlots * itemStackSize
    const fillTime = totalItems / totalRate

    return { perInserter, totalRate, totalItems, fillTime }
  }, [ins, inserterCount, stackLevel, itemStackSize, wagonSlots])

  return (
    <div>
      {/* Inserter type selector */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('cargo.inserterType')}:</label>
          {INSERTERS.map((def, i) => (
            <button key={def.id} className={`btn ${i === inserterIdx ? 'active' : ''}`}
              onClick={() => setInserterIdx(i)}>
              {t(`cargo.${def.id}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Inserter count slider */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('cargo.inserterCount')}:</label>
          <input type="range" min={1} max={12} value={inserterCount}
            onChange={(e) => setInserterCount(Number(e.target.value))} />
          <span style={{ fontSize: 13, color: 'var(--accent)', minWidth: 30, fontWeight: 700 }}>{inserterCount}</span>
        </div>
      </div>

      {/* Stack bonus research level */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('cargo.stackBonus')}:</label>
          <input type="range" min={0} max={7} value={stackLevel}
            onChange={(e) => setStackLevel(Number(e.target.value))} />
          <span style={{ fontSize: 13, color: 'var(--accent)', minWidth: 20, fontWeight: 700 }}>{stackLevel}</span>
        </div>
      </div>

      {/* Item stack size input */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('cargo.itemStackSize')}:</label>
          <input type="range" min={1} max={200} value={itemStackSize}
            onChange={(e) => setItemStackSize(Number(e.target.value))} />
          <span style={{ fontSize: 13, color: 'var(--text-muted)', minWidth: 30 }}>{itemStackSize}</span>
        </div>
      </div>

      {/* Wagon quality */}
      <div className="controls-row">
        <QualityButtons label={t('cargo.wagonQuality')} value={qualityIdx} onChange={setQualityIdx} />
      </div>

      {/* Stat boxes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 12 }}>
        <Stat label={t('cargo.itemsPerSec')} value={`${results.totalRate.toFixed(2)}/s`} color="var(--accent)" />
        <Stat label={t('cargo.fillTime')} value={formatTime(results.fillTime)} color="#4caf50" />
        <Stat label={t('cargo.totalItems')} value={results.totalItems.toLocaleString()} />
        <Stat label={t('cargo.wagonSlots')} value={`${wagonSlots}`} />
      </div>

      {/* Detail table */}
      <div style={{ marginTop: 16, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              <th style={thStyle}>{t('cargo.inserterType')}</th>
              <th style={thStyle}>{t('cargo.perInserter')}</th>
              <th style={thStyle}>{t('cargo.total')} ({inserterCount}x)</th>
              <th style={thStyle}>{t('cargo.fillTime')}</th>
            </tr>
          </thead>
          <tbody>
            {INSERTERS.map((def, i) => {
              const rate = itemsPerSecond(def, stackLevel)
              const total = rate * inserterCount
              const totalItems = wagonSlots * itemStackSize
              const time = totalItems / total
              const isActive = i === inserterIdx

              return (
                <tr key={def.id}
                  style={{
                    borderBottom: '1px solid var(--border)',
                    background: isActive ? `${def.color}15` : 'transparent',
                    cursor: 'pointer',
                  }}
                  onClick={() => setInserterIdx(i)}>
                  <td style={{ ...tdStyle, color: def.color, fontWeight: isActive ? 700 : 400 }}>
                    {t(`cargo.${def.id}`)}
                  </td>
                  <td style={tdStyle}>{rate.toFixed(2)}/s</td>
                  <td style={{ ...tdStyle, color: 'var(--accent)', fontWeight: 700 }}>{total.toFixed(2)}/s</td>
                  <td style={tdStyle}>{formatTime(time)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Visual wagon representation */}
      <div style={{ marginTop: 16, background: '#0d1117', borderRadius: 4, padding: 12 }}>
        <div style={{ fontSize: 10, color: '#ffffff50', marginBottom: 6 }}>
          {t('cargo.wagonSlots')}: {wagonSlots} x {itemStackSize} = {results.totalItems.toLocaleString()} {t('cargo.totalItems').toLowerCase()}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 2 }}>
          {Array.from({ length: wagonSlots }, (_, i) => (
            <div key={i} style={{
              aspectRatio: '1',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 8,
              color: 'var(--text-muted)',
            }}>
              {itemStackSize}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}m ${secs.toFixed(0)}s`
}

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '6px 10px',
  color: 'var(--text-muted)',
  fontSize: 11,
  fontWeight: 600,
}

const tdStyle: React.CSSProperties = {
  padding: '6px 10px',
  fontFamily: 'monospace',
  fontSize: 13,
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '10px 14px' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 18, color: color || 'var(--accent)', fontWeight: 700, fontFamily: 'monospace' }}>{value}</div>
    </div>
  )
}
