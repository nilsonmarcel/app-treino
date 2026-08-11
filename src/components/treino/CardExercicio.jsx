import { useState } from 'react'
import { adicionarSerie } from '../../services/serieService'

/**
 * Mostra um exercício do treino, suas séries já registradas, e um
 * formulário rápido para adicionar a próxima série. Os campos vêm
 * pré-preenchidos com a última carga usada (peso/reps), reduzindo
 * o número de toques necessários — nosso principal diferencial de UX.
 */
export function CardExercicio({ treinoExercicio, ultimaCarga, onSerieAdicionada }) {
  const [peso, setPeso] = useState(ultimaCarga?.peso ?? '')
  const [repeticoes, setRepeticoes] = useState(ultimaCarga?.repeticoes ?? '')
  const [salvando, setSalvando] = useState(false)

  const series = treinoExercicio.series

  async function handleAdicionarSerie() {
    if (!peso || !repeticoes) return
    setSalvando(true)
    try {
      const novaSerie = await adicionarSerie(
        treinoExercicio.id,
        Number(peso),
        Number(repeticoes),
        series.length + 1
      )
      onSerieAdicionada(treinoExercicio.id, novaSerie)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="bg-superficie border border-borda rounded-xl p-4">
      <h3 className="font-display text-lg font-semibold tracking-wide mb-3">
        {treinoExercicio.exercicios.nome}
      </h3>

      {series.length > 0 && (
        <div className="flex flex-col gap-2 mb-4">
          {series.map((serie) => (
            <div
              key={serie.id}
              className="flex items-center justify-between bg-fundo rounded-lg px-3 py-2 text-sm"
            >
              <span className="text-texto-secundario">Série {serie.numero_serie}</span>
              <span className="font-display font-semibold text-base">
                {serie.peso}kg <span className="text-texto-secundario font-sans font-normal">x</span> {serie.repeticoes}
              </span>
            </div>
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
