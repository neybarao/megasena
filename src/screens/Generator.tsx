import { ArrowClockwise, Check, Copy, Minus, Plus } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { Balls, Extras } from '../components/Balls'
import type { Bet } from '../lib/generator'
import { betText, generateBets, loadBets, saveBets } from '../lib/generator'
import type { Draw, Game } from '../lib/games'
import { label } from '../lib/games'

const MAX_BETS = 10

export function Generator({ game, draws }: { game: Game; draws: Draw[] }) {
  const [bets, setBets] = useState<Bet[]>(() => loadBets(game) ?? generateBets(game, draws, 5))
  const [copied, setCopied] = useState<number | 'all' | 'error' | null>(null)

  useEffect(() => saveBets(game, bets), [game, bets])

  function change(next: Bet[]) {
    setCopied(null)
    setBets(next)
  }

  function addOne() {
    const current = new Set(bets.map((bet) => bet.numbers.join()))
    const fresh = generateBets(game, draws, MAX_BETS).find((bet) => !current.has(bet.numbers.join()))
    if (fresh) change([...bets, fresh])
  }

  async function copy(items: Bet[], id: number | 'all') {
    try {
      await navigator.clipboard.writeText(items.map((bet) => betText(game, bet)).join('\n'))
      setCopied(id)
    } catch {
      setCopied('error')
    }
  }

  return (
    <>
      <header className="title">
        <h1>Gerar jogos</h1>
        <p className="muted">{game.byColumn ? 'Um número por coluna' : `${game.pick} números por jogo`}, com base em todos os concursos.</p>
      </header>

      <div className="quantity">
        <span>Quantidade</span>
        <div className="stepper">
          <button type="button" aria-label="Menos um jogo" disabled={bets.length === 1} onClick={() => change(bets.slice(0, -1))}><Minus size={18} weight="bold" /></button>
          <output aria-live="polite">{bets.length}</output>
          <button type="button" aria-label="Mais um jogo" disabled={bets.length === MAX_BETS} onClick={addOne}><Plus size={18} weight="bold" /></button>
        </div>
      </div>

      <ol className="card bets">
        {bets.map((bet, index) => (
          <li key={betText(game, bet)} style={{ '--row': index } as React.CSSProperties}>
            <div><Balls labels={bet.numbers.map((number) => label(game, number))} /><Extras t={bet.t} /></div>
            <button className="icon-button" type="button" onClick={() => void copy([bet], index)} aria-label={`Copiar jogo ${index + 1}`}>
              {copied === index ? <Check className="pop" size={20} weight="bold" /> : <Copy size={20} />}
            </button>
          </li>
        ))}
      </ol>
      <p className="muted">
        Os jogos seguem o padrão dos sorteios passados, mas toda combinação tem a mesma chance de sair.
        {game.extra === 'time' && ' O Time do Coração também é sorteado, sem relação com o desempenho em campo. Marque o que preferir.'}
      </p>

      <div className="actions">
        <p className={copied === 'error' ? 'message' : 'sr-only'} role="status">
          {copied === 'error' ? 'Não foi possível copiar neste navegador.' : copied === 'all' ? 'Jogos copiados' : copied !== null ? `Jogo ${copied + 1} copiado` : ''}
        </p>
        <button className="button" type="button" onClick={() => void copy(bets, 'all')}>
          {copied === 'all' ? <Check className="pop" size={20} weight="bold" /> : <Copy size={20} />} {copied === 'all' ? 'Copiados' : 'Copiar todos'}
        </button>
        <button className="button button--primary" type="button" onClick={() => change(generateBets(game, draws, bets.length))}><ArrowClockwise size={20} weight="bold" /> Gerar outros</button>
      </div>
    </>
  )
}
