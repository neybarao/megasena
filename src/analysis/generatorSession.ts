import type { WindowSize } from '../components/WindowControl'
import { drawMetrics } from './statistics'
import type { Draw, GeneratedGame } from './types'

const KEY = 'megasena-generator'

export type GeneratorSession = { windowSize: WindowSize; games: GeneratedGame[] }

// Keeps the games when sessionStorage is unavailable, e.g. blocked by the browser.
let current: string | null = null

export function saveGeneratorSession({ windowSize, games }: GeneratorSession): void {
  current = JSON.stringify({ windowSize, games: games.map((game) => game.numbers) })
  try {
    sessionStorage.setItem(KEY, current)
  } catch {
    // The in-memory copy still covers tab changes.
  }
}

export function loadGeneratorSession(draws: Draw[]): GeneratorSession | null {
  let raw = current
  try {
    raw = sessionStorage.getItem(KEY) ?? current
  } catch {
    // Fall back to the in-memory copy.
  }
  return raw ? parseGeneratorSession(raw, draws) : null
}

export function parseGeneratorSession(raw: string, draws: Draw[]): GeneratorSession | null {
  try {
    const { windowSize, games } = JSON.parse(raw) as { windowSize: WindowSize; games: number[][] }
    if (![50, 100, 500, 'all'].includes(windowSize) || !Array.isArray(games) || !games.length || !games.every(isGame)) return null
    const previous = draws.at(-1)?.b
    return { windowSize, games: games.map((numbers) => ({ numbers, metrics: drawMetrics(numbers, previous), score: 0 })) }
  } catch {
    return null
  }
}

function isGame(numbers: unknown): boolean {
  return Array.isArray(numbers) && numbers.length === 6 && new Set(numbers).size === 6 &&
    numbers.every((number) => Number.isInteger(number) && number >= 1 && number <= 60)
}
