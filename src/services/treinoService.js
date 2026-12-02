import { supabase } from './supabaseClient'
import { ordenarSeries } from '../utils/series'
import { ordemDeExibicao, planoDeCopia } from '../utils/exerciciosDoTreino'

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
 * Busca o último treino finalizado do usuário — usado para oferecer
 * a opção "Repetir treino" na Home.
 */
export async function buscarUltimoTreinoFinalizado() {
  const { data, error } = await supabase
    .from('treinos')
    .select('*')
    .eq('finalizado', true)
    .order('data', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return data
}

/**
 * Busca os dados de um treino específico (usado para exibir nome/data
 * no cabeçalho da tela de treino em andamento e no detalhe do histórico).
 */
export async function buscarTreino(treinoId) {
  const { data, error } = await supabase
    .from('treinos')
    .select('*')
    .eq('id', treinoId)
    .single()

  if (error) throw error
  return data
}

/**
 * Define/atualiza o nome de um treino (ex: "Treino A", "Peito e Tríceps").
 * Nome é opcional — treinos sem nome continuam identificados pela data.
 */
export async function renomearTreino(treinoId, nome) {
  const { data, error } = await supabase
    .from('treinos')
    .update({ nome })
    .eq('id', treinoId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Cria um novo treino (sessão) para o usuário logado.
 * O usuario_id é preenchido automaticamente pelo Supabase via RLS,
 * mas aqui precisamos informar explicitamente para o insert funcionar.
 */
export async function criarTreino(nome = null) {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('treinos')
    .insert({ usuario_id: user.id, finalizado: false, nome })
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
 * `grupoId` liga o exercício a outro em bi-set (null = exercício normal).
 */
export async function adicionarExercicioAoTreino(treinoId, exercicioId, ordem, grupoId = null) {
  const { data, error } = await supabase
    .from('treino_exercicios')
    .insert({ treino_id: treinoId, exercicio_id: exercicioId, ordem, grupo_id: grupoId })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Monta (mesmo `grupoId` nos dois) ou desfaz (`null`) um bi-set.
 */
export async function definirGrupo(treinoExercicioIds, grupoId) {
  const { error } = await supabase
    .from('treino_exercicios')
    .update({ grupo_id: grupoId })
    .in('id', treinoExercicioIds)

  if (error) throw error
}

/**
 * Troca o exercício de um item do treino, mantendo a mesma posição
 * (ordem) e as séries já registradas ficam associadas ao novo exercício.
 * Use com cuidado: se já havia séries registradas, elas passam a
 * pertencer ao novo exercício — por isso a interface deve confirmar
 * com o usuário antes de chamar isso quando já houver séries.
 */
export async function trocarExercicio(treinoExercicioId, novoExercicioId) {
  const { data, error } = await supabase
    .from('treino_exercicios')
    .update({ exercicio_id: novoExercicioId })
    .eq('id', treinoExercicioId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Remove um exercício inteiro do treino. Graças ao "on delete cascade"
 * definido no schema, todas as séries desse exercício são apagadas
 * automaticamente junto — não precisamos apagar cada série manualmente.
 */
export async function removerExercicioDoTreino(treinoExercicioId) {
  const { error } = await supabase
    .from('treino_exercicios')
    .delete()
    .eq('id', treinoExercicioId)

  if (error) throw error
}

/**
 * Cria um novo treino copiando a LISTA DE EXERCÍCIOS de um treino anterior,
 * na mesma ordem, com os bi-sets já montados. A `ordem` é renumerada 1..n
 * (treinos antigos podem ter ordem repetida). As séries (peso/reps) NÃO são
 * copiadas de propósito —
 * cada dia de treino deve registrar sua própria carga. O pré-preenchimento
 * com a última carga usada (buscarUltimaCarga) já resolve a conveniência
 * de não precisar redigitar o peso do zero.
 */
export async function duplicarTreino(treinoOrigemId) {
  const [treinoOrigem, exerciciosOrigem] = await Promise.all([
    buscarTreino(treinoOrigemId),
    listarExerciciosDoTreino(treinoOrigemId),
  ])

  // Copia o nome do treino de origem — assim, ao repetir um "Treino A",
  // o novo treino já nasce chamado "Treino A" também.
  const novoTreino = await criarTreino(treinoOrigem.nome)

  // Adiciona os exercícios em sequência, preservando a ordem original.
  // Feito um por um (não em paralelo) para garantir que a ordem final
  // no banco reflita exatamente a ordem do treino de origem.
  // Copia na ordem em que aparecem na tela (o par fica vizinho).
  for (const { exercicioId, ordem, grupoId } of planoDeCopia(ordemDeExibicao(exerciciosOrigem))) {
    await adicionarExercicioAoTreino(novoTreino.id, exercicioId, ordem, grupoId)
  }

  return novoTreino
}

/**
 * Lista os exercícios de um treino, já com o nome do exercício e
 * todas as séries registradas — tudo que a tela de "treino em
 * andamento" precisa para renderizar de uma vez só.
 */
export async function listarExerciciosDoTreino(treinoId) {
  const { data, error } = await supabase
    .from('treino_exercicios')
    .select(
      'id, ordem, grupo_id, exercicios(id, nome), series(id, peso, repeticoes, numero_serie, drop_ordem)'
    )
    .eq('treino_id', treinoId)
    .order('ordem', { ascending: true })
    .order('id', { ascending: true }) // desempate estável para ordem repetida

  if (error) throw error

  // Ordena as séries de cada exercício pelo número da série (drops logo
  // depois da série principal deles)
  return data.map((item) => ({
    ...item,
    series: ordenarSeries(item.series),
  }))
}
