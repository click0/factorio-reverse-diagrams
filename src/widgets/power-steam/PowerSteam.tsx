import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { solarSetup } from '../../data/solar'

// Factorio 2.1 steam power constants
const BOILER_WATER_RATE = 6 // water/s consumed per boiler; 1 water expands to 10 steam
const BOILER_STEAM_RATE = 60 // steam/s produced per boiler
const STEAM_ENGINE_OUTPUT_KW = 900 // kW per steam engine, using 30 steam/s
const OFFSHORE_PUMP_RATE = 1200 // water/s per offshore pump

const BOILER_MW = 1.8
const BOILER_POLLUTION = 30 // per minute at full load

// Building footprint in tiles
const AREA = { pump: 2, boiler: 6, engine: 15, panel: 9, accumulator: 4 }

// Perfect ratio: 1 pump : 200 boilers : 400 engines = 360 MW

// Fuel values in MJ
const FUELS: { id: string; key: string; mj: number }[] = [
  { id: 'wood', key: 'steam.wood', mj: 2 },
  { id: 'coal', key: 'steam.coal', mj: 4 },
  { id: 'solid_fuel', key: 'steam.solidFuel', mj: 12 },
  { id: 'rocket_fuel', key: 'steam.rocketFuel', mj: 100 },
  { id: 'nuclear_fuel', key: 'steam.nuclearFuel', mj: 1210 },
]

// SVG layout constants
const SVG_W = 600
const SVG_H = 160

function calculateSteamSetup(targetMW: number) {
  // Steam engines needed (each produces 900 kW = 0.9 MW)
  const engines = Math.ceil((targetMW * 1000) / STEAM_ENGINE_OUTPUT_KW)

  // Boilers needed: each feeds 2 steam engines (60 steam/s output, 30 steam/s per engine)
  const boilers = Math.ceil(engines / 2)

  // Offshore pumps needed: each supplies 1200 water/s, each boiler needs 6 water/s
  const pumps = Math.ceil((boilers * BOILER_WATER_RATE) / OFFSHORE_PUMP_RATE)

  // Power the built engines can deliver, and the share of it the target uses
  const actualMW = (engines * STEAM_ENGINE_OUTPUT_KW) / 1000
  const utilization = (targetMW / actualMW) * 100

  // Water consumption
  const waterPerSec = boilers * BOILER_WATER_RATE

  return { engines, boilers, pumps, actualMW, utilization, waterPerSec }
}

export default function PowerSteam() {
  const { t } = useTranslation()
  const [targetMW, setTargetMW] = useState(36)
  const [fuelIndex, setFuelIndex] = useState(1) // default: coal

  const fuel = FUELS[fuelIndex]

  const { engines, boilers, pumps, actualMW, utilization, waterPerSec } = useMemo(
    () => calculateSteamSetup(targetMW),
    [targetMW]
  )

  // Boilers burn only what the steam demand requires: 1 MW = 1 MJ/s of fuel at 100% efficiency
  const totalFuelPerSec = targetMW / fuel.mj

  const solar = solarSetup(targetMW * 1000)
  const comparison = [
    {
      key: 'buildings',
      steam: [[pumps, 'steam.pumps'], [boilers, 'steam.boilers'], [engines, 'steam.engines']],
      solar: [[solar.panels, 'steam.panels'], [solar.accumulators, 'steam.accumulators']],
    },
    {
      key: 'area',
      steam: [[pumps * AREA.pump + boilers * AREA.boiler + engines * AREA.engine, 'steam.tiles']],
      solar: [[solar.panels * AREA.panel + solar.accumulators * AREA.accumulator, 'steam.tiles']],
    },
    { key: 'fuelPerMin', steam: [[+(totalFuelPerSec * 60).toFixed(1), fuel.key]], solar: [[0, '']] },
    // Burner pollution follows the energy actually used
    { key: 'pollution', steam: [[Math.round((targetMW / BOILER_MW) * BOILER_POLLUTION), 'steam.perMin']], solar: [[0, '']] },
  ] as { key: string; steam: [number, string][]; solar: [number, string][] }[]

  // Ratios for display
  const ratioStr = `${pumps} : ${boilers} : ${engines}`

  return (
    <div>
      {/* Target power slider */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('steam.targetPower')}:</label>
          <input
            type="range"
            min={1}
            max={1080}
            step={1}
            value={targetMW}
            onChange={(e) => setTargetMW(Number(e.target.value))}
          />
          <span style={{ fontSize: 13, color: 'var(--accent)', minWidth: 60, fontWeight: 700 }}>
            {targetMW} MW
          </span>
        </div>
      </div>

      {/* Fuel type selector */}
      <div className="controls-row">
        <div className="control-group">
          <label>{t('steam.fuelType')}:</label>
          {FUELS.map((f, i) => (
            <button
              key={f.id}
              className={`btn ${fuelIndex === i ? 'active' : ''}`}
              onClick={() => setFuelIndex(i)}
            >
              {t(f.key)}
            </button>
          ))}
        </div>
      </div>

      {/* SVG chain visualization */}
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        style={{ width: '100%', maxWidth: SVG_W, background: '#0d1117', borderRadius: 4, marginTop: 8 }}
      >
        {/* Pump box */}
        <rect x={30} y={50} width={120} height={60} rx={6} fill="#42a5f5" opacity={0.85} />
        <text x={90} y={74} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={700}>
          {t('steam.pumps')}
        </text>
        <text x={90} y={96} textAnchor="middle" fill="#fff" fontSize={22} fontWeight={700} fontFamily="monospace">
          {pumps}
        </text>

        {/* Arrow pump → boiler */}
        <line x1={150} y1={80} x2={200} y2={80} stroke="#ffffff60" strokeWidth={2} />
        <polygon points="198,74 210,80 198,86" fill="#ffffff60" />
        <text x={180} y={38} textAnchor="middle" fill="#ffffffa0" fontSize={11}>
          {waterPerSec} {t('steam.waterPerSec')}
        </text>

        {/* Boiler box */}
        <rect x={210} y={50} width={120} height={60} rx={6} fill="#ff8f00" opacity={0.85} />
        <text x={270} y={74} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={700}>
          {t('steam.boilers')}
        </text>
        <text x={270} y={96} textAnchor="middle" fill="#fff" fontSize={22} fontWeight={700} fontFamily="monospace">
          {boilers}
        </text>

        {/* Arrow boiler → engine */}
        <line x1={330} y1={80} x2={380} y2={80} stroke="#ffffff60" strokeWidth={2} />
        <polygon points="378,74 390,80 378,86" fill="#ffffff60" />
        <text x={360} y={38} textAnchor="middle" fill="#ffffffa0" fontSize={11}>
          {boilers * BOILER_STEAM_RATE} {t('steam.steamPerSec')}
        </text>

        {/* Engine box */}
        <rect x={390} y={50} width={140} height={60} rx={6} fill="#ffd54f" opacity={0.85} />
        <text x={460} y={74} textAnchor="middle" fill="#333" fontSize={13} fontWeight={700}>
          {t('steam.engines')}
        </text>
        <text x={460} y={96} textAnchor="middle" fill="#333" fontSize={22} fontWeight={700} fontFamily="monospace">
          {engines}
        </text>

        {/* Output arrow */}
        <line x1={530} y1={80} x2={570} y2={80} stroke="#4caf50" strokeWidth={2} />
        <polygon points="568,74 580,80 568,86" fill="#4caf50" />
        <text x={580} y={68} textAnchor="end" fill="#4caf50" fontSize={10} fontWeight={700}>
          {+actualMW.toFixed(1)} MW
        </text>

        {/* Fuel input arrow to boiler */}
        <line x1={270} y1={130} x2={270} y2={112} stroke="#ff572280" strokeWidth={1.5} />
        <polygon points="264,114 270,110 276,114" fill="#ff572280" />
        <text x={270} y={145} textAnchor="middle" fill="#ff5722" fontSize={10}>
          {totalFuelPerSec.toFixed(2)} {t(fuel.key)}/s
        </text>
      </svg>

      {/* Stat boxes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginTop: 12 }}>
        <Stat label={t('steam.targetPower')} value={`${targetMW} MW`} />
        <Stat label={t('steam.pumps')} value={`${pumps}`} color="#42a5f5" />
        <Stat label={t('steam.boilers')} value={`${boilers}`} color="#ff8f00" />
        <Stat label={t('steam.engines')} value={`${engines}`} color="#ffd54f" />
        <Stat label={t('steam.fuelPerSec')} value={`${totalFuelPerSec.toFixed(2)}/s`} sub={t(fuel.key)} />
        <Stat label={t('steam.ratio')} value={ratioStr} sub={`${t('steam.pumps')} : ${t('steam.boilers')} : ${t('steam.engines')}`} />
        <Stat
          label={t('steam.utilization')}
          value={`${utilization.toFixed(1)}%`}
          color={utilization >= 99.9 ? '#4caf50' : '#ff9800'}
        />
        <Stat label={t('steam.waterPerSec')} value={`${waterPerSec}/s`} />
      </div>

      {/* Steam vs solar for the same load */}
      <h4 style={{ marginTop: 20, fontSize: 14 }}>{t('steam.vsSolar')}: {targetMW} MW</h4>
      <div style={{ overflowX: 'auto', marginTop: 8 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              <th style={cellStyle} />
              <th style={{ ...cellStyle, color: '#ff8f00' }}>{t('steam.steam')}</th>
              <th style={{ ...cellStyle, color: '#ffc107' }}>{t('steam.solar')}</th>
            </tr>
          </thead>
          <tbody>
            {comparison.map(row => (
              <tr key={row.key}>
                <td style={{ ...cellStyle, color: 'var(--text-muted)' }}>{t(`steam.compare.${row.key}`)}</td>
                {[row.steam, row.solar].map((cells, i) => (
                  <td key={i} style={cellStyle}>
                    {cells.map(([value, unit]) => (
                      <div key={unit}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{value.toLocaleString()}</span>
                        {unit && ` ${t(unit)}`}
                      </div>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{t('steam.solarNote')}</p>
    </div>
  )
}

const cellStyle: React.CSSProperties = {
  textAlign: 'left',
  verticalAlign: 'top',
  padding: '8px 12px',
  borderBottom: '1px solid var(--border)',
}

function Stat({ label, value, color, sub }: { label: string; value: string; color?: string; sub?: string }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '10px 14px' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 18, color: color || 'var(--accent)', fontWeight: 700, fontFamily: 'monospace' }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}
