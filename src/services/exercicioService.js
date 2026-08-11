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
 * Busca a última série registrada pelo usuário para um exercício específico,
 * em qualquer treino anterior. Usada para pré-preencher peso/repetições
 * (reduz fricção no registro, um dos nossos diferenciais de produto).
 *
 * Feito em duas consultas simples (em vez de um join complexo) para manter
 * o código fácil de ler e depurar — otimização prematura aqui não vale a pena.
 */
export async function buscarUltimaCarga(exercicioId) {
  // 1. Encontra o "treino_exercicio" mais recente desse exercício,
  //    ordenando pela data do treino ao qual ele pertence.
  const { data: treinoExercicio, error: erro1 } = await supabase
    .from('treino_exercicios')
    .select('id, treinos!inner(data)')
    .eq('exercicio_id', exercicioId)
    .order('data', { referencedTable: 'treinos', ascending: false })
    .limit(1)
    .maybeSingle()

  if (erro1) throw erro1
  if (!treinoExercicio) return null

  // 2. Busca a última série registrada dentro desse treino_exercicio.
  const { data: serie, error: erro2 } = await supabase
    .from('series')
    .select('peso, repeticoes')
    .eq('treino_exercicio_id', treinoExercicio.id)
    .order('numero_serie', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (erro2) throw erro2
  return serie
}
