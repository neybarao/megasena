import { allCells, allMetrics, cellStats, metrics, previousCells, profile, toCells } from './analysis'
import type { Draw, Game, GameId } from './games'
import { isValidNumbers, label, MAX_CLOVER } from './games'

export type Bet = { numbers: number[]; t?: number[] }

const ENOUGH = 400
const MAX_TRIES = 8000

function sample<T>(items: T[], count: number, random: () => number): T[] {
  const pool = [...items]
  for (let index = 0; index < count; index += 1) {
    const target = index + Math.floor(random() * (pool.length - index))
    ;[pool[index], pool[target]] = [pool[target], pool[index]]
  }
  return pool.slice(0, count)
}

function randomNumbers(game: Game, cells: number[], random: () => number): number[] {
  if (game.byColumn) return Array.from({ length: game.pick }, () => Math.floor(random() * 10))
  return sample(cells, game.pick, random).sort((a, b) => a - b)
}

/** Centres on zero so that frequency and delay weigh the same in every game. */
function standardize(values: number[]): number[] {
  const mean = values.reduce((total, value) => total + value, 0) / values.length
  const deviation = Math.sqrt(values.reduce((total, value) => total + (value - mean) ** 2, 0) / values.length) || 1
  return values.map((value) => (value - mean) / deviation)
}

export function generateBets(game: Game, draws: Draw[], count: number, random: () => number = Math.random): Bet[] {
  const cells = allCells(game)
  const stats = cellStats(game, draws)
  const frequency = standardize(stats.map((stat) => stat.frequency))
  const delay = standardize(stats.map((stat) => stat.delay))
  const weight = new Map(stats.map((stat, index) => [stat.cell, frequency[index] + delay[index] * 0.7]))
  const usual = profile(allMetrics(game, draws))
  const previous = previousCells(game, draws.at(-1))
  // In Lotomania and Timemania a bet has more numbers than a draw, so totals are scaled and the rest does not apply.
  const scale = game.pick / game.drawn
  const inside = (value: number, { low, high }: { low: number; high: number }) => value >= low * scale && value <= high * scale

  const candidates = new Map<string, { numbers: number[]; score: number }>()
  for (let tries = 0; tries < MAX_TRIES && candidates.size < ENOUGH; tries += 1) {
    const numbers = randomNumbers(game, cells, random)
    const found = metrics(game, numbers, previous)
    if (!inside(found.odd, usual.odd) || !inside(found.sum, usual.sum)) continue
    if (scale === 1 && (!inside(found.repeated, usual.repeated) || found.run > usual.run.high)) continue
    candidates.set(numbers.join(' '), { numbers, score: toCells(game, numbers).reduce((total, cell) => total + weight.get(cell)!, 0) })
  }

  // Among the best quarter, in random order, prefer the games that share the fewest numbers with those already chosen.
  const ranked = [...candidates.values()].sort((a, b) => b.score - a.score)
  const best = ranked.slice(0, Math.max(count * 2, Math.ceil(ranked.length / 4)))
  const pool = sample(best, best.length, random)
  const chosen = pool.splice(0, 1).map((item) => item.numbers)
  while (chosen.length < count && pool.length) {
    const sets = chosen.map((numbers) => new Set(toCells(game, numbers)))
    const overlap = pool.map(({ numbers }) => sets.reduce((total, set) => total + toCells(game, numbers).filter((cell) => set.has(cell)).length ** 2, 0))
    chosen.push(pool.splice(overlap.indexOf(Math.min(...overlap)), 1)[0].numbers)
  }

  return chosen.map((numbers) => ({
    numbers,
    ...(game.extra === 'trevos' ? { t: sample(Array.from({ length: MAX_CLOVER }, (_, index) => index + 1), 2, random).sort((a, b) => a - b) } : {}),
  }))
}

// The last games of each lottery stay until the person generates others.
const memory = new Map<GameId, string>()
const key = (game: Game) => `loterias-jogos-${game.id}`

export function saveBets(game: Game, bets: Bet[]): void {
  const raw = JSON.stringify(bets)
  memory.set(game.id, raw)
  try { localStorage.setItem(key(game), raw) } catch { /* Memory still covers this visit. */ }
}

export function loadBets(game: Game): Bet[] | null {
  let raw = memory.get(game.id) ?? null
  try { raw = localStorage.getItem(key(game)) ?? raw } catch { /* Use the copy in memory. */ }
  try {
    const bets = JSON.parse(raw ?? 'null') as Bet[] | null
    return bets?.length && bets.every((bet) => isValidNumbers(game, bet.numbers, game.pick)) ? bets : null
  } catch {
    return null
  }
}

export function betText(game: Game, bet: Bet): string {
  const numbers = bet.numbers.map((number) => label(game, number)).join(' ')
  return numbers + (bet.t ? ` | Trevos ${bet.t.join(' ')}` : '')
}
