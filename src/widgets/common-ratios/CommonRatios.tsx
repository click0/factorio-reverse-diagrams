import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CHAINS, SCIENCE_CHAINS, TIERS, solveChain, wholeRatio, type Chain } from './ratiosEngine'

const formatCount = (c: number) => (Math.abs(c - Math.round(c)) < 1e-6 ? `${Math.round(c)}` : c.toFixed(2))

export default function CommonRatios() {
  const { t } = useTranslation()
  const [tierIdx, setTierIdx] = useState(1) // default: Assembler 2
  const [prodModules, setProdModules] = useState(false)
  const [productMachines, setProductMachines] = useState(6)
  const [packsPerMin, setPacksPerMin] = useState(60)

  const tier = TIERS[tierIdx]

  return (
    <div>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('ratios.tier')}:</label>
          {TIERS.map((a, i) => (
            <button key={a.id} className={`btn ${tierIdx === i ? 'active' : ''}`} onClick={() => setTierIdx(i)}>
              {t(`ratios.machine.${a.id}`)}
            </button>
          ))}
        </div>
        <div className="control-group">
          <label>
            <input type="checkbox" checked={prodModules} onChange={(e) => setProdModules(e.target.checked)} />
            {' '}{t('ratios.prodModules')}
          </label>
        </div>
      </div>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('ratios.productMachines')}:</label>
          <input type="range" min={1} max={60} value={productMachines}
            onChange={(e) => setProductMachines(Number(e.target.value))} />
          <span style={{ fontSize: 13, color: 'var(--accent)', minWidth: 30, fontWeight: 700 }}>{productMachines}</span>
        </div>
      </div>

      <ChainTable chains={CHAINS} solve={chain => solveChain(chain, tier, prodModules, productMachines)} />

      <h4 style={{ marginTop: 24, fontSize: 14 }}>{t('ratios.scienceTitle')}</h4>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('ratios.packsPerMin')}:</label>
          <input type="range" min={1} max={300} value={packsPerMin}
            onChange={(e) => setPacksPerMin(Number(e.target.value))} />
          <span style={{ fontSize: 13, color: 'var(--accent)', minWidth: 30, fontWeight: 700 }}>{packsPerMin}</span>
        </div>
      </div>
      <ChainTable chains={SCIENCE_CHAINS} solve={chain =>
        solveChain(chain, tier, prodModules, packsPerMin / solveChain(chain, tier, prodModules, 1).outputPerMin)} />

      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>{t('ratios.note')}</p>
    </div>
  )
}

function ChainTable({ chains, solve }: { chains: Chain[]; solve: (chain: Chain) => ReturnType<typeof solveChain> }) {
  const { t } = useTranslation()
  return (
    <div style={{ marginTop: 16, overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr>
            <th style={thStyle}>{t('ratios.recipe')}</th>
            <th style={thStyle}>{t('ratios.machines')}</th>
            <th style={thStyle}>{t('ratios.ratio')}</th>
            <th style={thStyle}>{t('ratios.output')}</th>
          </tr>
        </thead>
        <tbody>
          {chains.map(chain => {
            const { machines, outputPerMin } = solve(chain)
            const counts = machines.map(m => m.count)
            const ratio = wholeRatio(counts)
            return (
              <tr key={chain.product} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ ...tdStyle, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {t(`ratios.${chain.product}`)}
                </td>
                <td style={tdStyle}>
                  {machines.map(m => (
                    <div key={m.item} style={{ fontSize: 12, lineHeight: 1.6 }}>
                      <span style={{ fontFamily: 'monospace', color: 'var(--accent)', fontWeight: 700 }}>
                        {formatCount(m.count)}
                      </span>
                      {' '}{t(`ratios.${m.item}`)}
                      <span style={{ color: 'var(--text-muted)' }}> · {t(`ratios.machine.${m.machine}`)}</span>
                    </div>
                  ))}
                </td>
                <td style={{ ...tdStyle, fontFamily: 'monospace', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                  {ratio ? ratio.join(' : ') : `≈ ${counts.map(c => (c / counts[0]).toFixed(2)).join(' : ')}`}
                </td>
                <td style={{ ...tdStyle, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                  {outputPerMin.toFixed(1)}{t('ratios.perMin')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 12px',
  fontSize: 11,
  color: 'var(--text-muted)',
  borderBottom: '2px solid var(--border)',
  fontWeight: 600,
}

const tdStyle: React.CSSProperties = { padding: '8px 12px', verticalAlign: 'top' }
