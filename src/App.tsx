import { ChartBar, ListNumbers, Sparkle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { GamePicker } from './components/GamePicker'
import { PullToRefresh } from './components/PullToRefresh'
import type { Game } from './lib/games'
import { findGame, GAMES } from './lib/games'
import { useResults } from './lib/useResults'
import { Analysis } from './screens/Analysis'
import { Generator } from './screens/Generator'
import { Results } from './screens/Results'

const TABS = [
  { id: 'resultados', label: 'Resultados', icon: ListNumbers },
  { id: 'analise', label: 'Análise', icon: ChartBar },
  { id: 'gerar', label: 'Gerar', icon: Sparkle },
] as const
type Tab = (typeof TABS)[number]['id']

const LAST_GAME = 'loterias-ultima'

function lastGame(): Game {
  try { return findGame(localStorage.getItem(LAST_GAME) ?? '') ?? GAMES[0] } catch { return GAMES[0] }
}

// The address keeps the game and the tab, so the back button works: #/quina/analise
function readRoute(): { game: Game; tab: Tab } {
  const [, id, tab] = window.location.hash.split('/')
  return { game: findGame(id) ?? lastGame(), tab: TABS.find((item) => item.id === tab)?.id ?? 'resultados' }
}

// 1 when moving to a tab on the right, -1 to the left, 0 when the game changes.
function directionTo(from: { game: Game; tab: Tab }, to: { game: Game; tab: Tab }): number {
  const position = (tab: Tab) => TABS.findIndex((item) => item.id === tab)
  return from.game === to.game ? Math.sign(position(to.tab) - position(from.tab)) : 0
}

const href = (game: Game, tab: Tab) => `#/${game.id}/${tab}`

export default function App() {
  const [{ game, tab, direction }, setRoute] = useState(() => ({ ...readRoute(), direction: 0 }))

  useEffect(() => {
    const onChange = () => {
      const next = readRoute()
      setRoute((current) => ({ ...next, direction: directionTo(current, next) }))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  useEffect(() => {
    document.title = `${game.name} | Loterias`
    try { localStorage.setItem(LAST_GAME, game.id) } catch { /* The address still has the game. */ }
  }, [game])

  return (
    <div className="app" style={{ '--game': game.color } as React.CSSProperties}>
      <header className="topbar"><GamePicker game={game} onChange={(next) => { window.location.hash = href(next, tab) }} /></header>
      <main><GameScreen key={game.id} game={game} tab={tab} direction={direction} /></main>
      <nav className="tabs" aria-label="Principal">
        <div className="tabs__row" style={{ '--tab': TABS.findIndex((item) => item.id === tab) } as React.CSSProperties}>
          <i className="tabs__pill" />
          {TABS.map(({ id, label, icon: Icon }) => (
            <a key={id} href={href(game, id)} aria-current={id === tab ? 'page' : undefined}><span><Icon size={22} weight={id === tab ? 'fill' : 'regular'} /></span>{label}</a>
          ))}
        </div>
      </nav>
    </div>
  )
}

function GameScreen({ game, tab, direction }: { game: Game; tab: Tab; direction: number }) {
  const results = useResults(game)

  if (!results.draws.length) {
    return (
      <div className="empty" role="status">
        {results.failed ? (
          <>
            <h1>Não consegui baixar os resultados</h1>
            <p className="muted">Confira sua internet. Se ela estiver funcionando, o site da CAIXA pode estar fora do ar.</p>
            <button className="button button--primary" type="button" onClick={results.refresh}>Tentar de novo</button>
          </>
        ) : (
          <>
            <div className="loader"><i /><i /><i /></div>
            <h1>Baixando os resultados</h1>
            <p className="muted">Na primeira vez, o histórico completo da {game.name} vem da CAIXA e fica salvo neste aparelho.</p>
          </>
        )}
      </div>
    )
  }
  return (
    <PullToRefresh refreshing={results.busy} onRefresh={results.refresh}>
      <div className="screen">
        <p className={results.failed ? 'message' : 'sr-only'} role="status">
          {results.failed ? `Não consegui buscar resultados novos. Mostrando até o concurso ${results.draws.at(-1)!.n}.` : results.busy ? 'Buscando resultados novos' : 'Resultados em dia'}
        </p>
        <div key={tab} className="pane" style={{ '--direction': direction } as React.CSSProperties}>
          {tab === 'resultados' && <Results game={game} results={results} />}
          {tab === 'analise' && <Analysis game={game} draws={results.draws} />}
          {tab === 'gerar' && <Generator game={game} draws={results.draws} />}
        </div>
      </div>
    </PullToRefresh>
  )
}
