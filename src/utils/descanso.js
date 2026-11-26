/**
 * Lógica do timer de descanso entre séries.
 *
 * O timer guarda o MOMENTO em que o descanso termina (timestamp), não um
 * contador. Assim, se o celular bloquear ou o app for para segundo plano
 * (o navegador pausa o JavaScript), o tempo restante continua certo quando
 * a tela volta.
 */

export const DESCANSO_PADRAO = 90
const DESCANSO_MINIMO = 15
const DESCANSO_MAXIMO = 600

const CHAVE_PREFERENCIAS = 'descanso-por-exercicio'
const CHAVE_TIMER_ATIVO = 'descanso-ativo'

/** Segundos que faltam até `fimEm` (ms), arredondando para cima. */
export function calcularRestante(fimEm, agora = Date.now()) {
  return Math.max(0, Math.ceil((fimEm - agora) / 1000))
}

/** 195 -> "03:15" */
export function formatarTempo(segundos) {
  const min = String(Math.floor(segundos / 60)).padStart(2, '0')
  const seg = String(segundos % 60).padStart(2, '0')
  return `${min}:${seg}`
}

/** Move o fim do descanso em `deltaSegundos`, sem deixá-lo antes de agora. */
export function ajustarFim(fimEm, deltaSegundos, agora = Date.now()) {
  return Math.max(agora, fimEm + deltaSegundos * 1000)
}

/** Garante um descanso válido (número, entre 15s e 10min). */
export function normalizarDescanso(valor) {
  const numero = Number(valor)
  if (valor === undefined || valor === null || Number.isNaN(numero)) return DESCANSO_PADRAO
  return Math.min(DESCANSO_MAXIMO, Math.max(DESCANSO_MINIMO, Math.round(numero)))
}

// ---- Persistência no aparelho (localStorage) ----

function lerJSON(chave, padrao) {
  try {
    return JSON.parse(localStorage.getItem(chave)) ?? padrao
  } catch {
    return padrao
  }
}

/** Descanso configurado para um exercício (padrão: 1:30). */
export function lerDescanso(exercicioId) {
  return normalizarDescanso(lerJSON(CHAVE_PREFERENCIAS, {})[exercicioId])
}

export function salvarDescanso(exercicioId, segundos) {
  const preferencias = lerJSON(CHAVE_PREFERENCIAS, {})
  preferencias[exercicioId] = normalizarDescanso(segundos)
  localStorage.setItem(CHAVE_PREFERENCIAS, JSON.stringify(preferencias))
  return preferencias[exercicioId]
}

/**
 * Timer em andamento, salvo para sobreviver à saída da tela do treino
 * (ex: abrir a evolução de um exercício e voltar). Formato:
 * { treinoId, fimEm, total }
 */
export function lerTimerAtivo() {
  return lerJSON(CHAVE_TIMER_ATIVO, null)
}

export function salvarTimerAtivo(timer) {
  if (timer) localStorage.setItem(CHAVE_TIMER_ATIVO, JSON.stringify(timer))
  else localStorage.removeItem(CHAVE_TIMER_ATIVO)
}
