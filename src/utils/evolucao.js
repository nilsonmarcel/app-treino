import { dropOrdemDe } from './series'

/**
 * Funções puras para o histórico/evolução de um exercício. Ficam separadas
 * dos serviços (Supabase) para poderem ser testadas sem banco.
 */

/**
 * O Supabase (PostgREST) devolve no máximo 1000 linhas por consulta.
 * Busca página por página (`buscarPagina(de, ate)`, índices inclusivos)
 * até vir uma página incompleta, e junta tudo.
 */
export async function buscarTodasAsPaginas(buscarPagina, tamanho = 1000) {
  const todas = []
  for (let de = 0; ; de += tamanho) {
    const pagina = await buscarPagina(de, de + tamanho - 1)
    todas.push(...pagina)
    if (pagina.length < tamanho) return todas
  }
}

const porDataDesc = (a, b) => new Date(b.data) - new Date(a.data)

/**
 * Transforma as linhas de `treino_exercicios` (com treinos e séries
 * embutidos) em uma lista de sessões — uma por treino, mais recente
 * primeiro. Se o exercício apareceu duas vezes no mesmo treino, as séries
 * das duas entradas vão para a mesma sessão.
 */
export function agruparSessoes(linhas) {
  const porTreino = new Map()

  for (const linha of linhas) {
    const { id, data, nome } = linha.treinos
    if (!porTreino.has(id)) {
      porTreino.set(id, { treinoId: id, data, nome, series: [] })
    }
    const sessao = porTreino.get(id)
    for (const serie of linha.series) {
      // O Supabase devolve colunas numeric como string ("22.50").
      sessao.series.push({ ...serie, peso: Number(serie.peso), ordem: linha.ordem ?? 0 })
    }
  }

  return [...porTreino.values()]
    .map((sessao) => {
      // Ordena pela posição do exercício no treino, pelo nº da série e pela
      // etapa de drop, e renumera as séries principais 1..n: cada entrada do
      // treino numera as próprias séries a partir de 1 (e remover uma série
      // deixa buraco), então o número salvo não serve para exibição quando o
      // exercício aparece duas vezes. Drops herdam o número da série-pai.
      let numero = 0
      let chaveAnterior = null
      const series = [...sessao.series]
        .sort(
          (a, b) =>
            a.ordem - b.ordem ||
            a.numero_serie - b.numero_serie ||
            dropOrdemDe(a) - dropOrdemDe(b)
        )
        .map(({ ordem, ...serie }) => {
          const chave = `${ordem}:${serie.numero_serie}`
          if (chave !== chaveAnterior) {
            numero += 1
            chaveAnterior = chave
          }
          return { ...serie, numero_serie: numero, drop_ordem: dropOrdemDe(serie) }
        })
      return { ...sessao, series, pesoMaximo: Math.max(...series.map((s) => s.peso)) }
    })
    .sort(porDataDesc)
}

/**
 * Números de destaque da tela: recorde, carga máxima da primeira e da
 * última sessão, e total de sessões. `sessoes` vem mais recente primeiro.
 */
export function resumoEvolucao(sessoes) {
  if (sessoes.length === 0) return null
  return {
    recorde: Math.max(...sessoes.map((s) => s.pesoMaximo)),
    primeiraCarga: sessoes[sessoes.length - 1].pesoMaximo,
    ultimaCarga: sessoes[0].pesoMaximo,
    totalSessoes: sessoes.length,
  }
}

/**
 * Converte sessões em coordenadas de um SVG (largura x altura, com margem
 * interna). Pontos em ordem cronológica, da esquerda para a direita.
 */
export function escalarPontos(sessoes, largura, altura, margem) {
  const cronologico = [...sessoes].sort((a, b) => -porDataDesc(a, b))
  const pesos = cronologico.map((s) => s.pesoMaximo)

  let min = Math.min(...pesos)
  let max = Math.max(...pesos)
  // Todas as cargas iguais: abre uma faixa de 2kg em volta para a linha não
  // ficar sem altura — sem descer abaixo de 0 (exercício sem carga).
  if (min === max) {
    min = Math.max(0, min - 1)
    max = min + 2
  }

  const areaX = largura - margem * 2
  const areaY = altura - margem * 2
  const total = cronologico.length

  const pontos = cronologico.map((sessao, i) => ({
    x: total === 1 ? largura / 2 : margem + (areaX * i) / (total - 1),
    y: margem + areaY * (1 - (sessao.pesoMaximo - min) / (max - min)),
    sessao,
  }))

  return { pontos, min, max }
}

/**
 * Resume quais exercícios o usuário já fez: quantas sessões (treinos
 * distintos) e quando foi a última. Mais recente primeiro.
 */
export function resumirExerciciosFeitos(linhas) {
  const porExercicio = new Map()

  for (const { exercicios, treinos } of linhas) {
    if (!porExercicio.has(exercicios.id)) {
      porExercicio.set(exercicios.id, {
        exercicioId: exercicios.id,
        nome: exercicios.nome,
        treinos: new Set(),
        ultimaData: treinos.data,
      })
    }
    const item = porExercicio.get(exercicios.id)
    item.treinos.add(treinos.id)
    if (new Date(treinos.data) > new Date(item.ultimaData)) item.ultimaData = treinos.data
  }

  return [...porExercicio.values()]
    .map(({ exercicioId, nome, treinos, ultimaData }) => ({
      exercicioId,
      nome,
      totalSessoes: treinos.size,
      ultimaData,
    }))
    .sort((a, b) => new Date(b.ultimaData) - new Date(a.ultimaData))
}
