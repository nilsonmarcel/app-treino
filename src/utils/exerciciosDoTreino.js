import { seriesPrincipais } from './series'

/**
 * Regras puras dos exercícios de um treino: bi-set (dois exercícios com o
 * mesmo `grupo_id`, feitos alternando série por série), descanso do par,
 * posição (`ordem`) e cópia no "Repetir este treino".
 *
 * `exercicios` são os itens de `listarExerciciosDoTreino`, já na ordem
 * salva: `{ id, ordem, grupo_id, exercicios: { id, nome }, series }`.
 */

/** Grupos com exatamente dois exercícios — os únicos que formam bi-set. */
function gruposValidos(exercicios) {
  const contagem = new Map()
  for (const item of exercicios) {
    if (item.grupo_id) contagem.set(item.grupo_id, (contagem.get(item.grupo_id) ?? 0) + 1)
  }
  return new Set([...contagem].filter(([, n]) => n === 2).map(([grupo]) => grupo))
}

/**
 * Blocos para desenhar a tela: cada exercício sozinho ou um par. O par fica
 * na posição do primeiro (A), com o segundo (B) logo depois — mesmo que, em
 * dados antigos, não fossem vizinhos. Grupo com 1 (o outro foi removido) ou
 * mais de 2 exercícios é tratado como exercícios normais.
 */
export function montarBlocos(exercicios) {
  const validos = gruposValidos(exercicios)
  const blocos = []
  const jaUsados = new Set()

  for (const item of exercicios) {
    if (jaUsados.has(item.id)) continue
    if (item.grupo_id && validos.has(item.grupo_id)) {
      const b = exercicios.find((outro) => outro.grupo_id === item.grupo_id && outro.id !== item.id)
      blocos.push({ tipo: 'biset', grupoId: item.grupo_id, itens: [item, b] })
      jaUsados.add(item.id).add(b.id)
    } else {
      blocos.push({ tipo: 'unico', itens: [item] })
      jaUsados.add(item.id)
    }
  }
  return blocos
}

export function ordemDeExibicao(exercicios) {
  return montarBlocos(exercicios).flatMap((bloco) => bloco.itens)
}

export function parDe(exercicios, treinoExercicioId) {
  const bloco = montarBlocos(exercicios).find(
    (b) => b.tipo === 'biset' && b.itens.some((i) => i.id === treinoExercicioId)
  )
  return bloco ? { a: bloco.itens[0], b: bloco.itens[1] } : null
}

/** O exercício seguinte na tela, se os dois estiverem sem par. */
export function proximoParaJuntar(exercicios, treinoExercicioId) {
  const lista = ordemDeExibicao(exercicios)
  const i = lista.findIndex((item) => item.id === treinoExercicioId)
  const proximo = lista[i + 1]
  if (i < 0 || !proximo) return null
  if (parDe(exercicios, treinoExercicioId) || parDe(exercicios, proximo.id)) return null
  return proximo
}

/**
 * Decide se o descanso começa depois de salvar uma série (ou drop).
 * `exercicios` é o estado ANTES do salvamento: a série nova soma 1 ao
 * exercício salvo quando é principal (drop não muda a contagem).
 *
 * Fora de par: sempre, com o descanso do próprio exercício. No par: só
 * quando a rodada fecha (A e B com o mesmo nº de séries principais), com o
 * descanso do B.
 */
export function decidirDescanso(exercicios, treinoExercicioId, novaPrincipal) {
  const par = parDe(exercicios, treinoExercicioId)
  if (!par) {
    const item = exercicios.find((i) => i.id === treinoExercicioId)
    return { iniciar: true, exercicioIdDoDescanso: item?.exercicios.id ?? null }
  }

  const contar = (item) =>
    seriesPrincipais(item.series).length +
    (novaPrincipal && item.id === treinoExercicioId ? 1 : 0)

  return contar(par.a) === contar(par.b)
    ? { iniciar: true, exercicioIdDoDescanso: par.b.exercicios.id }
    : { iniciar: false, exercicioIdDoDescanso: null }
}

/** Maior `ordem` + 1 — a quantidade repetiria uma ordem já usada. */
export function proximaOrdem(exercicios) {
  return exercicios.length > 0 ? Math.max(...exercicios.map((i) => i.ordem)) + 1 : 1
}

/**
 * O que o "Repetir este treino" cria: os mesmos exercícios, na ordem
 * recebida, com `ordem` 1..n (limpa empates de treinos antigos) e o mesmo
 * `grupo_id` (só precisa ser único dentro do treino).
 */
export function planoDeCopia(exerciciosOrigem) {
  return exerciciosOrigem.map((item, i) => ({
    exercicioId: item.exercicios.id,
    ordem: i + 1,
    grupoId: item.grupo_id ?? null,
  }))
}
