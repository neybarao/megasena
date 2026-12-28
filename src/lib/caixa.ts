import type { Draw, Game } from './games'
import { isValidNumbers, normalizeTeam } from './games'
import { parseSheet } from './sheet'

const API = 'https://servicebus3.caixa.gov.br/portaldeloterias/api'
const ATTEMPTS = 5
// Above this gap, one spreadsheet is lighter on CAIXA than many single requests.
const MAX_SINGLE_REQUESTS = 10

type ApiDraw = {
  numero: number
  dataApuracao: string
  listaDezenas: string[] | null
  listaDezenasSegundoSorteio: string[] | null
  nomeTimeCoracaoMesSorte: string | null
  trevosSorteados: string[] | null
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// CAIXA drops some requests at random, so each one is tried a few times.
async function request(path: string, timeout: number, pause: number): Promise<Response> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(timeout) })
      if (!response.ok) throw new Error(`CAIXA respondeu ${response.status}`)
      return response
    } catch (error) {
      if (attempt === ATTEMPTS) throw error
      await wait(pause * attempt)
    }
  }
}

export function toDraw(game: Game, raw: ApiDraw): Draw {
  const numbers = (list: string[] | null) => {
    const values = (list ?? []).map(Number)
    return game.byColumn ? values : values.sort((a, b) => a - b)
  }
  const draw: Draw = { n: raw.numero, d: raw.dataApuracao, b: numbers(raw.listaDezenas) }
  if (game.double) draw.b2 = numbers(raw.listaDezenasSegundoSorteio)
  if (game.extra === 'trevos') draw.t = (raw.trevosSorteados ?? []).map(Number).sort((a, b) => a - b)
  const team = game.extra === 'time' && normalizeTeam(raw.nomeTimeCoracaoMesSorte)
  if (team) draw.x = team
  if (!isValidNumbers(game, draw.b) || (draw.b2 && !isValidNumbers(game, draw.b2))) throw new Error(`Resultado inválido no concurso ${raw.numero}`)
  return draw
}

async function fetchDraw(game: Game, pause: number, contest?: number): Promise<Draw> {
  const response = await request(contest ? `${game.id}/${contest}` : game.id, 15_000, pause)
  return toDraw(game, (await response.json()) as ApiDraw)
}

async function fetchSheet(game: Game, pause: number): Promise<Draw[]> {
  const response = await request(`resultados/download?modalidade=${encodeURIComponent(game.sheet)}`, 60_000, pause)
  return parseSheet(game, new Uint8Array(await response.arrayBuffer()))
}

/** Returns every draw, adding to `known` whatever CAIXA has published since. */
export async function fetchDraws(game: Game, known: Draw[], pause = 1500): Promise<Draw[]> {
  const latest = await fetchDraw(game, pause)
  const last = known.at(-1)?.n ?? 0
  if (latest.n <= last) return known

  let draws = known
  if (latest.n - last > MAX_SINGLE_REQUESTS) draws = await fetchSheet(game, pause)
  draws = [...draws]
  // The spreadsheet can lag behind the latest result.
  for (let contest = draws.at(-1)!.n + 1; contest < latest.n; contest += 1) draws.push(await fetchDraw(game, pause, contest))
  if (draws.at(-1)!.n < latest.n) draws.push(latest)
  return draws
}
