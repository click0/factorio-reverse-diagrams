export type Point = [x: number, y: number]

const DOT_GAP = 12 // px between items on a full belt
const SPEED = 45 // px/s

/** Items on a belt: the fuller the belt, the denser the dots */
export default function FlowDots({ points, flow, color, animate, size = 5 }: {
  points: Point[]
  flow: number
  color: string
  animate: boolean
  size?: number
}) {
  if (flow < 0.005) return null
  const gap = DOT_GAP / flow
  return (
    <polyline points={points.map(p => p.join(',')).join(' ')} fill="none" stroke={color}
      strokeWidth={size} strokeLinecap="round" strokeDasharray={`0.01 ${gap}`}>
      {animate && (
        <animate key={gap} attributeName="stroke-dashoffset" from={gap + 0.01} to={0}
          dur={`${gap / SPEED}s`} repeatCount="indefinite" />
      )}
    </polyline>
  )
}
