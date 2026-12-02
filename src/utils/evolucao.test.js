import { describe, it, expect } from 'vitest'
import {
  buscarTodasAsPaginas,
  agruparSessoes,
  resumoEvolucao,
  escalarPontos,
  resumirExerciciosFeitos,
} from './evolucao'

const treinoA = { id: 'a', data: '2026-11-01T10:00:00Z', nome: 'Treino A' }
const treinoB = { id: 'b', data: '2026-11-08T10:00:00Z', nome: null }

describe('agruparSessoes', () => {
  it('junta entradas do mesmo treino, ordena séries e converte peso', () => {
    const linhas = [
      { treinos: treinoA, series: [{ numero_serie: 3, peso: '22.50', repeticoes: 8 }] },
      {
        treinos: treinoA,
        series: [
          { numero_serie: 2, peso: '20', repeticoes: 10 },
          { numero_serie: 1, peso: '20', repeticoes: 12 },
        ],
      },
      { treinos: treinoB, series: [{ numero_serie: 1, peso: 25, repeticoes: 10 }] },
    ]

    const sessoes = agruparSessoes(linhas)

    expect(sessoes).toHaveLength(2)
    expect(sessoes[0].treinoId).toBe('b')
    expect(sessoes[1]).toMatchObject({ treinoId: 'a', nome: 'Treino A', pesoMaximo: 22.5 })
    expect(sessoes[1].series.map((s) => s.numero_serie)).toEqual([1, 2, 3])
    expect(sessoes[1].series[2].peso).toBe(22.5)
  })
})

describe('agruparSessoes com exercício repetido no treino', () => {
  it('mantém a ordem das entradas e renumera as séries 1..n sem repetir', () => {
    const serie = (id, n, peso) => ({ id, numero_serie: n, peso, repeticoes: 10 })
    const linhas = [
      { ordem: 2, treinos: treinoA, series: [serie('d', 1, 30), serie('e', 2, 30)] },
      { ordem: 1, treinos: treinoA, series: [serie('b', 2, 20), serie('a', 1, 20)] },
    ]
    const [sessao] = agruparSessoes(linhas)
    expect(sessao.series.map((s) => s.id)).toEqual(['a', 'b', 'd', 'e'])
    expect(sessao.series.map((s) => s.numero_serie)).toEqual([1, 2, 3, 4])
  })

  it('renumera quando há buraco por série removida', () => {
    const linhas = [
      { ordem: 1, treinos: treinoA, series: [
        { id: 'x', numero_serie: 2, peso: 20, repeticoes: 10 },
        { id: 'y', numero_serie: 3, peso: 20, repeticoes: 10 },
      ] },
    ]
    expect(agruparSessoes(linhas)[0].series.map((s) => s.numero_serie)).toEqual([1, 2])
  })
})

describe('buscarTodasAsPaginas', () => {
  it('continua buscando enquanto a página vier cheia', async () => {
    const dados = Array.from({ length: 5 }, (_, i) => i)
    const chamadas = []
    const resultado = await buscarTodasAsPaginas(async (de, ate) => {
      chamadas.push([de, ate])
      return dados.slice(de, ate + 1)
    }, 2)
    expect(resultado).toEqual([0, 1, 2, 3, 4])
    expect(chamadas).toEqual([[0, 1], [2, 3], [4, 5]])
  })
})

describe('resumoEvolucao', () => {
  it('retorna null sem sessões', () => {
    expect(resumoEvolucao([])).toBeNull()
  })

  it('calcula recorde, primeira e última carga', () => {
    const sessoes = [
      { data: '2026-11-15', pesoMaximo: 40 },
      { data: '2026-11-08', pesoMaximo: 35 },
      { data: '2026-11-01', pesoMaximo: 30 },
    ]
    expect(resumoEvolucao(sessoes)).toEqual({
      recorde: 40,
      primeiraCarga: 30,
      ultimaCarga: 40,
      totalSessoes: 3,
    })
  })
})

describe('escalarPontos', () => {
  it('com uma sessão, centraliza o ponto sem NaN', () => {
    const { pontos } = escalarPontos([{ data: '2026-11-01', pesoMaximo: 30 }], 320, 160, 24)
    expect(pontos).toHaveLength(1)
    expect(pontos[0].x).toBe(160)
    expect(Number.isFinite(pontos[0].y)).toBe(true)
  })

  it('com pesos iguais, expande a faixa e ordena cronologicamente', () => {
    const sessoes = [
      { data: '2026-11-08', pesoMaximo: 30 },
      { data: '2026-11-01', pesoMaximo: 30 },
    ]
    const { pontos, min, max } = escalarPontos(sessoes, 320, 160, 24)
    expect(max - min).toBe(2)
    expect(pontos.every((p) => Number.isFinite(p.y))).toBe(true)
    expect(pontos[0].sessao.data).toBe('2026-11-01')
    expect(pontos[0].x).toBeLessThan(pontos[1].x)
  })
})

describe('escalarPontos com peso zero', () => {
  it('não gera faixa negativa para exercício sem carga', () => {
    const sessoes = [
      { data: '2026-11-08', pesoMaximo: 0 },
      { data: '2026-11-01', pesoMaximo: 0 },
    ]
    const { min, max, pontos } = escalarPontos(sessoes, 320, 160, 24)
    expect(min).toBe(0)
    expect(max).toBe(2)
    expect(pontos.every((p) => Number.isFinite(p.y))).toBe(true)
  })
})

describe('resumirExerciciosFeitos', () => {
  it('conta sessões por treino distinto e ordena pela última data', () => {
    const supino = { id: 's', nome: 'Supino' }
    const remada = { id: 'r', nome: 'Remada' }
    const linhas = [
      { exercicios: supino, treinos: treinoA },
      { exercicios: supino, treinos: treinoA },
      { exercicios: supino, treinos: treinoB },
      { exercicios: remada, treinos: treinoA },
    ]
    const resultado = resumirExerciciosFeitos(linhas)
    expect(resultado).toEqual([
      { exercicioId: 's', nome: 'Supino', totalSessoes: 2, ultimaData: treinoB.data },
      { exercicioId: 'r', nome: 'Remada', totalSessoes: 1, ultimaData: treinoA.data },
    ])
  })
})

describe('agruparSessoes com drop-set', () => {
  const serie = (id, n, d, peso) => ({ id, numero_serie: n, drop_ordem: d, peso, repeticoes: 8 })

  it('renumera só principais e drops herdam o número da série-pai', () => {
    // série 2 foi removida: sobram 1 e 3, com drops na 3
    const linhas = [
      {
        ordem: 1,
        treinos: treinoA,
        series: [serie('x', 3, 1, 15), serie('y', 1, 0, 20), serie('z', 3, 0, 22), serie('w', 3, 2, 10)],
      },
    ]
    const [sessao] = agruparSessoes(linhas)
    expect(sessao.series.map((x) => [x.id, x.numero_serie, x.drop_ordem])).toEqual([
      ['y', 1, 0],
      ['z', 2, 0],
      ['x', 2, 1],
      ['w', 2, 2],
    ])
    expect(sessao.pesoMaximo).toBe(22)
  })

  it('séries antigas sem drop_ordem continuam iguais', () => {
    const linhas = [
      { ordem: 1, treinos: treinoA, series: [{ id: 'a', numero_serie: 1, peso: 20, repeticoes: 10 }] },
    ]
    expect(agruparSessoes(linhas)[0].series[0]).toMatchObject({ numero_serie: 1, drop_ordem: 0 })
  })

  it('drop órfão não quebra: vira uma linha com número próprio', () => {
    const linhas = [
      { ordem: 1, treinos: treinoA, series: [serie('p', 1, 0, 20), serie('o', 2, 1, 15)] },
    ]
    expect(agruparSessoes(linhas)[0].series.map((x) => x.numero_serie)).toEqual([1, 2])
  })
})

describe('agruparSessoes com número de série repetido (dado antigo)', () => {
  it('não mostra o mesmo número duas vezes', () => {
    const serie = (id, n) => ({ id, numero_serie: n, peso: 20, repeticoes: 10 })
    const linhas = [{ ordem: 1, treinos: treinoA, series: [serie('a', 1), serie('b', 3), serie('c', 3)] }]
    expect(agruparSessoes(linhas)[0].series.map((x) => x.numero_serie)).toEqual([1, 2, 3])
  })
})
