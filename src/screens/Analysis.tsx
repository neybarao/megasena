import { useMemo, useState } from 'react'
import { WindowControl } from '../components/WindowControl'
import type { Range, WindowSize } from '../lib/analysis'
import { cellStats, expectedFrequency, extraStats, histogram, profile, selectWindow, windowMetrics } from '../lib/analysis'
import type { Draw, Game } from '../lib/games'
import { label } from '../lib/games'

const decimal = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const contests = (count: number) => (count === 1 ? '1 concurso' : `${count.toLocaleString('pt-BR')} concursos`)

export function Analysis({ game, draws, window, onWindow }: { game: Game; draws: Draw[]; window: WindowSize; onWindow: (value: WindowSize) => void }) {
  const [measure, setMeasure] = useState<'frequency' | 'delay'>('frequency')
  const [picked, setPicked] = useState<number | null>(null)

  const data = useMemo(() => {
    const selected = selectWindow(draws, window)
    const all = windowMetrics(game, selected)
    return { size: selected.length, stats: cellStats(game, selected), usual: profile(all), sums: histogram(all.map((item) => item.sum)), extras: extraStats(game, selected) }
  }, [draws, game, window])

  // Super Sete reads better as on the ticket: columns side by side, digits going down.
  const cells = game.byColumn ? [...data.stats].sort((a, b) => a.value - b.value || a.cell - b.cell) : data.stats
  const values = data.stats.map((stat) => stat[measure])
  const low = Math.min(...values)
  const high = Math.max(...values)
  const current = data.stats.find((stat) => stat.cell === picked) ?? data.stats.reduce((best, stat) => (stat[measure] > best[measure] ? stat : best))
  const tallest = Math.max(...data.sums.map((bin) => bin.count))
  const unit = game.byColumn ? 'Número' : 'Dezena'
  const name = (cell: number, value: number) => `${label(game, value)}${game.byColumn ? ` na coluna ${Math.floor(cell / 10) + 1}` : ''}`

  return (
    <>
      <header className="title">
        <h1>Análise</h1>
        <p className="muted">{contests(data.size)} da {game.name}</p>
      </header>
      <WindowControl value={window} onChange={onWindow} />

      <section>
        <div className="toggle" role="group" aria-label="Medida">
          <button type="button" aria-pressed={measure === 'frequency'} onClick={() => { setMeasure('frequency'); setPicked(null) }}>Mais sorteadas</button>
          <button type="button" aria-pressed={measure === 'delay'} onClick={() => { setMeasure('delay'); setPicked(null) }}>Mais atrasadas</button>
        </div>
        <div className="heat" style={{ '--columns': game.grid } as React.CSSProperties}>
          {cells.map((stat) => (
            <button key={stat.cell} type="button" aria-pressed={stat.cell === current.cell} onClick={() => setPicked(stat.cell)}
              aria-label={`${unit} ${name(stat.cell, stat.value)}: saiu ${stat.frequency} vezes, atraso ${stat.delay}`}
              style={{ '--heat': (stat[measure] - low) / (high - low || 1) } as React.CSSProperties}>
              {label(game, stat.value)}
            </button>
          ))}
        </div>
        <div className="card detail" aria-live="polite">
          <span className="detail__number">{label(game, current.value)}</span>
          <p>
            <strong>Saiu {current.frequency.toLocaleString('pt-BR')} {current.frequency === 1 ? 'vez' : 'vezes'}</strong>
            {game.byColumn && ` na coluna ${Math.floor(current.cell / 10) + 1}`}. Pelo acaso, o esperado é {decimal(expectedFrequency(game, data.size))}.
            <br />
            <span className="muted">
              {current.frequency === 0 ? 'Não saiu neste período.' : current.delay === 0 ? 'Saiu no último concurso.' : `Não sai há ${contests(current.delay)}.`}
            </span>
          </p>
        </div>
      </section>

      <section>
        <h2>Como costuma ser um sorteio</h2>
        <dl className="card facts">
          <Fact name="Ímpares" range={data.usual.odd} />
          <Fact name="Soma" range={data.usual.sum} />
          <Fact name="Repetidas do concurso anterior" range={data.usual.repeated} />
        </dl>
        <p className="muted">A faixa cobre os 80% centrais dos sorteios do período.</p>
      </section>

      <section>
        <h2>Soma dos números</h2>
        <div className="card">
          <ol className="bars">
            {data.sums.map((bin) => (
              <li key={bin.from}>
                <span>{bin.from === bin.to ? bin.from : `${bin.from} a ${bin.to}`}</span>
                <i style={{ width: `${(bin.count / tallest) * 100}%` }} />
                <strong>{bin.count.toLocaleString('pt-BR')}</strong>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {data.extras.length > 0 && (
        <section>
          <h2>{game.extra === 'mes' ? 'Mês da Sorte' : 'Trevos'}</h2>
          <div className="card">
            <ol className="bars">
              {data.extras.map((item) => (
                <li key={item.name}><span>{item.name}</span><i style={{ width: `${(item.count / (data.extras[0].count || 1)) * 100}%` }} /><strong>{item.count.toLocaleString('pt-BR')}</strong></li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </>
  )
}

function Fact({ name, range }: { name: string; range: Range }) {
  return <div><dt>{name}</dt><dd><strong>{decimal(range.mean)}</strong> em média<span className="muted">{range.low === range.high ? `quase sempre ${range.low}` : `de ${range.low} a ${range.high}`}</span></dd></div>
}
