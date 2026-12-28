import { ArrowClockwise, Check, Copy, Minus, Plus } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { Balls, Extras } from '../components/Balls'
import { WindowControl } from '../components/WindowControl'
import type { WindowSize } from '../lib/analysis'
import type { Batch, Bet } from '../lib/generator'
import { betText, createBatch, loadBatch, saveBatch } from '../lib/generator'
import type { Draw, Game } from '../lib/games'

const MAX_BETS = 10

export function Generator({ game, draws }: { game: Game; draws: Draw[] }) {
  const [batch, setBatch] = useState<Batch>(() => loadBatch(game) ?? createBatch(game, draws, 100, 5))
  const [copied, setCopied] = useState<number | 'all' | 'error' | null>(null)
  const { bets, window } = batch

  useEffect(() => saveBatch(game, batch), [game, batch])

  function generate(size: WindowSize, count: number) {
    setCopied(null)
    setBatch(createBatch(game, draws, size, count))
  }

  function resize(count: number) {
    setCopied(null)
    setBatch({ window, bets: count < bets.length ? bets.slice(0, count) : [...bets, ...createBatch(game, draws, window, count - bets.length).bets] })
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
        <p className="muted">{game.byColumn ? 'Um número por coluna' : `${game.pick} números por jogo`}, com base nos concursos passados.</p>
      </header>

      <div className="options">
        <div>
          <span className="option-label">Concursos analisados</span>
          <WindowControl value={window} onChange={(value) => generate(value, bets.length)} />
        </div>
        <div>
          <span className="option-label">Quantidade de jogos</span>
          <div className="stepper">
            <button type="button" aria-label="Menos um jogo" disabled={bets.length === 1} onClick={() => resize(bets.length - 1)}><Minus size={18} weight="bold" /></button>
            <output aria-live="polite">{bets.length}</output>
            <button type="button" aria-label="Mais um jogo" disabled={bets.length === MAX_BETS} onClick={() => resize(bets.length + 1)}><Plus size={18} weight="bold" /></button>
          </div>
        </div>
      </div>

      <ol className="card bets">
        {bets.map((bet, index) => (
          <li key={betText(game, bet)}>
            <div><Balls game={game} numbers={bet.numbers} /><Extras x={bet.x} t={bet.t} /></div>
            <button className="icon-button" type="button" onClick={() => void copy([bet], index)} aria-label={`Copiar jogo ${index + 1}`}>
              {copied === index ? <Check size={20} weight="bold" /> : <Copy size={20} />}
            </button>
          </li>
        ))}
      </ol>
      <p className="muted">
        Os jogos seguem o padrão dos sorteios passados, mas toda combinação tem a mesma chance de sair.
        {game.extra === 'time' && ' O Time do Coração fica à sua escolha.'}
      </p>

      <div className="actions">
        <p className={copied === 'error' ? 'message' : 'sr-only'} role="status">
          {copied === 'error' ? 'Não foi possível copiar neste navegador.' : copied === 'all' ? 'Jogos copiados' : copied !== null ? `Jogo ${copied + 1} copiado` : ''}
        </p>
        <button className="button" type="button" onClick={() => void copy(bets, 'all')}>
          {copied === 'all' ? <Check size={20} weight="bold" /> : <Copy size={20} />} {copied === 'all' ? 'Copiados' : 'Copiar todos'}
        </button>
        <button className="button button--primary" type="button" onClick={() => generate(window, bets.length)}><ArrowClockwise size={20} weight="bold" /> Gerar outros</button>
      </div>
    </>
  )
}
