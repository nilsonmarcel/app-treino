import { formatarTempo } from '../../utils/descanso'

/**
 * Barra do timer de descanso, mostrada acima da barra fixa do treino
 * enquanto um descanso está correndo.
 */
export function BarraDescanso({ restante, total, onAjustar, onPular }) {
  const progresso = total > 0 ? Math.min(1, restante / total) : 0

  return (
    <div className="bg-superficie-alta border border-borda rounded-xl px-4 pt-3 pb-3 mb-3"
         role="timer" aria-label={`Descanso: ${formatarTempo(restante)} restantes`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-texto-secundario text-xs uppercase tracking-wide w-16">Descanso</span>
        <div className="flex items-center gap-3">
          <button onClick={() => onAjustar(-15)} className="text-acento text-sm font-semibold px-2 py-2">
            −15s
          </button>
          <span className="font-display text-3xl font-semibold tabular-nums">
            {formatarTempo(restante)}
          </span>
          <button onClick={() => onAjustar(15)} className="text-acento text-sm font-semibold px-2 py-2">
            +15s
          </button>
        </div>
        <button onClick={onPular} className="text-acento text-sm font-semibold w-16 text-right py-2">
          Pular
        </button>
      </div>
      <div className="h-1.5 bg-borda rounded-full mt-2 overflow-hidden">
        <div
          className="h-full bg-acento rounded-full transition-[width] duration-300 ease-linear"
          style={{ width: `${progresso * 100}%` }}
        />
      </div>
    </div>
  )
}
