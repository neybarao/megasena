import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadGeneratorSession, parseGeneratorSession, saveGeneratorSession } from './generatorSession'
import { drawMetrics } from './statistics'

const numbers = [1, 2, 3, 4, 5, 6]
const session = { windowSize: 500 as const, games: [{ numbers, metrics: drawMetrics(numbers), score: 1 }] }

describe('jogos gerados na sessão', () => {
  beforeEach(() => vi.unstubAllGlobals())

  it('recupera os mesmos jogos e a janela', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('sessionStorage', { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value) })
    saveGeneratorSession(session)
    const loaded = loadGeneratorSession([])
    expect(loaded?.windowSize).toBe(500)
    expect(loaded?.games.map((game) => game.numbers)).toEqual([numbers])
  })

  it('mantém os jogos em memória quando o armazenamento está bloqueado', () => {
    const blocked = () => { throw new Error('blocked') }
    vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked })
    saveGeneratorSession(session)
    expect(loadGeneratorSession([])?.games[0].numbers).toEqual(numbers)
  })

  it('ignora conteúdo inválido', () => {
    expect(parseGeneratorSession('{', [])).toBeNull()
    expect(parseGeneratorSession('{"windowSize":100,"games":[[1,2]]}', [])).toBeNull()
    expect(parseGeneratorSession(JSON.stringify({ windowSize: 7, games: [numbers] }), [])).toBeNull()
  })
})
