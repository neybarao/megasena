import type { WindowSize } from '../lib/analysis'
import { WINDOWS } from '../lib/analysis'

export function WindowControl({ value, onChange }: { value: WindowSize; onChange: (value: WindowSize) => void }) {
  return (
    <div className="segmented" role="group" aria-label="Concursos analisados">
      {WINDOWS.map((option) => (
        <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)}>
          {option === 'all' ? 'Todos' : option}
        </button>
      ))}
    </div>
  )
}
