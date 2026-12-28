import { WarningCircle } from '@phosphor-icons/react'
import { daysSinceDraw, formatDrawDate, STALE_AFTER_DAYS } from '../analysis/statistics'
import type { Metadata } from '../analysis/types'

export function StaleNotice({ metadata }: { metadata: Metadata }) {
  const days = daysSinceDraw(metadata.latestDrawDate)
  if (days <= STALE_AFTER_DAYS) return null
  return (
    <div className="notice notice--stale" role="status">
      <WarningCircle size={20} />
      <p>
        Os resultados deste app vão até o concurso {metadata.latestContest}, de {formatDrawDate(metadata.latestDrawDate)}, há {days} dias.
        Pode haver concursos mais novos. <a href={metadata.source} target="_blank" rel="noreferrer">Ver na CAIXA</a>
      </p>
    </div>
  )
}
