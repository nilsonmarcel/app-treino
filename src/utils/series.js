/**
 * Regras das séries de um exercício com drop-set. Uma etapa de drop mantém
 * o `numero_serie` da série principal e tem `drop_ordem` 1, 2...; a série
 * principal tem `drop_ordem` 0 (ou ausente, em dados antigos/otimistas).
 */

export const dropOrdemDe = (serie) => serie.drop_ordem ?? 0

const éPrincipal = (serie) => dropOrdemDe(serie) === 0

export function ordenarSeries(series) {
  return [...series].sort(
    (a, b) => a.numero_serie - b.numero_serie || dropOrdemDe(a) - dropOrdemDe(b)
  )
}

export function seriesPrincipais(series) {
  return ordenarSeries(series).filter(éPrincipal)
}

export function dropsDa(series, numeroSerie) {
  return ordenarSeries(series).filter(
    (s) => s.numero_serie === numeroSerie && !éPrincipal(s)
  )
}

/**
 * Maior número de série principal + 1 — não a quantidade de séries: depois
 * de remover uma série do meio, a quantidade repetiria um número em uso.
 */
export function proximoNumeroSerie(series) {
  const numeros = seriesPrincipais(series).map((s) => s.numero_serie)
  return numeros.length > 0 ? Math.max(...numeros) + 1 : 1
}

/**
 * A mesma série (ou a mesma etapa de drop) na última vez que o exercício foi
 * feito — base da coluna "Anterior".
 */
export function encontrarAnterior(historico, numeroSerie, dropOrdem) {
  return (
    historico.find(
      (s) => s.numero_serie === numeroSerie && dropOrdemDe(s) === dropOrdem
    ) ?? null
  )
}

/**
 * Valor sugerido para a próxima série principal: a mesma série da última
 * vez ou, se ela não existir, a última série principal registrada.
 */
export function sugestaoProximaSerie(historico, numeroSerie) {
  const principais = seriesPrincipais(historico)
  return (
    encontrarAnterior(principais, numeroSerie, 0) ??
    principais[principais.length - 1] ??
    null
  )
}

/**
 * Renumera as séries principais 1..n, na ordem real em que aparecem (posição
 * do exercício no treino via `ordem`, se houver; depois nº salvo e etapa de
 * drop). O número salvo não serve para comparar/exibir: remover uma série
 * deixa buraco, versões antigas do app repetiam números e um exercício pode
 * aparecer duas vezes no treino. Cada drop herda o número da série principal
 * logo antes dele; um drop sem série principal ganha um número próprio.
 */
export function renumerarSeries(series) {
  let numero = 0
  let chaveAnterior = null
  return [...series]
    .sort(
      (a, b) =>
        (a.ordem ?? 0) - (b.ordem ?? 0) ||
        a.numero_serie - b.numero_serie ||
        dropOrdemDe(a) - dropOrdemDe(b)
    )
    .map((serie) => {
      const chave = `${serie.ordem ?? 0}:${serie.numero_serie}`
      if (éPrincipal(serie) || chave !== chaveAnterior) numero += 1
      chaveAnterior = chave
      return { ...serie, numero_serie: numero, drop_ordem: dropOrdemDe(serie) }
    })
}
