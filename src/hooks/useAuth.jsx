import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../services/supabaseClient'

const AuthContext = createContext(null)

/**
 * Provedor de autenticação. Envolve toda a aplicação (veja main.jsx) e
 * disponibiliza o usuário logado (ou null) para qualquer componente,
 * através do hook useAuth().
 */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    // Ao carregar o app, verifica se já existe uma sessão salva
    // (usuário continua logado mesmo depois de fechar o navegador)
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUsuario(session?.user ?? null)
      setCarregando(false)
    })

    // Escuta mudanças de sessão (login, logout, expiração)
    const { data: listener } = supabase.auth.onAuthStateChange((_evento, session) => {
      setUsuario(session?.user ?? null)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  async function cadastrar(email, senha) {
    const { data, error } = await supabase.auth.signUp({ email, password: senha })
    if (error) throw error
    return data
  }

  async function entrar(email, senha) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) throw error
    return data
  }

  async function sair() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  return (
    <AuthContext.Provider value={{ usuario, carregando, cadastrar, entrar, sair }}>
      {children}
    </AuthContext.Provider>
  )
}

/**
 * Hook para acessar o usuário logado e as ações de autenticação
 * em qualquer componente: const { usuario, entrar, sair } = useAuth()
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth precisa ser usado dentro de um <AuthProvider>')
  }
  return context
}
