import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { buscarExercicio, buscarHistoricoCompleto } from '../services/exercicioService'
import { resumoEvolucao } from '../utils/evolucao'
import { formatarData } from '../utils/formatarData'
import { dropOrdemDe } from '../utils/series'
import { GraficoEvolucao } from '../components/treino/GraficoEvolucao'

/**
 * Todas as execuções passadas de um exercício (série a série) + gráfico
 * de evolução da carga máxima por treino.
 */
export function HistoricoExercicio() {
  const { exercicioId } = useParams()
  const navigate = useNavigate()

  const [exercicio, setExercicio] = useState(null)
  const [sessoes, setSessoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    Promise.all([buscarExercicio(exercicioId), buscarHistoricoCompleto(exercicioId)])
      .then(([dadosExercicio, dadosSessoes]) => {
        setExercicio(dadosExercicio)
        setSessoes(dadosSessoes)
      })
      .catch(() => setErro(true))
      .finally(() => setCarregando(false))
  }, [exercicioId])

  const resumo = resumoEvolucao(sessoes)

  // Aberta por link direto (sem tela anterior no app), "voltar" no histórico
  // do navegador sairia do app — nesse caso vai para a lista de evolução.
  function handleVoltar() {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/evolucao')
  }

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="max-w-md mx-auto">
        <button onClick={handleVoltar} className="text-texto-secundario text-sm mb-4">
          ← Voltar
        </button>

        {carregando ? (
          <p className="text-texto-secundario text-sm">Carregando...</p>
        ) : erro ? (
          <p className="text-texto-secundario text-sm">
            Não foi possível carregar o histórico. Verifique sua conexão.
          </p>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-display text-2xl font-semibold">{exercicio.nome}</h1>
              {resumo && (
                <p className="text-texto-secundario text-sm mt-1">
                  Recorde {resumo.recorde}kg · {resumo.totalSessoes}{' '}
                  {resumo.totalSessoes === 1 ? 'sessão' : 'sessões'}
                  {resumo.totalSessoes > 1 &&
                    ` · ${resumo.primeiraCarga}kg → ${resumo.ultimaCarga}kg`}
                </p>
              )}
            </div>

            {sessoes.length === 0 ? (
              <p className="text-texto-secundario text-sm">
                Você ainda não registrou esse exercício.
              </p>
            ) : (
              <>
                <GraficoEvolucao key={exercicioId} sessoes={sessoes} />

                <div className="flex flex-col gap-3 mt-6">
                  {sessoes.map((sessao) => (
                    <button
                      key={sessao.treinoId}
                      onClick={() => navigate(`/historico/${sessao.treinoId}`)}
                      className="text-left bg-superficie border border-borda rounded-xl p-4
                                 hover:border-acento transition-colors"
                    >
                      <p className="text-sm mb-2">
                        <span className="font-display font-medium text-base">
                          {formatarData(sessao.data)}
                        </span>
                        {sessao.nome && (
                          <span className="text-texto-secundario"> · {sessao.nome}</span>
                        )}
                      </p>
                      <div className="flex flex-col gap-1">
                        {sessao.series.map((serie) => (
                          <div
                            key={serie.id}
                            className={`flex gap-4 text-sm ${dropOrdemDe(serie) > 0 ? 'ml-6' : ''}`}
                          >
                            <span className="text-texto-secundario w-4 text-center">
                              {dropOrdemDe(serie) > 0 ? '↳' : serie.numero_serie}
                            </span>
                            <span className="font-display">
                              {serie.peso}kg{' '}
                              <span className="text-texto-secundario font-sans">×</span>{' '}
                              {serie.repeticoes}
                            </span>
                          </div>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
