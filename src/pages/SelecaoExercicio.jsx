import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { listarGruposMusculares, listarExercicios, criarExercicio } from '../services/exercicioService'
import {
  adicionarExercicioAoTreino,
  listarExerciciosDoTreino,
  trocarExercicio,
} from '../services/treinoService'
import { proximaOrdem } from '../utils/exerciciosDoTreino'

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
  const [criandoExercicio, setCriandoExercicio] = useState(false)
  const [novoGrupoId, setNovoGrupoId] = useState('')
  const [salvandoNovo, setSalvandoNovo] = useState(false)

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
      // Próxima "ordem" = maior ordem + 1 (a quantidade repetiria uma ordem
      // já usada depois de remover um exercício)
      const exerciciosDoTreino = await listarExerciciosDoTreino(treinoId)
      await adicionarExercicioAoTreino(treinoId, exercicioId, proximaOrdem(exerciciosDoTreino))
    }
    navigate(`/treino/${treinoId}`)
  }

  async function handleCriarExercicio(e) {
    e.preventDefault()
    if (!busca.trim() || !novoGrupoId) return

    setSalvandoNovo(true)
    try {
      const novoExercicio = await criarExercicio(busca.trim(), novoGrupoId)
      // Já usa o exercício recém-criado direto no treino — é isso que o
      // usuário queria ao chegar até aqui, não só cadastrar por cadastrar.
      await handleSelecionar(novoExercicio.id)
    } catch {
      alert('Não foi possível criar o exercício. Tente novamente.')
      setSalvandoNovo(false)
    }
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
                           hover:border-acento transition-colors flex items-center justify-between"
              >
                <span>{exercicio.nome}</span>
                {exercicio.usuario_id && (
                  <span className="text-texto-secundario text-xs shrink-0 ml-2">Meu</span>
                )}
              </button>
            ))}

            {exerciciosFiltrados.length === 0 && (
              <p className="text-texto-secundario text-sm text-center py-4">
                Nenhum exercício encontrado.
              </p>
            )}

            {!criandoExercicio ? (
              <button
                onClick={() => setCriandoExercicio(true)}
                className="text-left text-acento font-medium px-4 py-3.5 border border-dashed
                           border-borda rounded-lg hover:border-acento transition-colors"
              >
                + Criar exercício{busca.trim() ? `: "${busca.trim()}"` : ''}
              </button>
            ) : (
              <form
                onSubmit={handleCriarExercicio}
                className="bg-superficie border border-borda rounded-lg p-4 flex flex-col gap-3"
              >
                <div>
                  <label className="text-xs text-texto-secundario mb-1 block">
                    Nome do exercício
                  </label>
                  <input
                    type="text"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Ex: Supino Máquina Smith"
                    required
                    autoFocus
                    className="w-full rounded-lg bg-fundo border border-borda px-3 py-2.5
                               focus:outline-none focus:border-acento"
                  />
                </div>
                <div>
                  <label className="text-xs text-texto-secundario mb-1 block">
                    Grupo muscular
                  </label>
                  <select
                    value={novoGrupoId}
                    onChange={(e) => setNovoGrupoId(e.target.value)}
                    required
                    className="w-full rounded-lg bg-fundo border border-borda px-3 py-2.5
                               focus:outline-none focus:border-acento"
                  >
                    <option value="" disabled>
                      Selecione...
                    </option>
                    {grupos.map((grupo) => (
                      <option key={grupo.id} value={grupo.id}>
                        {grupo.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-texto-secundario text-xs">
                  Esse exercício ficará disponível só para você, e já será adicionado ao treino.
                </p>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={salvandoNovo}
                    className="flex-1 rounded-lg bg-acento hover:bg-acento-hover disabled:opacity-40
                               text-white font-semibold py-2.5"
                  >
                    {salvandoNovo ? 'Criando...' : 'Criar e adicionar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCriandoExercicio(false)}
                    className="text-texto-secundario text-sm px-3"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
