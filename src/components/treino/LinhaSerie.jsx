import { useState } from 'react'
import { atualizarSerie, removerSerie } from '../../services/serieService'

/**
 * Uma linha de série já registrada. Por padrão mostra peso x reps;
 * ao tocar, vira um formulário inline editável. Também permite remover.
 */
export function LinhaSerie({ serie, onSerieAtualizada, onSerieRemovida }) {
  const [editando, setEditando] = useState(false)
  const [peso, setPeso] = useState(serie.peso)
  const [repeticoes, setRepeticoes] = useState(serie.repeticoes)
  const [salvando, setSalvando] = useState(false)

  // Enquanto uma série ainda não foi confirmada pelo servidor (id temporário
  // da UI otimista), não faz sentido permitir editar/remover ainda.
  const éTemporaria = typeof serie.id === 'string' && serie.id.startsWith('temp-')

  async function handleSalvar() {
    if (!peso || !repeticoes) return
    setSalvando(true)
    try {
      const serieAtualizada = await atualizarSerie(serie.id, Number(peso), Number(repeticoes))
      onSerieAtualizada(serieAtualizada)
      setEditando(false)
    } catch {
      alert('Não foi possível salvar a alteração. Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  async function handleRemover() {
    if (!confirm(`Remover a série ${serie.numero_serie}?`)) return
    try {
      await removerSerie(serie.id)
      onSerieRemovida(serie.id)
    } catch {
      alert('Não foi possível remover a série. Tente novamente.')
    }
  }

  if (editando) {
    return (
      <div className="flex items-center gap-2 bg-fundo rounded-lg px-3 py-2">
        <span className="text-texto-secundario text-sm shrink-0 w-14">
          Série {serie.numero_serie}
        </span>
        <input
          type="number"
          inputMode="decimal"
          step="0.5"
          min="0"
          value={peso}
          onChange={(e) => setPeso(e.target.value)}
          className="w-16 rounded-md bg-superficie border border-borda px-2 py-1.5
                     text-center font-display text-base focus:outline-none focus:border-acento"
          autoFocus
        />
        <span className="text-texto-secundario text-sm">kg x</span>
        <input
          type="number"
          inputMode="numeric"
          min="0"
          value={repeticoes}
          onChange={(e) => setRepeticoes(e.target.value)}
          className="w-14 rounded-md bg-superficie border border-borda px-2 py-1.5
                     text-center font-display text-base focus:outline-none focus:border-acento"
        />
        <button
          onClick={handleSalvar}
          disabled={salvando}
          className="ml-auto text-acento text-sm font-semibold px-2 py-1.5 disabled:opacity-40"
        >
          Salvar
        </button>
        <button
          onClick={() => setEditando(false)}
          className="text-texto-secundario text-sm px-1"
        >
          Cancelar
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between bg-fundo rounded-lg px-3 py-2 text-sm">
      <button
        onClick={() => !éTemporaria && setEditando(true)}
        className="flex items-center justify-between flex-1 text-left"
      >
        <span className="text-texto-secundario">Série {serie.numero_serie}</span>
        <span className="font-display font-semibold text-base mr-3">
          {serie.peso}kg <span className="text-texto-secundario font-sans font-normal">x</span> {serie.repeticoes}
        </span>
      </button>
      {!éTemporaria && (
        <button
          onClick={handleRemover}
          aria-label="Remover série"
          className="text-texto-secundario hover:text-acento px-1 text-base leading-none"
        >
          ✕
        </button>
      )}
    </div>
  )
}
