import { supabase } from './supabaseClient'

/**
 * Lista todos os grupos musculares (catálogo fixo do app).
 */
export async function listarGruposMusculares() {
  const { data, error } = await supabase
    .from('grupos_musculares')
    .select('*')
    .order('nome')

  if (error) throw error
  return data
}

/**
 * Lista exercícios. Se grupoMuscularId for informado, filtra por grupo.
 */
export async function listarExercicios(grupoMuscularId = null) {
  let query = supabase.from('exercicios').select('*').order('nome')

  if (grupoMuscularId) {
    query = query.eq('grupo_muscular_id', grupoMuscularId)
  }

  const { data, error } = await query
  if (error) throw error
  return data
}

/**
 * Cria um exercício personalizado, privado do usuário logado.
 * O usuario_id preenchido é o que faz o RLS restringir a visibilidade
 * desse exercício só para quem criou (veja a política no schema).
 */
export async function criarExercicio(nome, grupoMuscularId) {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('exercicios')
    .insert({ nome, grupo_muscular_id: grupoMuscularId, usuario_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Busca TODAS as séries registradas na última vez que esse exercício foi
 * feito, mantendo o número de cada série (1ª, 2ª, 3ª...). Isso permite
 * comparar "série a série" — essencial em treinos piramidais/degrau, onde
 * a 1ª série tem peso/reps diferentes da 3ª, por exemplo.
 *
 * Retorna algo como:
 *   [{ numero_serie: 1, peso: 8, repeticoes: 12 },
 *    { numero_serie: 2, peso: 8, repeticoes: 12 },
 *    { numero_serie: 3, peso: 8, repeticoes: 15 }]
 * ou [] se o usuário nunca fez esse exercício antes.
 */
export async function buscarHistoricoSeries(exercicioId) {
  // 1. Encontra o "treino_exercicio" mais recente desse exercício QUE JÁ TEM
  //    pelo menos uma série registrada (series!inner força essa exigência).
  //    Sem isso, um treino_exercicio recém-criado (ex: por "duplicar treino",
  //    ainda sem séries) apareceria como "o mais recente" e a busca falharia
  //    silenciosamente, sempre retornando vazio.
  const { data: treinoExercicio, error: erro1 } = await supabase
    .from('treino_exercicios')
    .select('id, treinos!inner(data), series!inner(id)')
    .eq('exercicio_id', exercicioId)
    .order('data', { referencedTable: 'treinos', ascending: false })
    .limit(1)
    .maybeSingle()

  if (erro1) throw erro1
  if (!treinoExercicio) return []

  // 2. Busca TODAS as séries desse treino_exercicio, em ordem.
  const { data: series, error: erro2 } = await supabase
    .from('series')
    .select('numero_serie, peso, repeticoes')
    .eq('treino_exercicio_id', treinoExercicio.id)
    .order('numero_serie', { ascending: true })

  if (erro2) throw erro2
  return series
}
