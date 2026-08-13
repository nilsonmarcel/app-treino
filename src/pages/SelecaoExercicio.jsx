import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { listarGruposMusculares, listarExercicios } from '../services/exercicioService'
import {
  adicionarExercicioAoTreino,
  listarExerciciosDoTreino,
  trocarExercicio,
} from '../services/treinoService'

export function SelecaoExercicio() {
  const { treinoId } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Se veio de "Trocar exercício", esse parâmetro traz o id do item
  // do treino que deve ser substituído, em vez de adicionar um novo.
  const treinoExercicioParaTrocar = searchParams.get('trocar')

  const [grupos, setGrupos] = useState([])
  const [grupoSelecionado, setGrupoSelecionado] = useState(null)
  const [exercicios, setExercicios] = useState([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    async function carregar() {
      const [listaGrupos, listaExercicios] = await Promise.all([
        listarGruposMusculares(),
        listarExercicios(),
      ])
      setGrupos(listaGrupos)
      setExercicios(listaExercicios)
      setCarregando(false)
    }
    carregar()
  }, [])

  async function handleSelecionar(exercicioId) {
    if (treinoExercicioParaTrocar) {
      await trocarExercicio(treinoExercicioParaTrocar, exercicioId)
    } else {
      // Descobre a próxima "ordem" com base em quantos exercícios já existem no treino
      const exerciciosDoTreino = await listarExerciciosDoTreino(treinoId)
      await adicionarExercicioAoTreino(treinoId, exercicioId, exerciciosDoTreino.length + 1)
    }
    navigate(`/treino/${treinoId}`)
  }

  const exerciciosFiltrados = exercicios.filter((ex) => {
    const passaGrupo = !grupoSelecionado || ex.grupo_muscular_id === grupoSelecionado
    const passaBusca = ex.nome.toLowerCase().includes(busca.toLowerCase())
    return passaGrupo && passaBusca
  })

  return (
    <div className="min-h-screen px-4 py-6 pb-10">
      <div className="max-w-md mx-auto">
        <button
          onClick={() => navigate(`/treino/${treinoId}`)}
          className="text-texto-secundario text-sm mb-4"
        >
          ← Voltar
        </button>

        <h1 className="font-display text-xl font-semibold mb-4">
          {treinoExercicioParaTrocar ? 'Trocar exercício' : 'Adicionar exercício'}
        </h1>

        <input
          type="text"
          placeholder="Buscar exercício..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="w-full rounded-lg bg-superficie border border-borda px-4 py-3 mb-3
                     text-texto placeholder:text-texto-secundario/60
                     focus:outline-none focus:border-acento"
        />

        <div className="flex gap-2 overflow-x-auto pb-3 mb-2 -mx-1 px-1">
          <button
            onClick={() => setGrupoSelecionado(null)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium border ${
              !grupoSelecionado
                ? 'bg-acento border-acento text-white'
                : 'border-borda text-texto-secundario'
            }`}
          >
            Todos
          </button>
          {grupos.map((grupo) => (
            <button
              key={grupo.id}
              onClick={() => setGrupoSelecionado(grupo.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium border ${
                grupoSelecionado === grupo.id
                  ? 'bg-acento border-acento text-white'
                  : 'border-borda text-texto-secundario'
              }`}
            >
              {grupo.nome}
            </button>
          ))}
        </div>

        {carregando ? (
          <p className="text-texto-secundario text-sm text-center py-8">Carregando...</p>
        ) : (
          <div className="flex flex-col gap-2">
            {exerciciosFiltrados.map((exercicio) => (
              <button
                key={exercicio.id}
                onClick={() => handleSelecionar(exercicio.id)}
                className="text-left bg-superficie border border-borda rounded-lg px-4 py-3.5
                           hover:border-acento transition-colors"
              >
                {exercicio.nome}
              </button>
            ))}
            {exerciciosFiltrados.length === 0 && (
              <p className="text-texto-secundario text-sm text-center py-8">
                Nenhum exercício encontrado.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
