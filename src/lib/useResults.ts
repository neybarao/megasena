import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchDraws } from './caixa'
import type { Draw, Game, GameId } from './games'
import { readSaved, writeSaved } from './store'

const CHECK_EVERY = 10 * 60 * 1000
const running = new Map<GameId, Promise<Draw[]>>()

function update(game: Game, known: Draw[]): Promise<Draw[]> {
  const current = running.get(game.id)
  if (current) return current
  const next = fetchDraws(game, known)
    .then(async (draws) => {
      await writeSaved(game.id, { draws, checkedAt: Date.now() })
      return draws
    })
    .finally(() => running.delete(game.id))
  running.set(game.id, next)
  return next
}

export type Results = { draws: Draw[]; busy: boolean; failed: boolean; refresh: () => void }

/** Shows the saved results at once and then looks for new ones. Mount once per game. */
export function useResults(game: Game): Results {
  const [draws, setDraws] = useState<Draw[]>([])
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)
  const mounted = useRef(false)

  const run = useCallback(async (known: Draw[]) => {
    setBusy(true)
    setFailed(false)
    try {
      const next = await update(game, known)
      if (mounted.current) setDraws(next)
    } catch {
      if (mounted.current) setFailed(true)
    } finally {
      if (mounted.current) setBusy(false)
    }
  }, [game])

  useEffect(() => {
    mounted.current = true
    void readSaved(game.id).then((saved) => {
      if (!mounted.current) return
      if (saved) setDraws(saved.draws)
      if (saved && Date.now() - saved.checkedAt < CHECK_EVERY) setBusy(false)
      else void run(saved?.draws ?? [])
    })
    return () => { mounted.current = false }
  }, [game, run])

  return { draws, busy, failed, refresh: () => void run(draws) }
}
