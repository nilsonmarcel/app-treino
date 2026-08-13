import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adicionarSerie } from '../../services/serieService'
import { removerExercicioDoTreino } from '../../services/treinoService'
import { LinhaSerie } from './LinhaSerie'

/**
 * Mostra um exercício do treino, suas séries já registradas, e um
 * formulário rápido para adicionar a próxima série. Os campos vêm
 * pré-preenchidos com a última carga usada (peso/reps), reduzindo
 * o número de toques necessários — nosso principal diferencial de UX.
 */
export function CardExercicio({
  treinoId,
  treinoExercicio,
  ultimaCarga,
  onSerieAdicionada,
  onSerieSubstituida,
  onSerieRemovidaLocalmente,
  onSerieAtualizadaLocalmente,
  onExercicioRemovido,
}) {
  const [peso, setPeso] = useState(ultimaCarga?.peso ?? '')
  const [repeticoes, setRepeticoes] = useState(ultimaCarga?.repeticoes ?? '')
  const [salvando, setSalvando] = useState(false)
  const [removendo, setRemovendo] = useState(false)
  const navigate = useNavigate()

  const series = treinoExercicio.series

  async function handleAdicionarSerie() {
    if (!peso || !repeticoes) return

    // UI otimista: mostra a série na tela IMEDIATAMENTE, sem esperar o
    // servidor confirmar. Isso elimina a demora percebida pelo usuário.
    const numeroSerie = series.length + 1
    const serieOtimista = {
      id: `temp-${Date.now()}`,
      peso: Number(peso),
      repeticoes: Number(repeticoes),
      numero_serie: numeroSerie,
    }
    onSerieAdicionada(treinoExercicio.id, serieOtimista)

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

  return (
    <div className="bg-superficie border border-borda rounded-xl p-4">
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-display text-lg font-semibold tracking-wide">
          {treinoExercicio.exercicios.nome}
        </h3>
        <div className="flex gap-3 shrink-0 ml-2">
          <button
            onClick={handleTrocarExercicio}
            className="text-texto-secundario hover:text-texto text-xs font-medium"
          >
            Trocar
          </button>
          <button
            onClick={handleRemoverExercicio}
            disabled={removendo}
            className="text-texto-secundario hover:text-acento text-xs font-medium disabled:opacity-40"
          >
            Remover
          </button>
        </div>
      </div>

      {series.length > 0 && (
        <div className="flex flex-col gap-2 mb-4">
          {series.map((serie) => (
            <LinhaSerie
              key={serie.id}
              serie={serie}
              onSerieAtualizada={handleSerieAtualizada}
              onSerieRemovida={handleSerieRemovida}
            />
          ))}
        </div>
      )}

      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <label className="text-xs text-texto-secundario mb-1 block">Peso (kg)</label>
          <input
            type="number"
            inputMode="decimal"
            step="0.5"
            min="0"
            value={peso}
            onChange={(e) => setPeso(e.target.value)}
            className="w-full rounded-lg bg-fundo border border-borda px-3 py-3
                       text-center font-display text-xl font-semibold
                       focus:outline-none focus:border-acento"
          />
        </div>
        <div className="flex-1">
          <label className="text-xs text-texto-secundario mb-1 block">Reps</label>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={repeticoes}
            onChange={(e) => setRepeticoes(e.target.value)}
            className="w-full rounded-lg bg-fundo border border-borda px-3 py-3
                       text-center font-display text-xl font-semibold
                       focus:outline-none focus:border-acento"
          />
        </div>
        <button
          onClick={handleAdicionarSerie}
          disabled={salvando || !peso || !repeticoes}
          className="rounded-lg bg-acento hover:bg-acento-hover disabled:opacity-40
                     text-white font-semibold px-4 py-3 h-[52px] shrink-0"
        >
          + Série
        </button>
      </div>
    </div>
  )
}
