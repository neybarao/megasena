import { strToU8, zipSync } from 'fflate'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchDraws, toDraw } from './caixa'
import type { Draw, GameId } from './games'
import { findGame } from './games'
import { parseSheet } from './sheet'

const game = (id: GameId) => findGame(id)!

// Same shape as the CAIXA files: prefixed tags, text as shared strings, rows without references.
function sheet(rows: string[][]): Uint8Array {
  const strings: string[] = []
  const xml = rows.map((row) => `<x:row>${row.map((value) => (value === '' ? '<x:c t="s"/>' : `<x:c s="1" t="s"><x:v>${strings.push(value) - 1}</x:v></x:c>`)).join('')}</x:row>`).join('')
  return zipSync({
    'xl/worksheets/sheet1.xml': strToU8(`<x:worksheet><x:sheetData>${xml}</x:sheetData></x:worksheet>`),
    'xl/sharedStrings.xml': strToU8(`<x:sst>${strings.map((value) => `<x:si><x:t>${value.replace('&', '&amp;')}</x:t></x:si>`).join('')}</x:sst>`),
  })
}
const bolas = (count: number, suffix = '') => Array.from({ length: count }, (_, index) => `Bola${index + 1}${suffix}`)

describe('CAIXA spreadsheets', () => {
  it('sorts the numbers and skips the prize columns', async () => {
    const file = sheet([['Concurso', 'Data do Sorteio', ...bolas(6), 'Ganhadores 6 acertos', 'Cidade / UF'], ['1', '11/03/1996', '41', '05', '04', '52', '30', '33', '0', '']])
    expect(await parseSheet(game('megasena'), file)).toEqual([{ n: 1, d: '11/03/1996', b: [4, 5, 30, 33, 41, 52] }])
  })

  it('reads both Dupla Sena draws', async () => {
    const file = sheet([['Concurso', 'Data Sorteio', ...bolas(6, ' sorteio 1').map((name) => name.replace('4 s', '4 S')), 'Ganhadores 6 acertos  Sorteio 1', ...bolas(6, ' sorteio 2')],
      ['1', '06/11/2001', '07', '15', '24', '41', '48', '50', '0', '09', '37', '41', '43', '44', '49']])
    expect((await parseSheet(game('duplasena'), file))[0]).toMatchObject({ b: [7, 15, 24, 41, 48, 50], b2: [9, 37, 41, 43, 44, 49] })
  })

  it('keeps the column order in Super Sete', async () => {
    const file = sheet([['Concurso', 'Data Sorteio', ...Array.from({ length: 7 }, (_, index) => `Coluna ${index + 1}`)], ['1', '02/10/2020', '2', '9', '9', '8', '7', '7', '6']])
    expect((await parseSheet(game('supersete'), file))[0].b).toEqual([2, 9, 9, 8, 7, 7, 6])
  })

  it('reads trevos, and months written as a number or a name', async () => {
    const plus = sheet([['Concurso', 'Data Sorteio', ...bolas(6), 'Trevo1', 'Trevo2'], ['1', '28/05/2022', '01', '03', '07', '15', '23', '44', '04', '02']])
    expect((await parseSheet(game('maismilionaria'), plus))[0].t).toEqual([2, 4])
    const day = sheet([['Concurso', 'Data Sorteio', ...bolas(7), 'Mês da Sorte'], ['1', '19/05/2018', '03', '05', '08', '09', '19', '21', '30', '2'], ['2', '22/05/2018', '03', '05', '08', '09', '19', '21', '30', 'Outubro']])
    expect((await parseSheet(game('diadesorte'), day)).map((draw) => draw.x)).toEqual(['Fevereiro', 'Outubro'])
  })

  it('refuses a missing contest, an impossible number and an unknown layout', async () => {
    const header = ['Concurso', 'Data Sorteio', ...bolas(5)]
    const row = (n: string, last = '80') => [n, '13/03/1994', '25', '45', '60', '76', last]
    await expect(parseSheet(game('quina'), sheet([header, row('1'), row('3')]))).rejects.toThrow('concurso 2')
    await expect(parseSheet(game('quina'), sheet([header, row('1', '81')]))).rejects.toThrow('concurso 1')
    await expect(parseSheet(game('quina'), sheet([['Concurso', 'Data'], row('1')]))).rejects.toThrow('formato novo')
  })
})

const raw = (numero: number) => ({
  numero, dataApuracao: '10/12/2026', listaDezenas: ['05', '01', '12', '33', '80'], listaDezenasSegundoSorteio: null,
  nomeTimeCoracaoMesSorte: '\0\0', trevosSorteados: null,
})

describe('CAIXA results', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('cleans up the team name', () => {
    const draw = toDraw(game('timemania'), { ...raw(1), listaDezenas: ['1', '2', '3', '4', '5', '6', '7'], nomeTimeCoracaoMesSorte: 'BARRA FC         /SC\0' })
    expect(draw.x).toBe('BARRA FC/SC')
  })

  function serve(latest: number) {
    const calls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const path = url.split('/api/')[1]
      calls.push(path)
      if (path.startsWith('resultados')) {
        const rows = Array.from({ length: latest - 2 }, (_, index) => [String(index + 1), '01/01/2020', '1', '2', '3', '4', '5'])
        return new Response(sheet([['Concurso', 'Data Sorteio', ...bolas(5)], ...rows]).slice().buffer)
      }
      return Response.json(raw(Number(path.split('/')[1] ?? latest)))
    }))
    return calls
  }
  const known = (count: number): Draw[] => Array.from({ length: count }, (_, index) => ({ n: index + 1, d: '01/01/2020', b: [1, 2, 3, 4, 5] }))

  it('downloads the spreadsheet once and completes it when it is behind', async () => {
    const calls = serve(30)
    const draws = await fetchDraws(game('quina'), [])
    expect(draws.map((draw) => draw.n)).toEqual(Array.from({ length: 30 }, (_, index) => index + 1))
    expect(calls).toEqual(['quina', 'resultados/download?modalidade=Quina', 'quina/29'])
  })

  it('fetches only the missing contests afterwards', async () => {
    const calls = serve(30)
    expect(await fetchDraws(game('quina'), known(27))).toHaveLength(30)
    expect(calls).toEqual(['quina', 'quina/28', 'quina/29'])
    expect(await fetchDraws(game('quina'), known(30))).toHaveLength(30)
    expect(calls).toHaveLength(4)
  })

  it('tries again after a dropped request and gives up in the end', async () => {
    serve(30)
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(await fetchDraws(game('quina'), known(30), 0)).toHaveLength(30)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchDraws(game('quina'), known(30), 0)).rejects.toThrow('Failed to fetch')
  })
})
