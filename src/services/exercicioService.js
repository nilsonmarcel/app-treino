import { supabase } from './supabaseClient'
import { agruparSessoes, resumirExerciciosFeitos, buscarTodasAsPaginas } from '../utils/evolucao'
import { renumerarSeries } from '../utils/series'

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
 *   [{ numero_serie: 1, drop_ordem: 0, peso: 8, repeticoes: 12 },
 *    { numero_serie: 2, drop_ordem: 0, peso: 8, repeticoes: 12 },
 *    { numero_serie: 2, drop_ordem: 1, peso: 6, repeticoes: 10 }]   ← drop da 2ª
 * ou [] se o usuário nunca fez esse exercício antes.
 */
export async function buscarHistoricoSeries(exercicioId) {
  // 1. Encontra o "treino_exercicio" mais recente desse exercício QUE JÁ TEM
  //    pelo menos uma série registrada (series!inner força essa exigência).
  //    Sem isso, um treino_exercicio recém-criado (ex: por "duplicar treino",
  //    ainda sem séries) apareceria como "o mais recente" e a busca falharia
  //    silenciosamente, sempre retornando vazio.
  //    - Só treinos FINALIZADOS: o treino em andamento (que já tem séries
  //      depois de recarregar o app) não é "a última vez".
  //    - `order('treinos(data)')` ordena as LINHAS pela data do treino. A
  //      forma `order('data', { referencedTable: 'treinos' })` só ordena o
  //      objeto embutido; as linhas vinham sem ordem e o limit(1) pegava o
  //      primeiro treino gravado (o mais antigo), não o último.
  const { data: treinoExercicio, error: erro1 } = await supabase
    .from('treino_exercicios')
    .select('id, treinos!inner(data, finalizado), series!inner(id)')
    .eq('exercicio_id', exercicioId)
    .eq('treinos.finalizado', true)
    .order('treinos(data)', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (erro1) throw erro1
  if (!treinoExercicio) return []

  // 2. Busca TODAS as séries desse treino_exercicio, em ordem.
  const { data: series, error: erro2 } = await supabase
    .from('series')
    .select('numero_serie, drop_ordem, peso, repeticoes')
    .eq('treino_exercicio_id', treinoExercicio.id)
    .order('numero_serie', { ascending: true })
    .order('drop_ordem', { ascending: true })

  if (erro2) throw erro2
  // Renumera 1..n (sem buracos de séries removidas): a "2ª série da última
  // vez" é a 2ª que foi feita, não a que ficou salva com o número 2.
  return renumerarSeries(series)
}

/**
 * Busca nome/id de um exercício (cabeçalho da tela de histórico).
 */
export async function buscarExercicio(exercicioId) {
  const { data, error } = await supabase
    .from('exercicios')
    .select('id, nome')
    .eq('id', exercicioId)
    .single()

  if (error) throw error
  return data
}

/**
 * Todas as vezes que o usuário fez um exercício em treinos FINALIZADOS,
 * agrupadas em sessões (uma por treino), mais recente primeiro, com todas
 * as séries de cada sessão. Base da tela de histórico/evolução.
 */
export async function buscarHistoricoCompleto(exercicioId) {
  const linhas = await buscarTodasAsPaginas(async (de, ate) => {
    const { data, error } = await supabase
      .from('treino_exercicios')
      .select(
        'id, ordem, treinos!inner(id, data, nome, finalizado), series!inner(id, numero_serie, drop_ordem, peso, repeticoes)'
      )
      .eq('exercicio_id', exercicioId)
      .eq('treinos.finalizado', true)
      .order('id')
      .range(de, ate)

    if (error) throw error
    return data
  })
  return agruparSessoes(linhas)
}

/**
 * Lista os exercícios que o usuário já fez (em treinos finalizados e com
 * pelo menos uma série), com nº de sessões e data da última. Usada na
 * tela "Evolução".
 */
export async function listarExerciciosComHistorico() {
  // Uma linha por exercício feito em cada treino: passa de 1000 em menos de
  // um ano de uso, por isso a busca é paginada (ordem estável por id).
  const linhas = await buscarTodasAsPaginas(async (de, ate) => {
    const { data, error } = await supabase
      .from('treino_exercicios')
      .select('id, exercicios(id, nome), treinos!inner(id, data, finalizado), series!inner(id)')
      .eq('treinos.finalizado', true)
      .order('id')
      .range(de, ate)

    if (error) throw error
    return data
  })
  return resumirExerciciosFeitos(linhas)
}
