import { sectionLabel } from '@/lib/poll-rules'
import type { ClassRow } from '@/types'

interface Props {
  classes: ClassRow[]
  /** Selected class, or null for all of them. */
  value: number | null
  onChange: (value: number | null) => void
  count: (classId: number | null) => number | string
}

export default function SectionPicker({ classes, value, onChange, count }: Props) {
  const choices = [
    { id: null, label: 'All' },
    ...classes.map((item) => ({ id: item.id, label: `Section ${sectionLabel(item, classes)}` })),
  ]
  return (
    <div className="card flex flex-wrap gap-2">
      {choices.map(({ id, label }) => (
        <button
          key={id ?? 'all'}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            value === id ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
          }`}
        >
          {label} <span className="opacity-70">({count(id)})</span>
        </button>
      ))}
    </div>
  )
}
