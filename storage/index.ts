import { createClient } from '@supabase/supabase-js'

import type { Repositorio } from '@/storage/repositorio'
import { criarRepositorioSupabase } from '@/storage/supabase'

let atual: Repositorio | null = null

/**
 * Repositório usado pelo servidor. Só funciona em código de servidor:
 * a chave SUPABASE_SERVICE_ROLE_KEY nunca deve chegar ao navegador.
 */
export function obterRepositorio(): Repositorio {
  if (!atual) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !chave) {
      throw new Error(
        'Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.',
      )
    }
    const cliente = createClient(url, chave, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    atual = criarRepositorioSupabase(cliente)
  }
  return atual
}

/** Usado pelos testes para trocar o repositório por um em memória. */
export function definirRepositorio(repositorio: Repositorio) {
  atual = repositorio
}
