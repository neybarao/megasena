import { afterEach, describe, expect, it, vi } from 'vitest'
import { cellStats, expectedFrequency, metrics, profile, selectWindow, toCells, windowMetrics } from './analysis'
import type { Draw, Game } from './games'
import { findGame, GAMES, isValidNumbers } from './games'
import { betText, createBatch, generateBets, loadBatch, saveBatch } from './generator'

function randomizer(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

function history(game: Game, count: number): Draw[] {
  const random = randomizer(7)
  const draw = () => {
    const picked: number[] = []
    while (picked.length < game.drawn) {
      const number = game.min + Math.floor(random() * (game.max - game.min + 1))
      if (game.byColumn || !picked.includes(number)) picked.push(number)
    }
    return game.byColumn ? picked : picked.sort((a, b) => a - b)
  }
  return Array.from({ length: count }, (_, index) => ({ n: index + 1, d: '01/01/2020', b: draw(), ...(game.double ? { b2: draw() } : {}) }))
}

describe('analysis', () => {
  it('counts frequency and delay', () => {
    const quina = findGame('quina')!
    const draws: Draw[] = [[1, 2, 3, 4, 5], [1, 2, 3, 4, 6], [1, 7, 8, 9, 10]].map((b, index) => ({ n: index + 1, d: '01/01/2020', b }))
    const stats = cellStats(quina, draws)
    expect(stats[0]).toMatchObject({ value: 1, frequency: 3, delay: 0 })
    expect(stats[4]).toMatchObject({ value: 5, frequency: 1, delay: 2 })
    expect(stats[79]).toMatchObject({ value: 80, frequency: 0, delay: 3 })
    expect(expectedFrequency(quina, 160)).toBe(10)
    expect(windowMetrics(quina, draws).map((item) => item.repeated)).toEqual([4, 1])
    expect(metrics(quina, [1, 7, 8, 9, 10])).toMatchObject({ odd: 3, sum: 35, run: 4 })
  })

  it('counts each Super Sete column on its own', () => {
    const stats = cellStats(findGame('supersete')!, [{ n: 1, d: '01/01/2020', b: [2, 9, 9, 8, 7, 7, 6] }])
    expect(stats).toHaveLength(70)
    expect(stats.filter((stat) => stat.frequency).map((stat) => stat.cell)).toEqual([2, 19, 29, 38, 47, 57, 66])
  })
})

describe('generator', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each(GAMES.map((game) => [game.name, game] as const))('makes ten valid, distinct and usual games for %s', (_, game) => {
    const draws = selectWindow(history(game, 200), 100)
    const bets = generateBets(game, draws, 10, randomizer(3))
    expect(new Set(bets.map((bet) => betText(game, bet).split(' | ')[0])).size).toBe(10)
    const { sum } = profile(windowMetrics(game, draws))
    const scale = game.pick / game.drawn
    bets.forEach((bet) => {
      expect(isValidNumbers(game, bet.numbers, game.pick)).toBe(true)
      const total = metrics(game, bet.numbers).sum
      expect(total).toBeGreaterThanOrEqual(sum.low * scale)
      expect(total).toBeLessThanOrEqual(sum.high * scale)
      expect(bet.t?.length).toBe(game.extra === 'trevos' ? 2 : undefined)
      expect(Boolean(bet.x)).toBe(game.extra === 'mes')
    })
  })

  it('shares fewer numbers between games than chance does', () => {
    const mega = findGame('megasena')!
    const bets = generateBets(mega, history(mega, 100), 5, randomizer(5)).map((bet) => toCells(mega, bet.numbers))
    const pairs = bets.flatMap((a, index) => bets.slice(index + 1).map((b) => a.filter((number) => b.includes(number)).length))
    expect(pairs.reduce((total, value) => total + value, 0) / pairs.length).toBeLessThan(0.6)
  })

  it('keeps the last games, even without storage, and ignores damaged ones', () => {
    const quina = findGame('quina')!
    const batch = createBatch(quina, history(quina, 60), 50, 3)
    saveBatch(quina, batch)
    expect(loadBatch(quina)).toEqual(batch)
    vi.stubGlobal('localStorage', { getItem: () => '{"window":50,"bets":[{"numbers":[1,1,2,3,4]}]}' })
    expect(loadBatch(quina)).toBeNull()
  })
})
