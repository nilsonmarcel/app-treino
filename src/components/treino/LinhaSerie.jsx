import { useState } from 'react'
import { atualizarSerie, removerSerie } from '../../services/serieService'

/**
 * Uma linha da "tabela de séries" de um exercício. Renderiza como células
 * de grid soltas (sem wrapper próprio) para se alinhar com o cabeçalho
 * (Série | Anterior | Peso | Reps) definido no componente pai.
 */
export function LinhaSerie({ serie, anterior, onSerieAtualizada, onSerieRemovida }) {
  const [editando, setEditando] = useState(false)
  const [peso, setPeso] = useState(serie.peso)
  const [repeticoes, setRepeticoes] = useState(serie.repeticoes)
  const [salvando, setSalvando] = useState(false)

  // Enquanto uma série ainda não foi confirmada pelo servidor (id temporário
  // da UI otimista), não faz sentido permitir editar/remover ainda.
  const éTemporaria = typeof serie.id === 'string' && serie.id.startsWith('temp-')

  const textoAnterior = anterior ? `${anterior.peso}x${anterior.repeticoes}` : '—'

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

  return (
    <>
      <div className="text-texto-secundario text-sm text-center">{serie.numero_serie}</div>
      <div className="text-texto-secundario text-xs text-center">{textoAnterior}</div>

      {editando ? (
        <>
          <input
            type="number"
            inputMode="decimal"
            step="0.5"
            min="0"
            value={peso}
            onChange={(e) => setPeso(e.target.value)}
            autoFocus
            className="w-full rounded-md bg-fundo border border-acento px-1 py-1.5
                       text-center font-display text-base focus:outline-none"
          />
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={repeticoes}
            onChange={(e) => setRepeticoes(e.target.value)}
            className="w-full rounded-md bg-fundo border border-acento px-1 py-1.5
                       text-center font-display text-base focus:outline-none"
          />
          <button
            onClick={handleSalvar}
            disabled={salvando}
            aria-label="Salvar série"
            className="text-acento text-center text-lg leading-none disabled:opacity-40"
          >
            ✓
          </button>
        </>
      ) : (
        <>
          <button
            onClick={() => !éTemporaria && setEditando(true)}
            className="font-display font-semibold text-base text-center py-1.5 rounded-md
                       hover:bg-fundo transition-colors"
          >
            {serie.peso}
          </button>
          <button
            onClick={() => !éTemporaria && setEditando(true)}
            className="font-display font-semibold text-base text-center py-1.5 rounded-md
                       hover:bg-fundo transition-colors"
          >
            {serie.repeticoes}
          </button>
          {éTemporaria ? (
            <div />
          ) : (
            <button
              onClick={handleRemover}
              aria-label="Remover série"
              className="text-texto-secundario hover:text-acento text-center leading-none"
            >
              ✕
            </button>
          )}
        </>
      )}
    </>
  )
}
