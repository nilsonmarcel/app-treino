import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adicionarSerie } from '../../services/serieService'
import { removerExercicioDoTreino } from '../../services/treinoService'
import { LinhaSerie } from './LinhaSerie'
import { formatarTempo, lerDescanso, salvarDescanso } from '../../utils/descanso'

/**
 * Mostra um exercício do treino como uma tabela de séries:
 * Série | Anterior | Peso (kg) | Reps
 *
 * A coluna "Anterior" mostra o peso x reps daquela MESMA série (1ª, 2ª,
 * 3ª...) na última vez que esse exercício foi feito — não um valor único
 * repetido, já que treinos piramidais/degrau têm cargas diferentes por
 * série. Isso é o que permite o usuário se basear na série anterior.
 */
export function CardExercicio({
  treinoId,
  treinoExercicio,
  historico,
  onSerieAdicionada,
  onSerieSubstituida,
  onSerieRemovidaLocalmente,
  onSerieAtualizadaLocalmente,
  onExercicioRemovido,
  onDescansoIniciar,
}) {
  const series = treinoExercicio.series
  const proximoNumero = series.length + 1

  // Referência histórica para a PRÓXIMA série específica (ex: a 3ª série
  // de hoje se compara com a 3ª série da última vez, não com a última
  // série registrada de qualquer número).
  const historicoProximaSerie =
    historico.find((h) => h.numero_serie === proximoNumero) ||
    historico[historico.length - 1] ||
    null

  const [peso, setPeso] = useState(historicoProximaSerie?.peso ?? '')
  const [repeticoes, setRepeticoes] = useState(historicoProximaSerie?.repeticoes ?? '')
  const [salvando, setSalvando] = useState(false)
  const [removendo, setRemovendo] = useState(false)
  const exercicioId = treinoExercicio.exercicios.id
  const [descanso, setDescanso] = useState(() => lerDescanso(exercicioId))
  const [expandidoPeloUsuario, setExpandidoPeloUsuario] = useState(
    () => treinoExercicio.series.length === 0
  )
  const navigate = useNavigate()

  // Sempre que o número da próxima série mudar (ex: depois de adicionar
  // uma), atualiza o valor sugerido nos campos com base no histórico
  // daquele número específico de série.
  useEffect(() => {
    setPeso(historicoProximaSerie?.peso ?? '')
    setRepeticoes(historicoProximaSerie?.repeticoes ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proximoNumero])

  // Exercício sem série ainda não pode ser recolhido — não faria sentido
  // esconder a tabela do único exercício "em aberto".
  const expandido = series.length === 0 ? true : expandidoPeloUsuario

  const pesoMaximo = series.length > 0 ? Math.max(...series.map((s) => s.peso)) : null

  async function handleAdicionarSerie() {
    if (!peso || !repeticoes) return

    // UI otimista: mostra a série na tela IMEDIATAMENTE, sem esperar o
    // servidor confirmar. Isso elimina a demora percebida pelo usuário.
    const numeroSerie = proximoNumero
    const serieOtimista = {
      id: `temp-${Date.now()}`,
      peso: Number(peso),
      repeticoes: Number(repeticoes),
      numero_serie: numeroSerie,
    }
    onSerieAdicionada(treinoExercicio.id, serieOtimista)
    onDescansoIniciar?.(descanso)

    setSalvando(true)
    try {
      const serieSalva = await adicionarSerie(
        treinoExercicio.id,
        Number(peso),
        Number(repeticoes),
        numeroSerie
      )
      onSerieSubstituida(treinoExercicio.id, serieOtimista.id, serieSalva)
    } catch {
      onSerieRemovidaLocalmente(treinoExercicio.id, serieOtimista.id)
      alert('Não foi possível salvar a série. Verifique sua conexão e tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  function handleAjustarDescanso(delta) {
    setDescanso(salvarDescanso(exercicioId, descanso + delta))
  }

  function handleSerieAtualizada(serieAtualizada) {
    onSerieAtualizadaLocalmente(treinoExercicio.id, serieAtualizada)
  }

  function handleSerieRemovida(serieId) {
    onSerieRemovidaLocalmente(treinoExercicio.id, serieId)
  }

  async function handleRemoverExercicio() {
    const aviso =
      series.length > 0
        ? `Remover "${treinoExercicio.exercicios.nome}"? As ${series.length} série(s) registradas serão apagadas.`
        : `Remover "${treinoExercicio.exercicios.nome}" do treino?`

    if (!confirm(aviso)) return

    setRemovendo(true)
    try {
      await removerExercicioDoTreino(treinoExercicio.id)
      onExercicioRemovido(treinoExercicio.id)
    } catch {
      alert('Não foi possível remover o exercício. Tente novamente.')
      setRemovendo(false)
    }
  }

  function handleTrocarExercicio() {
    if (series.length > 0) {
      const confirmou = confirm(
        `Esse exercício já tem ${series.length} série(s) registradas. Ao trocar, as séries continuam salvas, mas passam a pertencer ao novo exercício. Deseja continuar?`
      )
      if (!confirmou) return
    }
    navigate(`/treino/${treinoId}/exercicios?trocar=${treinoExercicio.id}`)
  }

  const textoAnteriorProxima = historicoProximaSerie
    ? `${historicoProximaSerie.peso}x${historicoProximaSerie.repeticoes}`
    : '—'

  return (
    <div className="bg-superficie border border-borda rounded-xl p-4">
      <div className="flex items-start justify-between mb-3">
        <button
          onClick={() => series.length > 0 && setExpandidoPeloUsuario((v) => !v)}
          className="flex items-center gap-2 text-left flex-1 min-w-0"
        >
          {series.length > 0 && (
            <span
              className={`text-texto-secundario text-xs shrink-0 transition-transform ${
                expandido ? 'rotate-90' : ''
              }`}
            >
              ▶
            </span>
          )}
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold tracking-wide truncate">
              {treinoExercicio.exercicios.nome}
            </h3>
            {!expandido && (
              <p className="text-texto-secundario text-xs mt-0.5">
                {series.length} {series.length === 1 ? 'série' : 'séries'} · {pesoMaximo}kg máx
              </p>
            )}
          </div>
        </button>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          {/* Ícone em vez de texto: três rótulos não cabem ao lado do nome
              do exercício numa tela de celular. */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/exercicio/${treinoExercicio.exercicios.id}`)
            }}
            aria-label="Ver evolução do exercício"
            title="Evolução"
            className="text-texto-secundario hover:text-texto px-2 py-2 -my-2"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
                 strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 13l4-5 3 3 5-7" />
              <path d="M10 4h4v4" />
            </svg>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleTrocarExercicio()
            }}
            className="text-texto-secundario hover:text-texto text-xs font-medium px-1.5 py-2 -my-2"
          >
            Trocar
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleRemoverExercicio()
            }}
            disabled={removendo}
            className="text-texto-secundario hover:text-acento text-xs font-medium px-1.5 py-2 -my-2 disabled:opacity-40"
          >
            Remover
          </button>
        </div>
      </div>

      {expandido && (
        <div
          className="grid items-center gap-x-2 gap-y-2"
          style={{ gridTemplateColumns: '28px 56px 1fr 1fr 24px' }}
        >
          {/* Cabeçalho da tabela */}
          <div className="text-texto-secundario text-[11px] font-medium text-center">Série</div>
          <div className="text-texto-secundario text-[11px] font-medium text-center">
            Anterior
          </div>
          <div className="text-texto-secundario text-[11px] font-medium text-center">
            Peso (kg)
          </div>
          <div className="text-texto-secundario text-[11px] font-medium text-center">Reps</div>
          <div />

          {/* Séries já registradas */}
          {series.map((serie) => (
            <LinhaSerie
              key={serie.id}
              serie={serie}
              anterior={historico.find((h) => h.numero_serie === serie.numero_serie)}
              onSerieAtualizada={handleSerieAtualizada}
              onSerieRemovida={handleSerieRemovida}
            />
          ))}

          {/* Linha da próxima série, sempre editável */}
          <div className="text-texto-secundario text-sm text-center">{proximoNumero}</div>
          <div className="text-texto-secundario text-xs text-center">{textoAnteriorProxima}</div>
          <input
            type="number"
            inputMode="decimal"
            step="0.5"
            min="0"
            value={peso}
            onChange={(e) => setPeso(e.target.value)}
            className="w-full rounded-md bg-fundo border border-borda px-1 py-1.5
                       text-center font-display text-base focus:outline-none focus:border-acento"
          />
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={repeticoes}
            onChange={(e) => setRepeticoes(e.target.value)}
            className="w-full rounded-md bg-fundo border border-borda px-1 py-1.5
                       text-center font-display text-base focus:outline-none focus:border-acento"
          />
          <button
            onClick={handleAdicionarSerie}
            disabled={salvando || !peso || !repeticoes}
            aria-label="Adicionar série"
            className="text-acento text-center text-xl leading-none disabled:opacity-40"
          >
            +
          </button>
        </div>
      )}

      {expandido && (
        <div className="flex items-center justify-end gap-1 mt-3 text-xs text-texto-secundario">
          <span>Descanso</span>
          <button
            onClick={() => handleAjustarDescanso(-15)}
            aria-label="Diminuir descanso em 15 segundos"
            className="px-2 py-1.5 hover:text-texto"
          >
            −
          </button>
          <span className="font-display text-sm text-texto tabular-nums">{formatarTempo(descanso)}</span>
          <button
            onClick={() => handleAjustarDescanso(15)}
            aria-label="Aumentar descanso em 15 segundos"
            className="px-2 py-1.5 hover:text-texto"
          >
            +
          </button>
        </div>
      )}
    </div>
  )
}
