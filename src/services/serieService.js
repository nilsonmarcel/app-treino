import { supabase } from './supabaseClient'

/**
 * Adiciona uma nova série a um exercício dentro de um treino. Uma etapa de
 * drop usa o mesmo `numeroSerie` da série principal e `dropOrdem` 1, 2...
 */
export async function adicionarSerie(treinoExercicioId, peso, repeticoes, numeroSerie, dropOrdem = 0) {
  const { data, error } = await supabase
    .from('series')
    .insert({
      treino_exercicio_id: treinoExercicioId,
      peso,
      repeticoes,
      numero_serie: numeroSerie,
      drop_ordem: dropOrdem,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Atualiza o peso e/ou repetições de uma série já registrada.
 * Usado quando o usuário percebe que digitou algo errado.
 */
export async function atualizarSerie(serieId, peso, repeticoes) {
  const { data, error } = await supabase
    .from('series')
    .update({ peso, repeticoes })
    .eq('id', serieId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Remove uma série (usuário registrou algo errado por engano).
 */
export async function removerSerie(serieId) {
  const { error } = await supabase.from('series').delete().eq('id', serieId)
  if (error) throw error
}

/**
 * Remove uma série principal junto com as etapas de drop dela. A principal
 * sai pelo id (dados antigos podem ter duas principais com o mesmo número);
 * os drops, pelo número da série dentro do mesmo exercício do treino.
 */
export async function removerSerieComDrops(serieId, treinoExercicioId, numeroSerie) {
  const { error: erroDrops } = await supabase
    .from('series')
    .delete()
    .eq('treino_exercicio_id', treinoExercicioId)
    .eq('numero_serie', numeroSerie)
    .gt('drop_ordem', 0)
  if (erroDrops) throw erroDrops

  await removerSerie(serieId)
}
