import { useState, useRef, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { QUALITIES } from '../../data/quality'
import QualityButtons from '../../components/QualityButtons'

// One cell is one tile
const GRID = 32
const CELL = 14
const PAD = 6

type PoleType = 'small' | 'medium' | 'big' | 'substation'

interface Pole {
  type: PoleType
  /** Tile under the pole; for 2x2 poles the bottom right one */
  row: number
  col: number
}

// Factorio 2.1. Source: wube/factorio-data 2.1.28 (electric-pole prototypes)
// supply: distance from the centre, so a substation powers 18x18 tiles
const BASE_STATS: Record<PoleType, { wireReach: number; supply: number; size: 1 | 2; color: string }> = {
  small: { wireReach: 7.5, supply: 2.5, size: 1, color: '#e9a820' },
  medium: { wireReach: 9, supply: 3.5, size: 1, color: '#4080e0' },
  big: { wireReach: 32, supply: 2, size: 2, color: '#4caf50' },
  substation: { wireReach: 18, supply: 9, size: 2, color: '#9c27b0' },
}

/** A new pole is not wired automatically to more than 5 others */
const MAX_AUTO_WIRES = 5

function getStats(type: PoleType, quality: number) {
  const base = BASE_STATS[type]
  const { level } = QUALITIES[quality]
  // Per quality level: +2 tiles of wire reach, +1 tile of supply distance on every side
  return { ...base, wireReach: base.wireReach + 2 * level, supply: base.supply + level }
}

/** Centre in tiles: the middle of a tile for 1x1 poles, a tile corner for 2x2 poles */
function centre(p: Pole) {
  const offset = BASE_STATS[p.type].size === 1 ? 0.5 : 0
  return { x: p.col + offset, y: p.row + offset }
}

function occupies(p: Pole, row: number, col: number): boolean {
  const size = BASE_STATS[p.type].size
  return row <= p.row && row > p.row - size && col <= p.col && col > p.col - size
}

function getConnections(poles: Pole[], quality: number): [number, number][] {
  const candidates: { i: number; j: number; dist: number }[] = []
  for (let i = 0; i < poles.length; i++) {
    for (let j = i + 1; j < poles.length; j++) {
      const a = centre(poles[i]), b = centre(poles[j])
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      // The shorter reach of the two poles decides
      const reach = Math.min(getStats(poles[i].type, quality).wireReach, getStats(poles[j].type, quality).wireReach)
      if (dist <= reach) candidates.push({ i, j, dist })
    }
  }
  candidates.sort((a, b) => a.dist - b.dist)

  const wired = poles.map(() => new Set<number>())
  const connections: [number, number][] = []
  for (const { i, j } of candidates) {
    if (wired[i].size >= MAX_AUTO_WIRES || wired[j].size >= MAX_AUTO_WIRES) continue
    // Skip wires that would only close a triangle
    if ([...wired[i]].some(k => wired[j].has(k))) continue
    wired[i].add(j)
    wired[j].add(i)
    connections.push([i, j])
  }
  return connections
}

function getSuppliedCells(poles: Pole[], quality: number): Set<number> {
  const supplied = new Set<number>()
  for (const pole of poles) {
    const { supply } = getStats(pole.type, quality)
    const { x, y } = centre(pole)
    for (let r = Math.max(0, y - supply); r < Math.min(GRID, y + supply); r++) {
      for (let c = Math.max(0, x - supply); c < Math.min(GRID, x + supply); c++) {
        supplied.add(r * GRID + c)
      }
    }
  }
  return supplied
}

export default function ElectricNetwork() {
  const { t } = useTranslation()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [poles, setPoles] = useState<Pole[]>([
    { type: 'substation', row: 9, col: 9 },
    { type: 'substation', row: 9, col: 26 },
    { type: 'medium', row: 18, col: 13 },
    { type: 'small', row: 23, col: 7 },
    { type: 'small', row: 23, col: 13 },
    { type: 'big', row: 26, col: 26 },
  ])
  const [tool, setTool] = useState<PoleType>('medium')
  const [quality, setQuality] = useState(0)
  const [showReach, setShowReach] = useState(true)

  const cW = GRID * CELL + PAD * 2
  const cH = GRID * CELL + PAD * 2

  const connections = getConnections(poles, quality)
  const supplied = getSuppliedCells(poles, quality)

  const networkCount = (() => {
    const visited = new Set<number>()
    let count = 0
    for (let i = 0; i < poles.length; i++) {
      if (visited.has(i)) continue
      count++
      const queue = [i]
      while (queue.length) {
        const cur = queue.pop()!
        if (visited.has(cur)) continue
        visited.add(cur)
        for (const [a, b] of connections) {
          if (a === cur && !visited.has(b)) queue.push(b)
          if (b === cur && !visited.has(a)) queue.push(a)
        }
      }
    }
    return count
  })()

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#0d1117'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)

    // Supply area
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const px = PAD + c * CELL, py = PAD + r * CELL
        if (supplied.has(r * GRID + c)) {
          ctx.fillStyle = '#e9a82010'
          ctx.fillRect(px, py, CELL, CELL)
        }
        ctx.strokeStyle = '#ffffff06'
        ctx.lineWidth = 0.5
        ctx.strokeRect(px, py, CELL, CELL)
      }
    }

    // Wire reach radius circles
    if (showReach) {
      for (const pole of poles) {
        const stat = getStats(pole.type, quality)
        const { x, y } = centre(pole)
        const cx = PAD + x * CELL
        const cy = PAD + y * CELL
        const radiusPx = stat.wireReach * CELL

        // Wire reach (dashed circle)
        ctx.strokeStyle = stat.color + '25'
        ctx.lineWidth = 1
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      }
    }

    // Wire connections
    for (const [i, j] of connections) {
      const a = centre(poles[i]), b = centre(poles[j])
      ctx.strokeStyle = '#e0404080'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(PAD + a.x * CELL, PAD + a.y * CELL)
      ctx.lineTo(PAD + b.x * CELL, PAD + b.y * CELL)
      ctx.stroke()
    }

    // Poles
    for (const pole of poles) {
      const { size, color } = BASE_STATS[pole.type]
      const { x, y } = centre(pole)
      const half = (size * CELL) / 2 - 1
      const px = PAD + x * CELL, py = PAD + y * CELL
      ctx.fillStyle = color + '90'
      ctx.fillRect(px - half, py - half, half * 2, half * 2)
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.strokeRect(px - half, py - half, half * 2, half * 2)
      ctx.fillStyle = '#fff'
      ctx.font = `bold ${size === 1 ? 9 : 14}px monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(pole.type === 'substation' ? 'P' : pole.type[0].toUpperCase(), px, py + 1)
    }
  }, [poles, connections, supplied, quality, showReach])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (ctx) draw(ctx)
  }, [draw])

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    const scale = cW / rect.width
    const col = Math.floor(((e.clientX - rect.left) * scale - PAD) / CELL)
    const row = Math.floor(((e.clientY - rect.top) * scale - PAD) / CELL)
    if (col < 0 || col >= GRID || row < 0 || row >= GRID) return
    const existing = poles.findIndex(p => occupies(p, row, col))
    if (existing >= 0) {
      setPoles(prev => prev.filter((_, i) => i !== existing))
    } else {
      const size = BASE_STATS[tool].size
      const pole = { type: tool, row: Math.max(row, size - 1), col: Math.max(col, size - 1) }
      const blocked = Array.from({ length: size * size }, (_, i) => [pole.row - Math.floor(i / size), pole.col - (i % size)])
        .some(([r, c]) => poles.some(p => occupies(p, r, c)))
      if (!blocked) setPoles(prev => [...prev, pole])
    }
  }

  // Stats table for current quality
  const statsForQuality = (['small', 'medium', 'big', 'substation'] as PoleType[]).map(pt => ({
    type: pt,
    ...getStats(pt, quality),
  }))

  return (
    <div>
      <div className="controls-row">
        <div className="control-group">
          <label>{t('electric.place')}:</label>
          {(['small', 'medium', 'big', 'substation'] as PoleType[]).map(pt => (
            <button key={pt} className={`btn ${tool === pt ? 'active' : ''}`}
              style={tool === pt ? { borderColor: BASE_STATS[pt].color, color: BASE_STATS[pt].color } : {}}
              onClick={() => setTool(pt)}>
              {t(`electric.${pt}`)}
            </button>
          ))}
        </div>
        <button className="btn" onClick={() => setPoles([])}>{t('controls.reset')}</button>
      </div>

      <div className="controls-row">
        <QualityButtons label={t('electric.quality')} value={quality} onChange={setQuality} />
        <div className="control-group">
          <label>
            <input type="checkbox" checked={showReach} onChange={e => setShowReach(e.target.checked)} />
            {' '}{t('electric.showReach')}
          </label>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, marginTop: 8, flexWrap: 'wrap' }}>
        <canvas ref={canvasRef} width={cW} height={cH} onClick={handleClick}
          style={{ display: 'block', borderRadius: 4, cursor: 'crosshair', maxWidth: '100%' }} />
        <div style={{ flex: 1, minWidth: 180, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Stat label={t('electric.poles')} value={`${poles.length}`} />
          <Stat label={t('electric.networks')} value={`${networkCount}`} color={networkCount > 1 ? '#ff9800' : '#4caf50'} />
          <Stat label={t('electric.coverage')} value={`${(supplied.size / (GRID * GRID) * 100).toFixed(1)}%`} color="#e9a820" />
          <Stat label={t('electric.connections')} value={`${connections.length}`} />

          {/* Pole stats table for current quality */}
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 10px', fontSize: 10 }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: 4, fontWeight: 600 }}>{t('electric.statsAt')} {t(`electric.q.${QUALITIES[quality].id}`)}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ color: 'var(--text-muted)' }}>
                  <th style={{ textAlign: 'left', padding: '2px 4px' }}>{t('electric.type')}</th>
                  <th style={{ textAlign: 'right', padding: '2px 4px' }}>{t('electric.reach')}</th>
                  <th style={{ textAlign: 'right', padding: '2px 4px' }}>{t('electric.area')}</th>
                </tr>
              </thead>
              <tbody>
                {statsForQuality.map(s => (
                  <tr key={s.type}>
                    <td style={{ padding: '2px 4px', color: s.color }}>{t(`electric.${s.type}`)}</td>
                    <td style={{ padding: '2px 4px', textAlign: 'right', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{s.wireReach.toFixed(1)}</td>
                    <td style={{ padding: '2px 4px', textAlign: 'right', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{s.supply * 2}×{s.supply * 2}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 12px' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ fontSize: 16, color: color || 'var(--accent)', fontWeight: 700, fontFamily: 'monospace' }}>{value}</div>
    </div>
  )
}
