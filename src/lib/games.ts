export type GameId = 'megasena' | 'lotofacil' | 'quina' | 'lotomania' | 'timemania' | 'duplasena' | 'diadesorte' | 'supersete' | 'maismilionaria'

export type Game = {
  id: GameId // also the path in the CAIXA API
  name: string
  sheet: string // "modalidade" of the CAIXA spreadsheet
  color: string
  min: number
  max: number
  drawn: number // numbers per draw
  pick: number // numbers in a standard bet
  grid: number // columns of the number grid
  byColumn?: boolean // Super Sete: one digit in each column
  double?: boolean // Dupla Sena: two draws per contest
  extra?: 'time' | 'mes' | 'trevos'
}

export const GAMES: Game[] = [
  { id: 'megasena', name: 'Mega-Sena', sheet: 'Mega-Sena', color: '#ff8a1f', min: 1, max: 60, drawn: 6, pick: 6, grid: 10 },
  { id: 'lotofacil', name: 'Lotofácil', sheet: 'Lotofácil', color: '#34ce85', min: 1, max: 25, drawn: 15, pick: 15, grid: 5 },
  { id: 'quina', name: 'Quina', sheet: 'Quina', color: '#7fa6ff', min: 1, max: 80, drawn: 5, pick: 5, grid: 10 },
  { id: 'lotomania', name: 'Lotomania', sheet: 'Lotomania', color: '#ffd23f', min: 0, max: 99, drawn: 20, pick: 50, grid: 10 },
  { id: 'timemania', name: 'Timemania', sheet: 'Timemania', color: '#b7e04b', min: 1, max: 80, drawn: 7, pick: 10, grid: 10, extra: 'time' },
  { id: 'duplasena', name: 'Dupla Sena', sheet: 'Dupla Sena', color: '#ff8080', min: 1, max: 50, drawn: 6, pick: 6, grid: 10, double: true },
  { id: 'diadesorte', name: 'Dia de Sorte', sheet: 'Dia de Sorte', color: '#f59bd0', min: 1, max: 31, drawn: 7, pick: 7, grid: 7, extra: 'mes' },
  { id: 'supersete', name: 'Super Sete', sheet: 'Super 7', color: '#4fd0e0', min: 0, max: 9, drawn: 7, pick: 7, grid: 7, byColumn: true },
  { id: 'maismilionaria', name: '+Milionária', sheet: '+Milionária', color: '#b99bff', min: 1, max: 50, drawn: 6, pick: 6, grid: 10, extra: 'trevos' },
]

export const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
export const MAX_CLOVER = 6

export type Draw = {
  n: number
  d: string // dd/mm/aaaa
  b: number[] // sorted, except in Super Sete, where the position is the column
  b2?: number[]
  x?: string // team or month
  t?: number[] // trevos
}

export function findGame(id: string | undefined): Game | undefined {
  return GAMES.find((game) => game.id === id)
}

export function label(game: Game, number: number): string {
  return game.byColumn ? String(number) : String(number).padStart(2, '0')
}

export function isValidNumbers(game: Game, numbers: number[], count = game.drawn): boolean {
  return numbers.length === count &&
    (game.byColumn || new Set(numbers).size === count) &&
    numbers.every((number) => Number.isInteger(number) && number >= game.min && number <= game.max)
}

export function shortDate(value: string): string {
  const [day, month, year] = value.split('/')
  return `${Number(day)} ${MONTHS[Number(month) - 1].slice(0, 3).toLowerCase()} ${year}`
}

/** The spreadsheet and the API write teams and months in different ways. */
export function normalizeExtra(game: Game, value: string | null | undefined): string | undefined {
  if (game.extra !== 'time' && game.extra !== 'mes') return undefined
  const text = [...(value ?? '')].filter((char) => char !== '\0').join('').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim()
  if (game.extra === 'mes' && /^\d+$/.test(text)) return MONTHS[Number(text) - 1]
  return text || undefined
}
