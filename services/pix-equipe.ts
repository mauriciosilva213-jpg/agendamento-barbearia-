import 'server-only'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import type { Resultado } from '@/models/tipos'

interface LinhaPixEquipe {
  profissional_id: string
  chave_pix: string
}

function criarClienteAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!url || !chave) return null
  return createClient(url, chave, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function listarChavesPixEquipeServico(
  barbeariaId: string,
): Promise<Record<string, string>> {
  const cliente = criarClienteAdmin()
  if (!cliente) return {}

  const { data, error } = await cliente
    .from('profissionais_pix')
    .select('profissional_id, chave_pix')
    .eq('barbearia_id', barbeariaId)

  if (error) return {}

  const mapa: Record<string, string> = {}
  for (const linha of (data ?? []) as LinhaPixEquipe[]) {
    if (linha.profissional_id && linha.chave_pix) {
      mapa[linha.profissional_id] = linha.chave_pix
    }
  }
  return mapa
}

export async function salvarChavePixProfissionalServico(
  barbeariaId: string,
  profissionalId: string,
  chavePixBruta: string,
): Promise<Resultado<{ profissionalId: string; chavePix: string }>> {
  const cliente = criarClienteAdmin()
  if (!cliente) {
    return { ok: false, mensagem: 'Supabase não configurado neste ambiente.' }
  }

  const chavePix = chavePixBruta.trim()

  if (!chavePix) {
    const { error } = await cliente
      .from('profissionais_pix')
      .delete()
      .eq('barbearia_id', barbeariaId)
      .eq('profissional_id', profissionalId)
    if (error) {
      return { ok: false, mensagem: `Não foi possível remover a chave Pix: ${error.message}` }
    }
    return { ok: true, valor: { profissionalId, chavePix: '' } }
  }

  if (chavePix.length > 140) {
    return { ok: false, mensagem: 'Chave Pix muito longa (máximo 140 caracteres).' }
  }

  const { error } = await cliente.from('profissionais_pix').upsert(
    {
      barbearia_id: barbeariaId,
      profissional_id: profissionalId,
      chave_pix: chavePix,
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: 'barbearia_id,profissional_id' },
  )

  if (error) {
    return { ok: false, mensagem: `Não foi possível salvar a chave Pix: ${error.message}` }
  }

  return { ok: true, valor: { profissionalId, chavePix } }
}
