import { describe, it, expect } from 'vitest'
import {
  montarBlocos,
  ordemDeExibicao,
  parDe,
  proximoParaJuntar,
  decidirDescanso,
  proximaOrdem,
  planoDeCopia,
} from './exerciciosDoTreino'

const ex = (id, ordem, grupo_id = null, nSeries = 0) => ({
  id,
  ordem,
  grupo_id,
  exercicios: { id: `ex-${id}`, nome: id },
  series: Array.from({ length: nSeries }, (_, i) => ({
    id: `${id}${i}`,
    numero_serie: i + 1,
    drop_ordem: 0,
  })),
})

describe('blocos de exibição', () => {
  it('montarBlocos agrupa o par e deixa o resto como único', () => {
    const b = montarBlocos([ex('a', 1), ex('b', 2, 'g'), ex('c', 3, 'g'), ex('d', 4)])
    expect(b.map((x) => [x.tipo, x.itens.map((i) => i.id)])).toEqual([
      ['unico', ['a']],
      ['biset', ['b', 'c']],
      ['unico', ['d']],
    ])
    expect(b[1].grupoId).toBe('g')
  })

  it('montarBlocos puxa o B para baixo do A quando não são vizinhos', () => {
    const b = montarBlocos([ex('a', 1, 'g'), ex('x', 2), ex('b', 3, 'g')])
    expect(b.map((x) => x.itens.map((i) => i.id))).toEqual([['a', 'b'], ['x']])
    expect(ordemDeExibicao([ex('a', 1, 'g'), ex('x', 2), ex('b', 3, 'g')]).map((i) => i.id)).toEqual([
      'a',
      'b',
      'x',
    ])
  })

  it('grupo com um só exercício (o outro foi removido) é normal', () => {
    expect(montarBlocos([ex('a', 1, 'g'), ex('d', 2)]).every((x) => x.tipo === 'unico')).toBe(true)
    expect(parDe([ex('a', 1, 'g'), ex('d', 2)], 'a')).toBeNull()
  })

  it('parDe devolve A e B na ordem de exibição', () => {
    const lista = [ex('a', 1, 'g'), ex('b', 2, 'g')]
    const par = parDe(lista, 'b')
    expect([par.a.id, par.b.id]).toEqual(['a', 'b'])
  })
})

describe('juntar com o próximo', () => {
  it('proximoParaJuntar só quando os dois estão sem par', () => {
    const lista = [ex('a', 1), ex('b', 2), ex('c', 3, 'g'), ex('d', 4, 'g')]
    expect(proximoParaJuntar(lista, 'a').id).toBe('b')
    expect(proximoParaJuntar(lista, 'b')).toBeNull() // vizinho já em par
    expect(proximoParaJuntar(lista, 'd')).toBeNull() // já em par / último
  })

  it('o último exercício não tem com quem juntar', () => {
    expect(proximoParaJuntar([ex('a', 1), ex('b', 2)], 'b')).toBeNull()
  })
})

describe('decidirDescanso', () => {
  it('fora de par sempre inicia com o próprio descanso', () => {
    expect(decidirDescanso([ex('a', 1)], 'a', true)).toEqual({
      iniciar: true,
      exercicioIdDoDescanso: 'ex-a',
    })
  })

  it('série no A abre a rodada, série no B fecha com o descanso do B', () => {
    expect(decidirDescanso([ex('a', 1, 'g', 0), ex('b', 2, 'g', 0)], 'a', true).iniciar).toBe(false)
    expect(decidirDescanso([ex('a', 1, 'g', 1), ex('b', 2, 'g', 0)], 'b', true)).toEqual({
      iniciar: true,
      exercicioIdDoDescanso: 'ex-b',
    })
  })

  it('começando pelo B, a série do A fecha a rodada', () => {
    expect(decidirDescanso([ex('a', 1, 'g', 0), ex('b', 2, 'g', 1)], 'a', true)).toEqual({
      iniciar: true,
      exercicioIdDoDescanso: 'ex-b',
    })
  })

  it('drop segue a contagem atual', () => {
    expect(decidirDescanso([ex('a', 1, 'g', 1), ex('b', 2, 'g', 0)], 'a', false).iniciar).toBe(false)
    expect(decidirDescanso([ex('a', 1, 'g', 1), ex('b', 2, 'g', 1)], 'b', false).iniciar).toBe(true)
  })

  it('drops não contam como série na rodada', () => {
    const a = ex('a', 1, 'g', 1)
    a.series.push({ id: 'a-drop', numero_serie: 1, drop_ordem: 1 })
    expect(decidirDescanso([a, ex('b', 2, 'g', 0)], 'b', true).iniciar).toBe(true)
  })
})

describe('ordem e cópia', () => {
  it('proximaOrdem usa a maior ordem', () => {
    expect(proximaOrdem([])).toBe(1)
    expect(proximaOrdem([ex('a', 1), ex('b', 3), ex('c', 3)])).toBe(4)
  })

  it('planoDeCopia renumera a ordem e copia o grupo', () => {
    expect(planoDeCopia([ex('a', 2, 'g'), ex('b', 2, 'g'), ex('c', 5)])).toEqual([
      { exercicioId: 'ex-a', ordem: 1, grupoId: 'g' },
      { exercicioId: 'ex-b', ordem: 2, grupoId: 'g' },
      { exercicioId: 'ex-c', ordem: 3, grupoId: null },
    ])
  })
})
