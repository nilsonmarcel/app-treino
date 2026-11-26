import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui/Button'
import {
  buscarTreinoEmAndamento,
  buscarUltimoTreinoFinalizado,
  criarTreino,
  duplicarTreino,
} from '../services/treinoService'
import { formatarData } from '../utils/formatarData'

export function Home() {
  const { usuario, sair } = useAuth()
  const navigate = useNavigate()

  const [treinoEmAndamento, setTreinoEmAndamento] = useState(null)
  const [ultimoTreino, setUltimoTreino] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [iniciando, setIniciando] = useState(false)
  const [duplicando, setDuplicando] = useState(false)

  useEffect(() => {
    Promise.all([buscarTreinoEmAndamento(), buscarUltimoTreinoFinalizado()]).then(
      ([emAndamento, ultimo]) => {
        setTreinoEmAndamento(emAndamento)
        setUltimoTreino(ultimo)
        setCarregando(false)
      }
    )
  }, [])

  async function handleIniciarTreino() {
    setIniciando(true)
    try {
      // Revalida antes de criar, para nunca gerar um treino duplicado
      // caso já exista um em andamento (ex: criado em outra aba/dispositivo).
      const emAndamento = await buscarTreinoEmAndamento()
      if (emAndamento) {
        navigate(`/treino/${emAndamento.id}`)
        return
      }
      const treino = await criarTreino()
      navigate(`/treino/${treino.id}`)
    } finally {
      setIniciando(false)
    }
  }

  async function handleRepetirTreino() {
    setDuplicando(true)
    try {
      const emAndamento = await buscarTreinoEmAndamento()
      if (emAndamento) {
        navigate(`/treino/${emAndamento.id}`)
        return
      }
      const treino = await duplicarTreino(ultimoTreino.id)
      navigate(`/treino/${treino.id}`)
    } finally {
      setDuplicando(false)
    }
  }

  const primeiroNome = usuario?.email?.split('@')[0]

  return (
    <div className="min-h-screen flex flex-col justify-center px-6">
      <div className="w-full max-w-sm mx-auto text-center">
        <p className="text-texto-secundario text-sm">Olá,</p>
        <h1 className="font-display text-2xl font-semibold mb-10 capitalize">
          {primeiroNome} 👋
        </h1>

        {!carregando && (
          <div className="flex flex-col gap-3">
            {treinoEmAndamento ? (
              <Button onClick={() => navigate(`/treino/${treinoEmAndamento.id}`)}>
                Continuar treino
              </Button>
            ) : (
              <>
                <Button onClick={handleIniciarTreino} disabled={iniciando}>
                  {iniciando ? 'Iniciando...' : 'Iniciar treino'}
                </Button>

                {ultimoTreino && (
                  <Button
                    variant="secundaria"
                    onClick={handleRepetirTreino}
                    disabled={duplicando}
                  >
                    {duplicando
                      ? 'Preparando...'
                      : `Repetir treino de ${formatarData(ultimoTreino.data)}`}
                  </Button>
                )}
              </>
            )}
          </div>
        )}

        <button
          onClick={() => navigate('/historico')}
          className="text-texto-secundario text-sm mt-6 hover:text-texto transition-colors block w-full"
        >
          Ver histórico
        </button>

        <button
          onClick={() => navigate('/evolucao')}
          className="text-texto-secundario text-sm mt-4 hover:text-texto transition-colors block w-full"
        >
          Evolução
        </button>

        <button
          onClick={sair}
          className="text-texto-secundario text-sm mt-4 hover:text-texto transition-colors"
        >
          Sair
        </button>
      </div>
    </div>
  )
}
