import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  listarExerciciosDoTreino,
  finalizarTreino,
  buscarTreino,
  renomearTreino,
} from '../services/treinoService'
import { buscarHistoricoSeries } from '../services/exercicioService'
import { CardExercicio } from '../components/treino/CardExercicio'
import { BarraDescanso } from '../components/treino/BarraDescanso'
import { useTimerDescanso } from '../hooks/useTimerDescanso'
import { seriesPrincipais } from '../utils/series'

export function TreinoAndamento() {
  const { treinoId } = useParams()
  const navigate = useNavigate()

  const [treino, setTreino] = useState(null)
  const [exerciciosDoTreino, setExerciciosDoTreino] = useState([])
  const [historicos, setHistoricos] = useState({})
  const [carregando, setCarregando] = useState(true)
  const [finalizando, setFinalizando] = useState(false)
  const [editandoNome, setEditandoNome] = useState(false)
  const [nomeEmEdicao, setNomeEmEdicao] = useState('')
  const [salvandoNome, setSalvandoNome] = useState(false)
  const descanso = useTimerDescanso(treinoId)

  const carregarTreino = useCallback(async () => {
    const [dadosTreino, exercicios] = await Promise.all([
      buscarTreino(treinoId),
      listarExerciciosDoTreino(treinoId),
    ])
    setTreino(dadosTreino)
    setExerciciosDoTreino(exercicios)

    // Busca o histórico de séries (por número) de TODOS os exercícios do
    // treino — não só os vazios — porque a coluna "Anterior" deve continuar
    // visível como referência mesmo depois que você já registrou alguma série.
    const historicosPorExercicio = {}
    await Promise.all(
      exercicios.map(async (item) => {
        historicosPorExercicio[item.id] = await buscarHistoricoSeries(item.exercicios.id)
      })
    )
    setHistoricos(historicosPorExercicio)
    setCarregando(false)
  }, [treinoId])

  useEffect(() => {
    carregarTreino()
  }, [carregarTreino])

  function handleSerieAdicionada(treinoExercicioId, novaSerie) {
    setExerciciosDoTreino((atual) =>
      atual.map((item) =>
        item.id === treinoExercicioId
          ? { ...item, series: [...item.series, novaSerie] }
          : item
      )
    )
  }

  function handleSerieSubstituida(treinoExercicioId, idTemporario, serieReal) {
    setExerciciosDoTreino((atual) =>
      atual.map((item) =>
        item.id === treinoExercicioId
          ? {
              ...item,
              series: item.series.map((s) => (s.id === idTemporario ? serieReal : s)),
            }
          : item
      )
    )
  }

  function handleSerieRemovidaLocalmente(treinoExercicioId, idTemporario) {
    setExerciciosDoTreino((atual) =>
      atual.map((item) =>
        item.id === treinoExercicioId
          ? { ...item, series: item.series.filter((s) => s.id !== idTemporario) }
          : item
      )
    )
  }

  function handleSerieAtualizadaLocalmente(treinoExercicioId, serieAtualizada) {
    setExerciciosDoTreino((atual) =>
      atual.map((item) =>
        item.id === treinoExercicioId
          ? {
              ...item,
              series: item.series.map((s) =>
                s.id === serieAtualizada.id ? serieAtualizada : s
              ),
            }
          : item
      )
    )
  }

  function handleExercicioRemovido(treinoExercicioId) {
    setExerciciosDoTreino((atual) => atual.filter((item) => item.id !== treinoExercicioId))
  }

  function handleAbrirEdicaoNome() {
    setNomeEmEdicao(treino.nome || '')
    setEditandoNome(true)
  }

  async function handleSalvarNome() {
    setSalvandoNome(true)
    try {
      const nomeFinal = nomeEmEdicao.trim() || null
      const treinoAtualizado = await renomearTreino(treinoId, nomeFinal)
      setTreino(treinoAtualizado)
      setEditandoNome(false)
    } catch {
      alert('Não foi possível salvar o nome. Tente novamente.')
    } finally {
      setSalvandoNome(false)
    }
  }

  async function handleFinalizar() {
    setFinalizando(true)
    try {
      await finalizarTreino(treinoId)
      navigate('/')
    } catch (err) {
      alert('Não foi possível finalizar o treino. Verifique sua conexão e tente novamente.')
    } finally {
      setFinalizando(false)
    }
  }

  // Drops fazem parte da série: não entram na contagem.
  const totalSeries = exerciciosDoTreino.reduce(
    (total, item) => total + seriesPrincipais(item.series).length,
    0
  )

  return (
    <div className={`min-h-screen px-4 py-6 ${descanso.ativo ? 'pb-52' : 'pb-28'}`}>
      <div className="max-w-md mx-auto">
        <div className="mb-6">
          {editandoNome ? (
            <div className="flex gap-2 items-center">
              <input
                type="text"
                value={nomeEmEdicao}
                onChange={(e) => setNomeEmEdicao(e.target.value)}
                placeholder="Ex: Treino A, Peito e Tríceps..."
                autoFocus
                className="flex-1 rounded-lg bg-superficie border border-borda px-3 py-2
                           font-display text-lg focus:outline-none focus:border-acento"
              />
              <button
                onClick={handleSalvarNome}
                disabled={salvandoNome}
                className="text-acento text-sm font-semibold px-2 disabled:opacity-40"
              >
                Salvar
              </button>
              <button
                onClick={() => setEditandoNome(false)}
                className="text-texto-secundario text-sm px-1"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button onClick={handleAbrirEdicaoNome} className="text-left">
              <p className="text-texto-secundario text-sm">
                {treino?.nome ? 'Treino em andamento' : 'Toque para nomear este treino'}
              </p>
              <h1 className="font-display text-2xl font-semibold">
                {treino?.nome ||
                  `${totalSeries} ${totalSeries === 1 ? 'série' : 'séries'} registradas`}
              </h1>
            </button>
          )}
        </div>

        {carregando ? (
          <p className="text-texto-secundario text-sm text-center py-8">Carregando...</p>
        ) : (
          <div className="flex flex-col gap-4">
            {exerciciosDoTreino.map((item) => (
              <CardExercicio
                key={item.id}
                treinoId={treinoId}
                treinoExercicio={item}
                historico={historicos[item.id] || []}
                onSerieAdicionada={handleSerieAdicionada}
                onSerieSubstituida={handleSerieSubstituida}
                onSerieRemovidaLocalmente={handleSerieRemovidaLocalmente}
                onSerieAtualizadaLocalmente={handleSerieAtualizadaLocalmente}
                onExercicioRemovido={handleExercicioRemovido}
                onDescansoIniciar={descanso.iniciar}
              />
            ))}

            {exerciciosDoTreino.length === 0 && (
              <p className="text-texto-secundario text-sm text-center py-8">
                Nenhum exercício adicionado ainda. Toque em "+ Adicionar exercício" abaixo.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Barra fixa inferior: ações principais sempre acessíveis com o polegar */}
      <div className="fixed bottom-0 left-0 right-0 bg-fundo border-t border-borda p-4">
        {descanso.ativo && (
          <div className="max-w-md mx-auto">
            <BarraDescanso
              restante={descanso.restante}
              total={descanso.total}
              onAjustar={descanso.ajustar}
              onPular={descanso.pular}
            />
          </div>
        )}
        <div className="max-w-md mx-auto flex gap-3">
          <button
            onClick={() => navigate(`/treino/${treinoId}/exercicios`)}
            className="flex-1 rounded-lg border border-borda text-texto font-semibold py-3.5
                       hover:border-acento transition-colors"
          >
            + Adicionar exercício
          </button>
          <button
            onClick={handleFinalizar}
            disabled={finalizando || totalSeries === 0}
            className="flex-1 rounded-lg bg-acento hover:bg-acento-hover disabled:opacity-40
                       text-white font-semibold py-3.5"
          >
            {finalizando ? 'Salvando...' : 'Finalizar treino'}
          </button>
        </div>
      </div>
    </div>
  )
}
