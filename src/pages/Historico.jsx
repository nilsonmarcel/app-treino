import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listarTreinos } from '../services/treinoService'
import { formatarData } from '../utils/formatarData'

export function Historico() {
  const navigate = useNavigate()
  const [treinos, setTreinos] = useState([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    listarTreinos().then((lista) => {
      setTreinos(lista)
      setCarregando(false)
    })
  }, [])

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="max-w-md mx-auto">
        <button
          onClick={() => navigate('/')}
          className="text-texto-secundario text-sm mb-4"
        >
          ← Voltar
        </button>

        <h1 className="font-display text-2xl font-semibold mb-6">Histórico</h1>

        {carregando ? (
          <p className="text-texto-secundario text-sm text-center py-8">Carregando...</p>
        ) : treinos.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-texto-secundario text-sm">
              Você ainda não finalizou nenhum treino.
            </p>
            <p className="text-texto-secundario text-sm mt-1">
              Quando finalizar um, ele aparece aqui.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {treinos.map((treino) => (
              <button
                key={treino.id}
                onClick={() => navigate(`/historico/${treino.id}`)}
                className="text-left bg-superficie border border-borda rounded-xl px-4 py-4
                           hover:border-acento transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="font-display text-lg font-medium block truncate">
                    {treino.nome || formatarData(treino.data)}
                  </span>
                  {treino.nome && (
                    <span className="text-texto-secundario text-xs">
                      {formatarData(treino.data)}
                    </span>
                  )}
                </div>
                <span className="text-texto-secundario text-sm shrink-0">Ver detalhes →</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
