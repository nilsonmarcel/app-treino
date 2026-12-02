import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adicionarSerie } from '../../services/serieService'
import { removerExercicioDoTreino } from '../../services/treinoService'
import { LinhaSerie } from './LinhaSerie'
import { formatarTempo, lerDescanso, salvarDescanso } from '../../utils/descanso'
import {
  dropOrdemDe,
  dropsDa,
  encontrarAnterior,
  ordenarSeries,
  proximoNumeroSerie,
  seriesPrincipais,
  sugestaoProximaSerie,
} from '../../utils/series'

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
  podeJuntarComProximo = false,
  onJuntarComProximo,
}) {
  // Drops (etapas de drop-set) ficam logo abaixo da série principal deles e
  // não contam como série: numeração e contadores usam só as principais.
  const series = ordenarSeries(treinoExercicio.series)
  const principais = seriesPrincipais(series)
  const proximoNumero = proximoNumeroSerie(series)

  // Referência histórica para a PRÓXIMA série específica (ex: a 3ª série
  // de hoje se compara com a 3ª série da última vez, não com a última
  // série registrada de qualquer número).
  const historicoProximaSerie = sugestaoProximaSerie(historico, proximoNumero)

  // Drop só entra na última série principal: é feito logo depois dela, sem
  // descanso. A próxima etapa é a maior já usada + 1 (remover um drop do
  // meio não pode fazer o próximo repetir uma etapa existente).
  const ultimaPrincipal = principais[principais.length - 1] ?? null
  const dropsDaUltima = ultimaPrincipal ? dropsDa(series, ultimaPrincipal.numero_serie) : []
  const proximoDropOrdem =
    dropsDaUltima.length > 0 ? Math.max(...dropsDaUltima.map(dropOrdemDe)) + 1 : 1
  const anteriorProximoDrop = ultimaPrincipal
    ? encontrarAnterior(historico, ultimaPrincipal.numero_serie, proximoDropOrdem)
    : null

  const [peso, setPeso] = useState(historicoProximaSerie?.peso ?? '')
  const [repeticoes, setRepeticoes] = useState(historicoProximaSerie?.repeticoes ?? '')
  const [salvando, setSalvando] = useState(false)
  const [dropAberto, setDropAberto] = useState(false)
  const [pesoDrop, setPesoDrop] = useState('')
  const [repsDrop, setRepsDrop] = useState('')
  const [salvandoDrop, setSalvandoDrop] = useState(false)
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

  // Mesma ideia para o próximo drop: sugere a mesma etapa da última vez
  // (vazio se não houver).
  const chaveProximoDrop = `${ultimaPrincipal?.numero_serie}:${proximoDropOrdem}`
  useEffect(() => {
    setPesoDrop(anteriorProximoDrop?.peso ?? '')
    setRepsDrop(anteriorProximoDrop?.repeticoes ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveProximoDrop])

  // Exercício sem série ainda não pode ser recolhido — não faria sentido
  // esconder a tabela do único exercício "em aberto".
  const expandido = principais.length === 0 ? true : expandidoPeloUsuario

  const pesoMaximo = series.length > 0 ? Math.max(...series.map((s) => s.peso)) : null

  // UI otimista: mostra a série (ou o drop) na tela IMEDIATAMENTE, sem
  // esperar o servidor confirmar. Isso elimina a demora percebida pelo
  // usuário. Também (re)inicia o descanso: depois de um drop, o descanso
  // conta a partir da última etapa.
  async function salvarComUiOtimista(pesoNovo, repsNovas, numeroSerie, dropOrdem, setOcupado) {
    const serieOtimista = {
      id: `temp-${Date.now()}`,
      peso: Number(pesoNovo),
      repeticoes: Number(repsNovas),
      numero_serie: numeroSerie,
      drop_ordem: dropOrdem,
    }
    onSerieAdicionada(treinoExercicio.id, serieOtimista)
    // Quem decide se o descanso começa é o treino (num bi-set, só depois do
    // par); o card só informa o que foi salvo.
    onDescansoIniciar?.(descanso, {
      treinoExercicioId: treinoExercicio.id,
      novaPrincipal: dropOrdem === 0,
    })

    setOcupado(true)
    try {
      const serieSalva = await adicionarSerie(
        treinoExercicio.id,
        Number(pesoNovo),
        Number(repsNovas),
        numeroSerie,
        dropOrdem
      )
      onSerieSubstituida(treinoExercicio.id, serieOtimista.id, serieSalva)
    } catch {
      onSerieRemovidaLocalmente(treinoExercicio.id, serieOtimista.id)
      alert('Não foi possível salvar a série. Verifique sua conexão e tente novamente.')
    } finally {
      setOcupado(false)
    }
  }

  function handleAdicionarSerie() {
    if (!peso || !repeticoes) return
    setDropAberto(false)
    salvarComUiOtimista(peso, repeticoes, proximoNumero, 0, setSalvando)
  }

  function handleAdicionarDrop() {
    if (!ultimaPrincipal || !pesoDrop || !repsDrop) return
    // A linha continua aberta para mais uma etapa de drop.
    salvarComUiOtimista(
      pesoDrop,
      repsDrop,
      ultimaPrincipal.numero_serie,
      proximoDropOrdem,
      setSalvandoDrop
    )
  }

  function handleAjustarDescanso(delta) {
    setDescanso(salvarDescanso(exercicioId, descanso + delta))
  }

  function handleSerieAtualizada(serieAtualizada) {
    onSerieAtualizadaLocalmente(treinoExercicio.id, serieAtualizada)
  }

  function handleSerieRemovida(serieId) {
    // Remover uma série principal apaga os drops dela junto (no banco, via
    // LinhaSerie); aqui tira os mesmos drops da tela.
    const removida = series.find((s) => s.id === serieId)
    const dropsJunto =
      removida && dropOrdemDe(removida) === 0 ? dropsDa(series, removida.numero_serie) : []
    for (const id of [serieId, ...dropsJunto.map((d) => d.id)]) {
      onSerieRemovidaLocalmente(treinoExercicio.id, id)
    }
  }

  async function handleRemoverExercicio() {
    const aviso =
      principais.length > 0
        ? `Remover "${treinoExercicio.exercicios.nome}"? As ${principais.length} série(s) registradas serão apagadas.`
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
    if (principais.length > 0) {
      const confirmou = confirm(
        `Esse exercício já tem ${principais.length} série(s) registradas. Ao trocar, as séries continuam salvas, mas passam a pertencer ao novo exercício. Deseja continuar?`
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
          onClick={() => principais.length > 0 && setExpandidoPeloUsuario((v) => !v)}
          className="flex items-center gap-2 text-left flex-1 min-w-0"
        >
          {principais.length > 0 && (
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
                {principais.length} {principais.length === 1 ? 'série' : 'séries'} · {pesoMaximo}kg máx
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
              treinoExercicioId={treinoExercicio.id}
              quantidadeDrops={
                dropOrdemDe(serie) === 0 ? dropsDa(series, serie.numero_serie).length : 0
              }
              anterior={encontrarAnterior(historico, serie.numero_serie, dropOrdemDe(serie))}
              onSerieAtualizada={handleSerieAtualizada}
              onSerieRemovida={handleSerieRemovida}
            />
          ))}

          {/* Drop-set: etapa extra da última série, sem descanso */}
          {ultimaPrincipal && dropAberto && (
            <>
              <div className="text-texto-secundario text-sm text-center">↳</div>
              <div className="text-texto-secundario text-xs text-center">
                {anteriorProximoDrop
                  ? `${anteriorProximoDrop.peso}x${anteriorProximoDrop.repeticoes}`
                  : '—'}
              </div>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                value={pesoDrop}
                onChange={(e) => setPesoDrop(e.target.value)}
                aria-label="Peso do drop"
                className="w-full rounded-md bg-fundo border border-borda px-1 py-1.5
                           text-center font-display text-base focus:outline-none focus:border-acento"
              />
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={repsDrop}
                onChange={(e) => setRepsDrop(e.target.value)}
                aria-label="Repetições do drop"
                className="w-full rounded-md bg-fundo border border-borda px-1 py-1.5
                           text-center font-display text-base focus:outline-none focus:border-acento"
              />
              <button
                onClick={handleAdicionarDrop}
                disabled={salvandoDrop || !pesoDrop || !repsDrop}
                aria-label="Adicionar drop"
                className="text-acento text-center text-xl leading-none disabled:opacity-40"
              >
                +
              </button>
            </>
          )}
          {ultimaPrincipal && (
            <button
              onClick={() => setDropAberto((v) => !v)}
              style={{ gridColumn: '1 / -1' }}
              className="justify-self-start text-acento text-xs font-medium py-1 -my-1"
            >
              {dropAberto ? 'Fechar drop' : `+ Drop na série ${ultimaPrincipal.numero_serie}`}
            </button>
          )}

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
          {podeJuntarComProximo && (
            <button
              onClick={onJuntarComProximo}
              className="mr-auto text-acento font-medium py-1.5"
            >
              Bi-set com o próximo
            </button>
          )}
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
