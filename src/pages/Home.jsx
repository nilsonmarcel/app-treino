import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui/Button'
import { buscarTreinoEmAndamento, criarTreino } from '../services/treinoService'

export function Home() {
  const { usuario, sair } = useAuth()
  const navigate = useNavigate()

  const [treinoEmAndamento, setTreinoEmAndamento] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [iniciando, setIniciando] = useState(false)

  useEffect(() => {
    buscarTreinoEmAndamento().then((treino) => {
      setTreinoEmAndamento(treino)
      setCarregando(false)
    })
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

  const primeiroNome = usuario?.email?.split('@')[0]

  return (
    <div className="min-h-screen flex flex-col justify-center px-6">
      <div className="w-full max-w-sm mx-auto text-center">
        <p className="text-texto-secundario text-sm">Olá,</p>
        <h1 className="font-display text-2xl font-semibold mb-10 capitalize">
          {primeiroNome} 👋
        </h1>

        {!carregando && (
          <>
            {treinoEmAndamento ? (
              <Button onClick={() => navigate(`/treino/${treinoEmAndamento.id}`)}>
                Continuar treino
              </Button>
            ) : (
              <Button onClick={handleIniciarTreino} disabled={iniciando}>
                {iniciando ? 'Iniciando...' : 'Iniciar treino'}
              </Button>
            )}
          </>
        )}

        <button
          onClick={() => navigate('/historico')}
          className="text-texto-secundario text-sm mt-6 hover:text-texto transition-colors block w-full"
        >
          Ver histórico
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
