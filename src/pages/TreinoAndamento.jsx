import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  listarExerciciosDoTreino,
  finalizarTreino,
  buscarTreino,
  renomearTreino,
  definirGrupo,
} from '../services/treinoService'
import {
  decidirDescanso,
  montarBlocos,
  parDe,
  proximoParaJuntar,
} from '../utils/exerciciosDoTreino'
import { lerDescanso } from '../utils/descanso'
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
    // Remover um exercício do bi-set desfaz o par: o outro volta a ser normal.
    const par = parDe(exerciciosDoTreino, treinoExercicioId)
    const outro = par && (par.a.id === treinoExercicioId ? par.b : par.a)
    setExerciciosDoTreino((atual) =>
      atual
        .filter((item) => item.id !== treinoExercicioId)
        .map((item) => (outro && item.id === outro.id ? { ...item, grupo_id: null } : item))
    )
    // Best-effort: um grupo com um só exercício já é tratado como normal.
    if (outro) definirGrupo([outro.id], null).catch((err) => console.error(err))
  }

  // O card avisa que salvou uma série/drop; aqui decide se o descanso
  // começa. Num bi-set, só quando a rodada do par fecha, com o descanso do
  // segundo exercício. `exerciciosDoTreino` ainda é o estado antes da série.
  function handleDescansoIniciar(segundosDoCard, { treinoExercicioId, novaPrincipal }) {
    const { iniciar, exercicioIdDoDescanso } = decidirDescanso(
      exerciciosDoTreino,
      treinoExercicioId,
      novaPrincipal
    )
    if (!iniciar) return
    const doProprio =
      exerciciosDoTreino.find((item) => item.id === treinoExercicioId)?.exercicios.id ===
      exercicioIdDoDescanso
    descanso.iniciar(doProprio ? segundosDoCard : lerDescanso(exercicioIdDoDescanso))
  }

  function atualizarGrupoLocal(ids, grupoId) {
    setExerciciosDoTreino((atual) =>
      atual.map((item) => (ids.includes(item.id) ? { ...item, grupo_id: grupoId } : item))
    )
  }

  async function handleJuntarComProximo(treinoExercicioId) {
    const proximo = proximoParaJuntar(exerciciosDoTreino, treinoExercicioId)
    if (!proximo) return
    const ids = [treinoExercicioId, proximo.id]
    const grupoId = crypto.randomUUID()
    try {
      await definirGrupo(ids, grupoId)
      atualizarGrupoLocal(ids, grupoId)
    } catch {
      alert('Não foi possível montar o bi-set. Tente novamente.')
    }
  }

  async function handleDesfazerBiset(itens) {
    const ids = itens.map((item) => item.id)
    try {
      await definirGrupo(ids, null)
      atualizarGrupoLocal(ids, null)
    } catch {
      alert('Não foi possível desfazer o bi-set. Tente novamente.')
    }
  }

  function renderCard(item) {
    return (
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
        onDescansoIniciar={handleDescansoIniciar}
        podeJuntarComProximo={!!proximoParaJuntar(exerciciosDoTreino, item.id)}
        onJuntarComProximo={() => handleJuntarComProximo(item.id)}
      />
    )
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
            {montarBlocos(exerciciosDoTreino).map((bloco) =>
              bloco.tipo === 'unico' ? (
                renderCard(bloco.itens[0])
              ) : (
                <div
                  key={bloco.grupoId}
                  className="rounded-2xl border border-acento/60 p-1.5 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between px-2 pt-1">
                    <span className="font-display text-xs font-semibold tracking-widest uppercase text-acento">
                      Bi-set
                    </span>
                    <button
                      onClick={() => handleDesfazerBiset(bloco.itens)}
                      className="text-texto-secundario hover:text-texto text-xs font-medium px-1.5 py-1"
                    >
                      Desfazer
                    </button>
                  </div>
                  {bloco.itens.map(renderCard)}
                </div>
              )
            )}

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
