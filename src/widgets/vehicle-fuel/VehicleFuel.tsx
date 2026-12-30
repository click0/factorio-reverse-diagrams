import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { QUALITIES } from '../../data/quality'
import QualityButtons from '../../components/QualityButtons'

interface FuelType {
  id: string
  labelKey: string
  energy: number // MJ
  energyLabel: string
  accelBonus: number
  color: string
}

interface Vehicle {
  id: string
  labelKey: string
  /** Top speed in km/h for each entry of FUEL_TYPES (car and tank: on concrete) */
  topSpeed: number[]
  powerMW: number
  electric: boolean
}

// Factorio 2.1, normal quality. Source: wiki.factorio.com
// The +5% / +15% top speed bonus of the fuels applies to trains only; car and tank
// top speeds follow from the acceleration bonus, so they are listed as measured.
const FUEL_TYPES: FuelType[] = [
  { id: 'wood', labelKey: 'vehicleFuel.wood', energy: 2, energyLabel: '2 MJ', accelBonus: 0, color: '#8d6e63' },
  { id: 'coal', labelKey: 'vehicleFuel.coal', energy: 4, energyLabel: '4 MJ', accelBonus: 0, color: '#9e9e9e' },
  { id: 'solidFuel', labelKey: 'vehicleFuel.solidFuel', energy: 12, energyLabel: '12 MJ', accelBonus: 0.2, color: '#78909c' },
  { id: 'rocketFuel', labelKey: 'vehicleFuel.rocketFuel', energy: 100, energyLabel: '100 MJ', accelBonus: 0.8, color: '#ef5350' },
  { id: 'nuclearFuel', labelKey: 'vehicleFuel.nuclearFuel', energy: 1210, energyLabel: '1.21 GJ', accelBonus: 1.5, color: '#66bb6a' },
]

const VEHICLES: Vehicle[] = [
  { id: 'car', labelKey: 'vehicleFuel.car', topSpeed: [131.6, 131.6, 144.1, 176.5, 208.1], powerMW: 0.15, electric: false },
  { id: 'tank', labelKey: 'vehicleFuel.tank', topSpeed: [55, 55, 60.3, 73.8, 87], powerMW: 0.6, electric: false },
  { id: 'locomotive', labelKey: 'vehicleFuel.locomotive', topSpeed: [259.2, 259.2, 272.2, 298.1, 298.1], powerMW: 0.6, electric: false },
  { id: 'spidertron', labelKey: 'vehicleFuel.spidertron', topSpeed: [46, 46, 46, 46, 46], powerMW: 0, electric: true },
]

function formatTime(seconds: number): string {
  if (seconds === Infinity || isNaN(seconds)) return '—'
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  if (seconds < 3600) {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}m ${secs}s`
  }
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  return `${hrs}h ${mins}m`
}

const formatRate = (v: number) => (v >= 0.1 ? v.toFixed(2) : v.toPrecision(2))

export default function VehicleFuel() {
  const { t } = useTranslation()
  const [vehicleIdx, setVehicleIdx] = useState(0)
  const [fuelIdx, setFuelIdx] = useState(2) // solid fuel default

  const [qualityIdx, setQualityIdx] = useState(0)

  const baseVehicle = VEHICLES[vehicleIdx]
  // Since Factorio 2.1 quality makes locomotives stronger and rolling stock faster
  const quality = QUALITIES[baseVehicle.id === 'locomotive' ? qualityIdx : 0]
  const vehicle = {
    ...baseVehicle,
    powerMW: baseVehicle.powerMW * quality.locomotivePower,
    topSpeed: baseVehicle.topSpeed.map(v => v * quality.rollingStockSpeed),
  }
  const fuel = FUEL_TYPES[fuelIdx]

  const isElectric = vehicle.electric
  const baseSpeed = vehicle.topSpeed[0]
  const speedBonusOf = (i: number) => vehicle.topSpeed[i] / baseSpeed - 1
  const fuelPerMin = (f: FuelType) => (60 * vehicle.powerMW) / f.energy
  const maxEffectiveSpeed = Math.max(...vehicle.topSpeed)

  const SVG_WIDTH = 520
  const SVG_HEIGHT = FUEL_TYPES.length * 36 + 10
  const BAR_HEIGHT = 24
  const LABEL_WIDTH = 110
  const BAR_MAX_WIDTH = SVG_WIDTH - LABEL_WIDTH - 90

  return (
    <div>
      {/* Vehicle selector */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('vehicleFuel.vehicle')}:</label>
          {VEHICLES.map((v, i) => (
            <button
              key={v.id}
              className={`btn ${i === vehicleIdx ? 'active' : ''}`}
              onClick={() => setVehicleIdx(i)}
            >
              {t(v.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Fuel selector */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('vehicleFuel.fuel')}:</label>
          {FUEL_TYPES.map((f, i) => (
            <button
              key={f.id}
              className={`btn ${i === fuelIdx ? 'active' : ''}`}
              onClick={() => setFuelIdx(i)}
            >
              {t(f.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {vehicle.id === 'locomotive' && (
        <div className="controls-row">
          <QualityButtons label={t('vehicleFuel.trainQuality')} value={qualityIdx} onChange={setQualityIdx} />
        </div>
      )}

      {/* Stat boxes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 12 }}>
        <Stat label={t('vehicleFuel.vehicle')} value={t(vehicle.labelKey)} color="var(--accent)" />
        <Stat
          label={t('vehicleFuel.fuel')}
          value={isElectric ? t('vehicleFuel.electric') : t(fuel.labelKey)}
          color={isElectric ? 'var(--text-muted)' : fuel.color}
        />
        <Stat
          label={t('vehicleFuel.effectiveSpeed')}
          value={`${vehicle.topSpeed[fuelIdx].toFixed(1)} ${t('vehicleFuel.kmh')}`}
          color="#4caf50"
        />
        <Stat
          label={t('vehicleFuel.speedBonus')}
          value={isElectric ? t('vehicleFuel.noBonus') : `+${(speedBonusOf(fuelIdx) * 100).toFixed(0)}%`}
          color={speedBonusOf(fuelIdx) > 0 ? '#ff9800' : 'var(--text-muted)'}
        />
        <Stat
          label={t('vehicleFuel.accelBonus')}
          value={isElectric ? t('vehicleFuel.noBonus') : `+${(fuel.accelBonus * 100).toFixed(0)}%`}
          color={!isElectric && fuel.accelBonus > 0 ? '#ff9800' : 'var(--text-muted)'}
        />
        <Stat
          label={t('vehicleFuel.fuelPerMin')}
          value={isElectric ? '—' : formatRate(fuelPerMin(fuel))}
          color={isElectric ? 'var(--text-muted)' : fuel.color}
        />
      </div>

      {/* Fuel comparison table */}
      <div style={{ marginTop: 16, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              <th style={thStyle}>{t('vehicleFuel.fuel')}</th>
              <th style={thStyle}>{t('vehicleFuel.fuelEnergy')}</th>
              <th style={thStyle}>{t('vehicleFuel.speedBonus')}</th>
              <th style={thStyle}>{t('vehicleFuel.accelBonus')}</th>
              <th style={thStyle}>{t('vehicleFuel.effectiveSpeed')}</th>
              <th style={thStyle}>{t('vehicleFuel.burnTime')}</th>
              <th style={thStyle}>{t('vehicleFuel.fuelPerMin')}</th>
            </tr>
          </thead>
          <tbody>
            {FUEL_TYPES.map((f, i) => {
              const bonus = speedBonusOf(i)
              const accel = f.accelBonus
              const burnTime = isElectric ? Infinity : f.energy / vehicle.powerMW
              const isActive = i === fuelIdx

              return (
                <tr
                  key={f.id}
                  style={{
                    borderBottom: '1px solid var(--border)',
                    background: isActive ? `${f.color}15` : 'transparent',
                    cursor: 'pointer',
                  }}
                  onClick={() => setFuelIdx(i)}
                >
                  <td style={{ ...tdStyle, color: f.color, fontWeight: isActive ? 700 : 400 }}>
                    {t(f.labelKey)}
                  </td>
                  <td style={tdStyle}>{f.energyLabel}</td>
                  <td style={tdStyle}>
                    {isElectric
                      ? t('vehicleFuel.noBonus')
                      : bonus > 0
                        ? `+${(bonus * 100).toFixed(0)}%`
                        : '0%'}
                  </td>
                  <td style={tdStyle}>
                    {isElectric
                      ? t('vehicleFuel.noBonus')
                      : accel > 0
                        ? `+${(accel * 100).toFixed(0)}%`
                        : '0%'}
                  </td>
                  <td style={{ ...tdStyle, color: 'var(--accent)', fontWeight: 700 }}>
                    {`${vehicle.topSpeed[i].toFixed(1)} ${t('vehicleFuel.kmh')}`}
                  </td>
                  <td style={tdStyle}>{isElectric ? t('vehicleFuel.electric') : formatTime(burnTime)}</td>
                  <td style={tdStyle}>{isElectric ? '—' : formatRate(fuelPerMin(f))}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{t('vehicleFuel.note')}</p>

      {/* SVG bar chart */}
      <div style={{ marginTop: 16, background: '#0d1117', borderRadius: 4, padding: 12 }}>
        <div style={{ fontSize: 10, color: '#ffffff50', marginBottom: 6 }}>
          {t('vehicleFuel.effectiveSpeed')} — {t(vehicle.labelKey)}
        </div>
        <svg width="100%" viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`} style={{ display: 'block' }}>
          {FUEL_TYPES.map((f, i) => {
            const effSpeed = vehicle.topSpeed[i]
            const barWidth = (effSpeed / maxEffectiveSpeed) * BAR_MAX_WIDTH
            const y = i * 36 + 5
            const isActive = i === fuelIdx

            return (
              <g key={f.id} style={{ cursor: 'pointer' }} onClick={() => setFuelIdx(i)}>
                {/* Label */}
                <text
                  x={LABEL_WIDTH - 6}
                  y={y + BAR_HEIGHT / 2 + 4}
                  textAnchor="end"
                  fill={isActive ? f.color : '#ffffff80'}
                  fontSize={11}
                  fontWeight={isActive ? 700 : 400}
                >
                  {t(f.labelKey)}
                </text>
                {/* Bar background */}
                <rect
                  x={LABEL_WIDTH}
                  y={y}
                  width={BAR_MAX_WIDTH}
                  height={BAR_HEIGHT}
                  rx={3}
                  fill="#ffffff08"
                />
                {/* Bar fill */}
                <rect
                  x={LABEL_WIDTH}
                  y={y}
                  width={barWidth}
                  height={BAR_HEIGHT}
                  rx={3}
                  fill={f.color}
                  opacity={isActive ? 0.9 : 0.5}
                />
                {/* Speed label */}
                <text
                  x={LABEL_WIDTH + barWidth + 6}
                  y={y + BAR_HEIGHT / 2 + 4}
                  fill="#ffffffcc"
                  fontSize={11}
                  fontFamily="monospace"
                >
                  {effSpeed.toFixed(1)} {t('vehicleFuel.kmh')}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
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
