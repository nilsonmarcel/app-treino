import { describe, it, expect } from 'vitest'
import {
  DESCANSO_PADRAO,
  calcularRestante,
  formatarTempo,
  ajustarFim,
  normalizarDescanso,
} from './descanso'

describe('calcularRestante', () => {
  it('arredonda para cima em segundos e nunca fica negativo', () => {
    expect(calcularRestante(10_000, 0)).toBe(10)
    expect(calcularRestante(10_000, 9_100)).toBe(1)
    expect(calcularRestante(10_000, 15_000)).toBe(0)
  })
})

describe('formatarTempo', () => {
  it('formata como mm:ss', () => {
    expect(formatarTempo(195)).toBe('03:15')
    expect(formatarTempo(5)).toBe('00:05')
    expect(formatarTempo(0)).toBe('00:00')
  })
})

describe('ajustarFim', () => {
  it('soma ou subtrai segundos do fim', () => {
    expect(ajustarFim(60_000, 15, 0)).toBe(75_000)
    expect(ajustarFim(60_000, -15, 0)).toBe(45_000)
  })

  it('não deixa o fim ficar antes de agora', () => {
    expect(ajustarFim(10_000, -15, 5_000)).toBe(5_000)
  })
})

describe('normalizarDescanso', () => {
  it('usa o padrão para valores inválidos', () => {
    expect(DESCANSO_PADRAO).toBe(90)
    expect(normalizarDescanso(undefined)).toBe(90)
    expect(normalizarDescanso('abc')).toBe(90)
  })

  it('limita entre 15s e 10min', () => {
    expect(normalizarDescanso(0)).toBe(15)
    expect(normalizarDescanso(900)).toBe(600)
    expect(normalizarDescanso(240)).toBe(240)
  })
})
