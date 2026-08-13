import { supabase } from './supabaseClient'

/**
 * Busca um treino não finalizado do usuário, se existir.
 * Usado na Home para permitir "continuar" um treino em vez de
 * forçar o usuário a começar do zero se ele saiu no meio.
 */
export async function buscarTreinoEmAndamento() {
  const { data, error } = await supabase
    .from('treinos')
    .select('*')
    .eq('finalizado', false)
    .order('data', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return data
}

/**
 * Cria um novo treino (sessão) para o usuário logado.
 * O usuario_id é preenchido automaticamente pelo Supabase via RLS,
 * mas aqui precisamos informar explicitamente para o insert funcionar.
 */
export async function criarTreino() {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('treinos')
    .insert({ usuario_id: user.id, finalizado: false })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Marca um treino como finalizado.
 * Usa .select().single() de propósito: se a atualização não afetar
 * nenhuma linha (ex: por uma regra de permissão), o Supabase não
 * lança erro sozinho — o .single() força um erro nesse caso, evitando
 * uma falha SILENCIOSA que deixaria o treino "preso" como em andamento.
 */
export async function finalizarTreino(treinoId) {
  const { error } = await supabase
    .from('treinos')
    .update({ finalizado: true })
    .eq('id', treinoId)
    .select()
    .single()

  if (error) throw error
}

/**
 * Lista os treinos finalizados do usuário, mais recentes primeiro.
 */
export async function listarTreinos() {
  const { data, error } = await supabase
    .from('treinos')
    .select('*')
    .eq('finalizado', true)
    .order('data', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Adiciona um exercício a um treino (cria a "ponte" treino_exercicios).
 */
export async function adicionarExercicioAoTreino(treinoId, exercicioId, ordem) {
  const { data, error } = await supabase
    .from('treino_exercicios')
    .insert({ treino_id: treinoId, exercicio_id: exercicioId, ordem })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Lista os exercícios de um treino, já com o nome do exercício e
 * todas as séries registradas — tudo que a tela de "treino em
 * andamento" precisa para renderizar de uma vez só.
 */
export async function listarExerciciosDoTreino(treinoId) {
  const { data, error } = await supabase
    .from('treino_exercicios')
    .select('id, ordem, exercicios(id, nome), series(id, peso, repeticoes, numero_serie)')
    .eq('treino_id', treinoId)
    .order('ordem', { ascending: true })

  if (error) throw error

  // Ordena as séries de cada exercício pelo número da série
  return data.map((item) => ({
    ...item,
    series: [...item.series].sort((a, b) => a.numero_serie - b.numero_serie),
  }))
}
