import { supabase } from './supabaseClient'

/**
 * Adiciona uma nova série a um exercício dentro de um treino.
 */
export async function adicionarSerie(treinoExercicioId, peso, repeticoes, numeroSerie) {
  const { data, error } = await supabase
    .from('series')
    .insert({
      treino_exercicio_id: treinoExercicioId,
      peso,
      repeticoes,
      numero_serie: numeroSerie,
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
