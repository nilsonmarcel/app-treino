import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'

export function Login() {
  const [modo, setModo] = useState('entrar') // 'entrar' ou 'cadastrar'
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  const { entrar, cadastrar } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setErro('')
    setCarregando(true)

    try {
      if (modo === 'entrar') {
        await entrar(email, senha)
      } else {
        await cadastrar(email, senha)
      }
      navigate('/')
    } catch (err) {
      setErro(mensagemDeErro(err))
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 py-12">
      <div className="w-full max-w-sm mx-auto">
        {/* Assinatura visual: número grande, como um placar */}
        <div className="mb-10 text-center">
          <p className="font-display text-6xl font-bold text-acento leading-none">
            +1
          </p>
          <h1 className="font-display text-2xl font-semibold mt-2 tracking-wide">
            TREINO APP
          </h1>
          <p className="text-texto-secundario text-sm mt-1">
            Registre. Evolua. Repita.
          </p>
        </div>

        <div className="bg-superficie border border-borda rounded-xl p-6">
          <div className="flex mb-6 rounded-lg bg-fundo p-1 border border-borda">
            <button
              type="button"
              onClick={() => setModo('entrar')}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                modo === 'entrar'
                  ? 'bg-acento text-white'
                  : 'text-texto-secundario'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => setModo('cadastrar')}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                modo === 'cadastrar'
                  ? 'bg-acento text-white'
                  : 'text-texto-secundario'
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="email"
              label="E-mail"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
            />
            <Input
              id="senha"
              label="Senha"
              type="password"
              autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Mínimo 6 caracteres"
            />

            {erro && (
              <p role="alert" className="text-sm text-acento">
                {erro}
              </p>
            )}

            <Button type="submit" disabled={carregando} className="mt-2">
              {carregando
                ? 'Aguarde...'
                : modo === 'entrar'
                ? 'Entrar'
                : 'Criar conta'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}

/**
 * Traduz erros técnicos do Supabase para mensagens que o usuário entende.
 * Isso é uma boa prática de UX: nunca mostrar erro técnico cru pro usuário.
 */
function mensagemDeErro(err) {
  const msg = err?.message || ''
  if (msg.includes('Invalid login credentials')) {
    return 'E-mail ou senha incorretos.'
  }
  if (msg.includes('already registered')) {
    return 'Esse e-mail já possui uma conta. Tente entrar.'
  }
  if (msg.includes('Password should be at least')) {
    return 'A senha precisa ter pelo menos 6 caracteres.'
  }
  return 'Algo deu errado. Tente novamente.'
}
