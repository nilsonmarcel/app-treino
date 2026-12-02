import { describe, it, expect } from 'vitest'
import {
  dropOrdemDe,
  ordenarSeries,
  seriesPrincipais,
  dropsDa,
  proximoNumeroSerie,
  encontrarAnterior,
  sugestaoProximaSerie,
  renumerarSeries,
} from './series'

const s = (n, d, peso = 20) => ({ numero_serie: n, drop_ordem: d, peso, repeticoes: 10 })

describe('utilitários de séries com drop', () => {
  it('ordenarSeries: número e depois drop_ordem; drop_ordem ausente = 0', () => {
    const r = ordenarSeries([s(2, 1), { numero_serie: 2, peso: 20, repeticoes: 10 }, s(1, 0)])
    expect(r.map((x) => [x.numero_serie, dropOrdemDe(x)])).toEqual([
      [1, 0],
      [2, 0],
      [2, 1],
    ])
  })

  it('ordenarSeries não altera a lista recebida', () => {
    const original = [s(2, 0), s(1, 0)]
    ordenarSeries(original)
    expect(original.map((x) => x.numero_serie)).toEqual([2, 1])
  })

  it('seriesPrincipais ignora drops', () => {
    expect(seriesPrincipais([s(1, 0), s(1, 1), s(2, 0)])).toHaveLength(2)
  })

  it('dropsDa devolve só os drops daquela série, em ordem', () => {
    const r = dropsDa([s(1, 2, 10), s(1, 0), s(2, 1), s(1, 1, 15)], 1)
    expect(r.map((x) => x.peso)).toEqual([15, 10])
  })

  it('proximoNumeroSerie usa o maior número principal, não a quantidade', () => {
    expect(proximoNumeroSerie([])).toBe(1)
    expect(proximoNumeroSerie([s(1, 0), s(3, 0), s(3, 1)])).toBe(4)
  })

  it('encontrarAnterior casa número e drop_ordem', () => {
    const h = [s(1, 0, 20), s(1, 1, 15), s(2, 0, 22)]
    expect(encontrarAnterior(h, 1, 1).peso).toBe(15)
    expect(encontrarAnterior(h, 1, 2)).toBeNull()
  })

  it('sugestaoProximaSerie cai para a última principal, nunca para um drop', () => {
    const h = [s(1, 0, 20), s(2, 0, 22), s(2, 1, 15)]
    expect(sugestaoProximaSerie(h, 2).peso).toBe(22)
    expect(sugestaoProximaSerie(h, 5).peso).toBe(22)
    expect(sugestaoProximaSerie([], 1)).toBeNull()
  })
})

describe('renumerarSeries', () => {
  const p = (id, n, d = 0, ordem) => ({ id, numero_serie: n, drop_ordem: d, ordem })

  it('fecha buracos e drops seguem a série-pai renumerada', () => {
    const r = renumerarSeries([p('c', 3, 1), p('a', 1), p('b', 3)])
    expect(r.map((x) => [x.id, x.numero_serie, x.drop_ordem])).toEqual([
      ['a', 1, 0],
      ['b', 2, 0],
      ['c', 2, 1],
    ])
  })

  it('duas séries principais com o mesmo número viram números diferentes', () => {
    const r = renumerarSeries([p('a', 1), p('b', 3), p('c', 3)])
    expect(r.map((x) => x.numero_serie)).toEqual([1, 2, 3])
  })

  it('respeita a ordem da entrada do exercício no treino', () => {
    const r = renumerarSeries([p('x', 1, 0, 2), p('y', 1, 0, 1), p('z', 1, 1, 1)])
    expect(r.map((x) => [x.id, x.numero_serie])).toEqual([
      ['y', 1],
      ['z', 1],
      ['x', 2],
    ])
  })
})
