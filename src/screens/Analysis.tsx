import { useEffect, useMemo, useRef, useState } from 'react'
import type { Range } from '../lib/analysis'
import { allMetrics, cellStats, expectedFrequency, cloverStats, histogram, profile } from '../lib/analysis'
import type { Draw, Game } from '../lib/games'
import { label } from '../lib/games'

const decimal = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

const contests = (count: number) => `${count.toLocaleString('pt-BR')} ${count === 1 ? 'concurso' : 'concursos'}`

export function Analysis({ game, draws }: { game: Game; draws: Draw[] }) {
  const [measure, setMeasure] = useState<'frequency' | 'delay'>('frequency')
  const [picked, setPicked] = useState<number | null>(null)

  const data = useMemo(() => {
    const all = allMetrics(game, draws)
    return { stats: cellStats(game, draws), usual: profile(all), sums: histogram(all.map((item) => item.sum)), clovers: game.extra === 'trevos' ? cloverStats(draws) : [] }
  }, [draws, game])

  // Super Sete reads as on the ticket: columns side by side, digits going down.
  const cells = game.byColumn ? [...data.stats].sort((a, b) => a.value - b.value || a.cell - b.cell) : data.stats
  const values = data.stats.map((stat) => stat[measure])
  const low = Math.min(...values)
  const high = Math.max(...values)
  const current = data.stats.find((stat) => stat.cell === picked) ?? data.stats.reduce((best, stat) => (stat[measure] > best[measure] ? stat : best))
  const place = (cell: number) => (game.byColumn ? ` na coluna ${Math.floor(cell / 10) + 1}` : '')

  return (
    <>
      <header className="title">
        <h1>Análise</h1>
        <p className="muted">Todos os {contests(draws.length)} da {game.name}</p>
      </header>

      <section>
        <div className="toggle" data-side={measure === 'delay' ? 'right' : 'left'} role="group" aria-label="Medida">
          <button type="button" aria-pressed={measure === 'frequency'} onClick={() => { setMeasure('frequency'); setPicked(null) }}>{game.byColumn ? 'Mais sorteados' : 'Mais sorteadas'}</button>
          <button type="button" aria-pressed={measure === 'delay'} onClick={() => { setMeasure('delay'); setPicked(null) }}>{game.byColumn ? 'Mais atrasados' : 'Mais atrasadas'}</button>
        </div>
        <div className="heat" style={{ '--columns': game.grid } as React.CSSProperties}>
          {cells.map((stat) => (
            <button key={stat.cell} type="button" aria-pressed={stat.cell === current.cell} onClick={() => setPicked(stat.cell)}
              aria-label={`${label(game, stat.value)}${place(stat.cell)}: saiu ${stat.frequency} vezes, atraso ${stat.delay}`}
              style={{ '--heat': (stat[measure] - low) / (high - low || 1) } as React.CSSProperties}>
              {label(game, stat.value)}
            </button>
          ))}
        </div>
        <div className="card detail" aria-live="polite">
          <span key={current.cell} className="detail__number pop">{label(game, current.value)}</span>
          <p>
            <strong>Saiu {current.frequency.toLocaleString('pt-BR')} {current.frequency === 1 ? 'vez' : 'vezes'}</strong>{place(current.cell)}. Pelo acaso, o esperado é {decimal(expectedFrequency(game, draws.length))}.
            <br />
            <span className="muted">
              {current.delay === 0 ? 'Saiu no último concurso.' : `Não sai há ${contests(current.delay)}.`}
            </span>
          </p>
        </div>
      </section>

      <section>
        <h2>Como costuma ser um sorteio</h2>
        <dl className="card facts">
          <Fact name="Ímpares" range={data.usual.odd} />
          <Fact name="Soma" range={data.usual.sum} />
          <Fact name={game.byColumn ? 'Repetidos do concurso anterior' : 'Repetidas do concurso anterior'} range={data.usual.repeated} />
        </dl>
        <p className="muted">A faixa cobre os 80% centrais dos sorteios.</p>
      </section>

      <Bars title="Soma dos números" items={data.sums.map((bin) => ({ name: bin.from === bin.to ? String(bin.from) : `${bin.from} a ${bin.to}`, count: bin.count }))} />
      {data.clovers.length > 0 && <Bars title="Trevos" items={data.clovers} />}
    </>
  )
}

function Bars({ title, items }: { title: string; items: Array<{ name: string; count: number }> }) {
  const tallest = Math.max(...items.map((item) => item.count)) || 1
  const list = useRef<HTMLOListElement>(null)
  const [seen, setSeen] = useState(false)

  // The bars are below the fold, so they only grow when the person gets there.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setSeen(true) }, { threshold: 0.25 })
    observer.observe(list.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <section>
      <h2>{title}</h2>
      <div className="card">
        <ol ref={list} className={`bars${seen ? ' is-seen' : ''}`}>
          {items.map((item, index) => <li style={{ '--i': index } as React.CSSProperties} key={item.name}><span>{item.name}</span><i style={{ width: `${(item.count / tallest) * 100}%` }} /><strong>{item.count.toLocaleString('pt-BR')}</strong></li>)}
        </ol>
      </div>
    </section>
  )
}

function Fact({ name, range }: { name: string; range: Range }) {
  return <div><dt>{name}</dt><dd><strong>{decimal(range.mean)}</strong> em média<span className="muted">{range.low === range.high ? `quase sempre ${range.low}` : `de ${range.low} a ${range.high}`}</span></dd></div>
}
