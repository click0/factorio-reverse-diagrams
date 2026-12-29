import { useTranslation } from 'react-i18next'
import { QUALITIES } from '../data/quality'

interface Props {
  label: string
  value: number
  onChange: (index: number) => void
}

export default function QualityButtons({ label, value, onChange }: Props) {
  const { t } = useTranslation()
  return (
    <div className="control-group">
      <label>{label}:</label>
      {QUALITIES.map((q, i) => (
        <button key={q.id} className={`btn ${value === i ? 'active' : ''}`}
          style={value === i ? { background: q.color, borderColor: q.color, color: '#0d1117' } : {}}
          onClick={() => onChange(i)}>
          {t(`electric.q.${q.id}`)}
        </button>
      ))}
    </div>
  )
}
