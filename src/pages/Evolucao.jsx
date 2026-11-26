import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listarExerciciosComHistorico } from '../services/exercicioService'
import { formatarData } from '../utils/formatarData'

/**
 * Lista dos exercícios que o usuário já fez — porta de entrada para o
 * histórico/gráfico de cada um fora de um treino.
 */
export function Evolucao() {
  const navigate = useNavigate()
  const [exercicios, setExercicios] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    listarExerciciosComHistorico()
      .then(setExercicios)
      .catch(() => setErro(true))
      .finally(() => setCarregando(false))
  }, [])

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="max-w-md mx-auto">
        <button onClick={() => navigate('/')} className="text-texto-secundario text-sm mb-4">
          ← Voltar
        </button>
        <h1 className="font-display text-2xl font-semibold mb-6">Evolução</h1>

        {carregando ? (
          <p className="text-texto-secundario text-sm">Carregando...</p>
        ) : erro ? (
          <p className="text-texto-secundario text-sm">
            Não foi possível carregar. Verifique sua conexão.
          </p>
        ) : exercicios.length === 0 ? (
          <p className="text-texto-secundario text-sm">
            Finalize um treino para começar a ver sua evolução.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {exercicios.map((item) => (
              <button
                key={item.exercicioId}
                onClick={() => navigate(`/exercicio/${item.exercicioId}`)}
                className="text-left bg-superficie border border-borda rounded-xl px-4 py-4
                           hover:border-acento transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="font-display text-lg font-medium block truncate">
                    {item.nome}
                  </span>
                  <span className="text-texto-secundario text-xs">
                    {item.totalSessoes} {item.totalSessoes === 1 ? 'sessão' : 'sessões'} · última{' '}
                    {formatarData(item.ultimaData).toLowerCase()}
                  </span>
                </div>
                <span className="text-texto-secundario text-sm shrink-0">→</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
