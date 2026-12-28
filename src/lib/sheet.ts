import type { Draw, Game, GameId } from './games'
import { isValidNumbers, normalizeTeam } from './games'

const SHEET = 'xl/worksheets/sheet1.xml'
const STRINGS = 'xl/sharedStrings.xml'

const HEADERS: Partial<Record<GameId, RegExp>> = {
  duplasena: /^bola\d+ sorteio 1$/,
  supersete: /^coluna \d$/,
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" }
const text = (xml: string) => xml.replace(/<[^>]+>/g, '').replace(/&(?:amp|lt|gt|quot|apos);/g, (entity) => ENTITIES[entity]).trim()

// A regular expression reads the 5 MB sheets much faster than an XML parser on a phone.
function readRows(xml: string, strings: string[]): string[][] {
  return [...xml.matchAll(/<(?:\w+:)?row\b[^>]*>(.*?)<\/(?:\w+:)?row>/gs)].map((row) =>
    [...row[1].matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>(.*?)<\/(?:\w+:)?c>)/gs)].map((cell) => {
      const value = text(cell[2] ?? '')
      return /\bt="s"/.test(cell[1]) ? strings[Number(value)] ?? '' : value
    }),
  )
}

export async function parseSheet(game: Game, bytes: Uint8Array): Promise<Draw[]> {
  const { strFromU8, unzipSync } = await import('fflate')
  const files = unzipSync(bytes, { filter: (file) => file.name === SHEET || file.name === STRINGS })
  if (!files[SHEET]) throw new Error('A planilha da CAIXA veio sem resultados')
  const strings = files[STRINGS] ? [...strFromU8(files[STRINGS]).matchAll(/<(?:\w+:)?si\b[^>]*>(.*?)<\/(?:\w+:)?si>/gs)].map((item) => text(item[1])) : []
  const [header = [], ...rows] = readRows(strFromU8(files[SHEET]), strings)

  const names = header.map((name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim())
  const columns = (pattern: RegExp) => names.flatMap((name, index) => (pattern.test(name) ? [index] : []))
  const first = columns(HEADERS[game.id] ?? /^bola\d+$/)
  const second = game.double ? columns(/^bola\d+ sorteio 2$/) : []
  const clovers = game.extra === 'trevos' ? columns(/^trevo\d$/) : []
  if (first.length !== game.drawn) throw new Error('A planilha da CAIXA veio em um formato novo')
  // The team comes right after the numbers.
  const team = game.extra === 'time' ? first.at(-1)! + 1 : undefined

  const pick = (row: string[], indexes: number[]) => {
    const values = indexes.map((index) => (row[index] ? Number(row[index]) : NaN))
    return game.byColumn ? values : values.sort((a, b) => a - b)
  }
  return rows.filter((row) => row[0]).map((row, index) => {
    const draw: Draw = { n: Number(row[0]), d: row[1], b: pick(row, first) }
    if (game.double) draw.b2 = pick(row, second)
    if (clovers.length) draw.t = pick(row, clovers)
    const name = team && normalizeTeam(row[team])
    if (name) draw.x = name
    if (draw.n !== index + 1 || !/^\d{2}\/\d{2}\/\d{4}$/.test(draw.d) || !isValidNumbers(game, draw.b) || (draw.b2 && !isValidNumbers(game, draw.b2))) {
      throw new Error(`A planilha da CAIXA tem um erro perto do concurso ${index + 1}`)
    }
    return draw
  })
}
