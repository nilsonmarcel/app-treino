import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  listarExerciciosDoTreino,
  buscarTreinoEmAndamento,
  duplicarTreino,
} from '../services/treinoService'
import { supabase } from '../services/supabaseClient'
import { formatarDataHora } from '../utils/formatarData'
import { dropOrdemDe, renumerarSeries, seriesPrincipais } from '../utils/series'
import { montarBlocos } from '../utils/exerciciosDoTreino'
import { Button } from '../components/ui/Button'

export function DetalheTreino() {
  const { treinoId } = useParams()
  const navigate = useNavigate()

  const [treino, setTreino] = useState(null)
  const [exercicios, setExercicios] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [duplicando, setDuplicando] = useState(false)

  useEffect(() => {
    async function carregar() {
      const [{ data: dadosTreino }, exerciciosDoTreino] = await Promise.all([
        supabase.from('treinos').select('*').eq('id', treinoId).single(),
        listarExerciciosDoTreino(treinoId),
      ])
      setTreino(dadosTreino)
      setExercicios(exerciciosDoTreino)
      setCarregando(false)
    }
    carregar()
  }, [treinoId])

  async function handleRepetirEsteTreino() {
    setDuplicando(true)
    try {
      // Mesma proteção que já usamos na Home: nunca deixa criar um treino
      // novo se já existir um em andamento — evita duplicados acidentais.
      const emAndamento = await buscarTreinoEmAndamento()
      if (emAndamento) {
        navigate(`/treino/${emAndamento.id}`)
        return
      }
      const novoTreino = await duplicarTreino(treinoId)
      navigate(`/treino/${novoTreino.id}`)
    } finally {
      setDuplicando(false)
    }
  }

  // Drops fazem parte da série: não entram na contagem.
  const totalSeries = exercicios.reduce(
    (total, item) => total + seriesPrincipais(item.series).length,
    0
  )

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="max-w-md mx-auto">
        <button
          onClick={() => navigate('/historico')}
          className="text-texto-secundario text-sm mb-4"
        >
          ← Voltar ao histórico
        </button>

        {carregando ? (
          <p className="text-texto-secundario text-sm text-center py-8">Carregando...</p>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-display text-2xl font-semibold">
                {treino.nome || formatarDataHora(treino.data)}
              </h1>
              <p className="text-texto-secundario text-sm mt-1">
                {treino.nome && `${formatarDataHora(treino.data)} · `}
                {exercicios.length} {exercicios.length === 1 ? 'exercício' : 'exercícios'} · {totalSeries} {totalSeries === 1 ? 'série' : 'séries'}
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {montarBlocos(exercicios).map((bloco) =>
                bloco.tipo === 'unico' ? (
                  renderExercicio(bloco.itens[0])
                ) : (
                  <div
                    key={bloco.grupoId}
                    className="rounded-2xl border border-acento/60 p-1.5 flex flex-col gap-1.5"
                  >
                    <span className="px-2 pt-1 font-display text-xs font-semibold tracking-widest uppercase text-acento">
                      Bi-set
                    </span>
                    {bloco.itens.map(renderExercicio)}
                  </div>
                )
              )}
            </div>

            <div className="mt-6">
              <Button onClick={handleRepetirEsteTreino} disabled={duplicando}>
                {duplicando ? 'Preparando...' : 'Repetir este treino'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )

  function renderExercicio(item) {
    return (
      <div
        key={item.id}
        className="bg-superficie border border-borda rounded-xl p-4"
      >
        <button
          onClick={() => navigate(`/exercicio/${item.exercicios.id}`)}
          className="flex items-center justify-between w-full text-left mb-3 group"
        >
          <h3 className="font-display text-lg font-semibold tracking-wide group-hover:text-acento transition-colors">
            {item.exercicios.nome}
          </h3>
          <span className="text-texto-secundario text-xs shrink-0 ml-2">Evolução →</span>
        </button>
        <div className="flex flex-col gap-2">
          {/* Renumera 1..n: o número salvo tem buracos quando uma
              série foi removida. Drops seguem a série-pai. */}
          {renumerarSeries(item.series).map((serie) => {
            const éDrop = dropOrdemDe(serie) > 0
            return (
              <div
                key={serie.id}
                className={`flex items-center justify-between rounded-lg px-3 text-sm ${
                  éDrop ? 'ml-6 py-1.5 border border-borda' : 'bg-fundo py-2'
                }`}
              >
                <span className="text-texto-secundario">
                  {éDrop ? '↳ Drop' : `Série ${serie.numero_serie}`}
                </span>
                <span
                  className={`font-display text-base ${éDrop ? 'font-medium' : 'font-semibold'}`}
                >
                  {serie.peso}kg <span className="text-texto-secundario font-sans font-normal">x</span> {serie.repeticoes}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }
}
