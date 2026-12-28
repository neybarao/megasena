import { ArrowClockwise } from '@phosphor-icons/react'
import { useState } from 'react'
import { Balls, Extras } from '../components/Balls'
import type { Draw, Game } from '../lib/games'
import { label, shortDate } from '../lib/games'
import type { Results as ResultsState } from '../lib/useResults'

const PAGE = 20

export function Results({ game, results }: { game: Game; results: ResultsState }) {
  const [shown, setShown] = useState(PAGE)
  const { draws, busy, refresh } = results
  const latest = draws.at(-1)!
  const labels = (numbers: number[]) => numbers.map((number) => label(game, number))
  const older = draws.slice(0, -1).reverse()

  return (
    <>
      <section className="latest">
        <header>
          <div>
            <h1>Concurso {latest.n}</h1>
            <p className="muted">{shortDate(latest.d)}</p>
          </div>
          <button className="button button--quiet" type="button" onClick={refresh} disabled={busy}>
            <ArrowClockwise size={18} weight="bold" className={busy ? 'spin' : ''} /> {busy ? 'Buscando…' : 'Atualizar'}
          </button>
        </header>
        {latest.b2 && <h2 className="small-title">1º sorteio</h2>}
        <Balls key={latest.n} labels={labels(latest.b)} size="large" />
        {latest.b2 && <><h2 className="small-title">2º sorteio</h2><Balls labels={labels(latest.b2)} size="large" /></>}
        <Extras x={latest.x} t={latest.t} />
      </section>

      <section>
        <h2>Concursos anteriores</h2>
        <ol className="history">
          {older.slice(0, shown).map((draw) => <HistoryRow key={draw.n} game={game} draw={draw} />)}
        </ol>
        {shown < older.length && <button className="button button--wide" type="button" onClick={() => setShown(shown + PAGE)}>Mostrar mais</button>}
      </section>
    </>
  )
}

function HistoryRow({ game, draw }: { game: Game; draw: Draw }) {
  const line = (numbers: number[]) => numbers.map((number) => label(game, number)).join(' ')
  return (
    <li>
      <div><strong>{draw.n}</strong><span className="muted">{shortDate(draw.d)}</span></div>
      <div className="history__numbers">
        <span>{line(draw.b)}</span>
        {draw.b2 && <span>{line(draw.b2)}</span>}
        {(draw.t || draw.x) && <span className="muted">{draw.t ? `Trevos ${draw.t.join(' e ')}` : draw.x}</span>}
      </div>
    </li>
  )
}
