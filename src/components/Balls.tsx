import type { Game } from '../lib/games'
import { label } from '../lib/games'

/** Numbers of a draw or bet. In Super Sete each position is a column of the ticket. */
export function Balls({ game, numbers, size = 'medium' }: { game: Game; numbers: number[]; size?: 'large' | 'medium' }) {
  const rows = numbers.length > 20 ? ' balls--ten' : numbers.length >= 10 ? ' balls--five' : ''
  return (
    <ol className={`balls balls--${size}${rows}`}>
      {numbers.map((number, index) => <li key={game.byColumn ? index : number}>{label(game, number)}</li>)}
    </ol>
  )
}

export function Extras({ x, t }: { x?: string; t?: number[] }) {
  if (!x && !t) return null
  return <p className="extras">{t ? <>Trevos <strong>{t.join(' e ')}</strong></> : <strong>{x}</strong>}</p>
}
