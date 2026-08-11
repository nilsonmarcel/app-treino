import { createClient } from '@supabase/supabase-js'

// As chaves vêm de variáveis de ambiente (arquivo .env) — nunca devem
// ser digitadas direto no código, por segurança e boas práticas.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '⚠️ Variáveis de ambiente do Supabase não configuradas. ' +
    'Copie o arquivo .env.example para .env e preencha com as chaves do seu projeto Supabase.'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
