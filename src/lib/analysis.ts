import type { Draw, Game } from './games'
import { MAX_CLOVER, MONTHS } from './games'

export type WindowSize = 50 | 100 | 500 | 'all'
export const WINDOWS: WindowSize[] = [50, 100, 500, 'all']

export type CellStat = { cell: number; value: number; frequency: number; delay: number }

/** Every playable cell of the ticket. In Super Sete a cell is a digit in a column: column * 10 + digit. */
export function allCells(game: Game): number[] {
  return Array.from({ length: game.byColumn ? 70 : game.max - game.min + 1 }, (_, index) => index + game.min)
}

export const toCells = (game: Game, numbers: number[]) => (game.byColumn ? numbers.map((digit, column) => column * 10 + digit) : numbers)
export const cellValue = (game: Game, cell: number) => (game.byColumn ? cell % 10 : cell)

export const selectWindow = (draws: Draw[], size: WindowSize) => (size === 'all' ? draws : draws.slice(-size))

const cellSets = (game: Game, draw: Draw) => [draw.b, ...(draw.b2 ? [draw.b2] : [])].map((numbers) => toCells(game, numbers))

export function cellStats(game: Game, draws: Draw[]): CellStat[] {
  const frequency = new Map<number, number>()
  const last = new Map<number, number>()
  draws.forEach((draw, index) => cellSets(game, draw).flat().forEach((cell) => {
    frequency.set(cell, (frequency.get(cell) ?? 0) + 1)
    last.set(cell, index)
  }))
  return allCells(game).map((cell) => ({
    cell,
    value: cellValue(game, cell),
    frequency: frequency.get(cell) ?? 0,
    delay: draws.length - 1 - (last.get(cell) ?? -1),
  }))
}

/** How often each cell comes out by chance alone in this many contests. */
export function expectedFrequency(game: Game, contests: number): number {
  return (contests * game.drawn * (game.double ? 2 : 1)) / allCells(game).length
}

export type Metrics = { odd: number; sum: number; repeated: number; run: number }

export function metrics(game: Game, numbers: number[], previous?: Set<number>): Metrics {
  let longest = 1
  let run = 1
  if (!game.byColumn) {
    for (let index = 1; index < numbers.length; index += 1) {
      run = numbers[index] === numbers[index - 1] + 1 ? run + 1 : 1
      longest = Math.max(longest, run)
    }
  }
  return {
    odd: numbers.filter((number) => number % 2 === 1).length,
    sum: numbers.reduce((total, number) => total + number, 0),
    repeated: previous ? toCells(game, numbers).filter((cell) => previous.has(cell)).length : 0,
    run: longest,
  }
}

export type Range = { low: number; mean: number; high: number }
export type Profile = Record<keyof Metrics, Range>

export const previousCells = (game: Game, draw: Draw | undefined) => (draw ? new Set(cellSets(game, draw).flat()) : undefined)

/** Metrics of each draw in the window, compared with the contest before it. */
export function windowMetrics(game: Game, draws: Draw[]): Metrics[] {
  return draws.slice(1).flatMap((draw, index) => {
    const previous = previousCells(game, draws[index])
    return [draw.b, ...(draw.b2 ? [draw.b2] : [])].map((numbers) => metrics(game, numbers, previous))
  })
}

/** Mean and the range that holds the central 80% of the draws. */
export function profile(all: Metrics[]): Profile {
  const range = (key: keyof Metrics): Range => {
    const values = all.map((item) => item[key]).sort((a, b) => a - b)
    const at = (share: number) => values[Math.round((values.length - 1) * share)] ?? 0
    return { low: at(0.1), mean: values.reduce((total, value) => total + value, 0) / (values.length || 1), high: at(0.9) }
  }
  return { odd: range('odd'), sum: range('sum'), repeated: range('repeated'), run: range('run') }
}

export type Bin = { from: number; to: number; count: number }

export function histogram(values: number[], bins = 12): Bin[] {
  if (!values.length) return []
  const low = Math.min(...values)
  const size = Math.max(1, Math.ceil((Math.max(...values) - low + 1) / bins))
  const result = Array.from({ length: Math.ceil((Math.max(...values) - low + 1) / size) }, (_, index) => ({ from: low + index * size, to: low + (index + 1) * size - 1, count: 0 }))
  values.forEach((value) => { result[Math.floor((value - low) / size)].count += 1 })
  return result
}

/** Frequency of the months or trevos, most frequent first. */
export function extraStats(game: Game, draws: Draw[]): Array<{ name: string; count: number }> {
  const names = game.extra === 'mes' ? MONTHS : game.extra === 'trevos' ? Array.from({ length: MAX_CLOVER }, (_, index) => String(index + 1)) : []
  return names
    .map((name) => ({ name, count: draws.filter((draw) => draw.x === name || draw.t?.includes(Number(name))).length }))
    .sort((a, b) => b.count - a.count)
}
