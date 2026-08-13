import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { listarExerciciosDoTreino, finalizarTreino } from '../services/treinoService'
import { buscarUltimaCarga } from '../services/exercicioService'
import { CardExercicio } from '../components/treino/CardExercicio'

export function TreinoAndamento() {
  const { treinoId } = useParams()
  const navigate = useNavigate()

  const [exerciciosDoTreino, setExerciciosDoTreino] = useState([])
  const [ultimasCargas, setUltimasCargas] = useState({})
  const [carregando, setCarregando] = useState(true)
  const [finalizando, setFinalizando] = useState(false)

  const carregarTreino = useCallback(async () => {
    const exercicios = await listarExerciciosDoTreino(treinoId)
    setExerciciosDoTreino(exercicios)

    // Para cada exercício sem série ainda, busca a última carga usada
    // (em treinos anteriores) para pré-preencher o formulário.
    const cargas = {}
    await Promise.all(
      exercicios
        .filter((item) => item.series.length === 0)
        .map(async (item) => {
          cargas[item.id] = await buscarUltimaCarga(item.exercicios.id)
        })
    )
    setUltimasCargas(cargas)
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

  const totalSeries = exerciciosDoTreino.reduce((total, item) => total + item.series.length, 0)

  return (
    <div className="min-h-screen px-4 py-6 pb-28">
      <div className="max-w-md mx-auto">
        <div className="mb-6">
          <p className="text-texto-secundario text-sm">Treino em andamento</p>
          <h1 className="font-display text-2xl font-semibold">
            {totalSeries} {totalSeries === 1 ? 'série' : 'séries'} registradas
          </h1>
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
                ultimaCarga={ultimasCargas[item.id]}
                onSerieAdicionada={handleSerieAdicionada}
                onSerieSubstituida={handleSerieSubstituida}
                onSerieRemovidaLocalmente={handleSerieRemovidaLocalmente}
                onSerieAtualizadaLocalmente={handleSerieAtualizadaLocalmente}
                onExercicioRemovido={handleExercicioRemovido}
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
