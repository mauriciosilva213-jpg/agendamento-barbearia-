import 'server-only'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import type { Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { criarId } from '@/utils/id'

const BUCKET = 'portfolio'
const LIMITE_FOTOS = 24
const TAMANHO_MAXIMO_BYTES = 2 * 1024 * 1024
const TIPOS_PERMITIDOS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export interface FotoPortfolio {
  id: string
  titulo: string
  servicoId: string | null
  servicoNome: string | null
  url: string
  ordem: number
}

interface LinhaPortfolio {
  id: string
  barbearia_id: string
  servico_id: string | null
  titulo: string
  imagem_path: string
  ordem: number
  criado_em: string
}

let clienteAdmin: SupabaseClient | null = null

function obterClienteSupabase(): SupabaseClient {
  if (!clienteAdmin) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !chave) {
      throw new Error('Supabase não configurado no servidor.')
    }
    clienteAdmin = createClient(url, chave, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return clienteAdmin
}

export async function listarPortfolioServico(barbeariaId: string): Promise<FotoPortfolio[]> {
  const supabase = obterClienteSupabase()
  const [{ data, error }, servicos] = await Promise.all([
    supabase
      .from('portfolio_cortes')
      .select('*')
      .eq('barbearia_id', barbeariaId)
      .order('ordem', { ascending: true })
      .order('criado_em', { ascending: false })
      .limit(LIMITE_FOTOS),
    obterRepositorio().listarServicos(barbeariaId),
  ])

  if (error || !data) {
    throw new Error(error?.message ?? 'Erro ao carregar o portfólio.')
  }

  const ativos = new Map(servicos.filter((s) => s.ativo).map((s) => [s.id, s.nome]))

  return (data as LinhaPortfolio[]).map((linha) => {
    const servicoNome = linha.servico_id ? (ativos.get(linha.servico_id) ?? null) : null
    return {
      id: linha.id,
      titulo: linha.titulo,
      servicoId: servicoNome ? linha.servico_id : null,
      servicoNome,
      url: supabase.storage.from(BUCKET).getPublicUrl(linha.imagem_path).data.publicUrl,
      ordem: linha.ordem,
    }
  })
}

export async function adicionarFotoPortfolioServico(
  barbeariaId: string,
  entrada: { arquivo: File; titulo: string; servicoId: string | null },
): Promise<Resultado<true>> {
  const extensao = TIPOS_PERMITIDOS[entrada.arquivo.type]
  if (!extensao) {
    return { ok: false, mensagem: 'Envie uma foto em JPG, PNG ou WebP.' }
  }
  if (entrada.arquivo.size <= 0 || entrada.arquivo.size > TAMANHO_MAXIMO_BYTES) {
    return { ok: false, mensagem: 'A foto deve ter no máximo 2 MB.' }
  }

  const supabase = obterClienteSupabase()

  const { count, error: erroContagem } = await supabase
    .from('portfolio_cortes')
    .select('id', { count: 'exact', head: true })
    .eq('barbearia_id', barbeariaId)
  if (erroContagem) {
    return { ok: false, mensagem: `Não foi possível salvar a foto: ${erroContagem.message}` }
  }
  if ((count ?? 0) >= LIMITE_FOTOS) {
    return { ok: false, mensagem: `O portfólio aceita até ${LIMITE_FOTOS} fotos. Remova alguma antes.` }
  }

  let servicoId: string | null = null
  if (entrada.servicoId) {
    const servico = await obterRepositorio().obterServico(barbeariaId, entrada.servicoId)
    if (!servico) return { ok: false, mensagem: 'Serviço não encontrado.' }
    servicoId = servico.id
  }

  const id = criarId()
  const caminho = `${barbeariaId}/${id}.${extensao}`
  const { error: erroUpload } = await supabase.storage
    .from(BUCKET)
    .upload(caminho, entrada.arquivo, { contentType: entrada.arquivo.type, upsert: false })
  if (erroUpload) {
    return { ok: false, mensagem: `Não foi possível enviar a foto: ${erroUpload.message}` }
  }

  const { error: erroInsert } = await supabase.from('portfolio_cortes').insert({
    id,
    barbearia_id: barbeariaId,
    servico_id: servicoId,
    titulo: entrada.titulo.trim().slice(0, 80),
    imagem_path: caminho,
    ordem: count ?? 0,
  })
  if (erroInsert) {
    await supabase.storage.from(BUCKET).remove([caminho])
    return { ok: false, mensagem: `Não foi possível salvar a foto: ${erroInsert.message}` }
  }

  return { ok: true, valor: true }
}

export async function removerFotoPortfolioServico(
  barbeariaId: string,
  id: string,
): Promise<Resultado<true>> {
  const supabase = obterClienteSupabase()
  const { data, error } = await supabase
    .from('portfolio_cortes')
    .select('imagem_path')
    .eq('id', id)
    .eq('barbearia_id', barbeariaId)
    .maybeSingle()

  if (error) return { ok: false, mensagem: `Não foi possível remover: ${error.message}` }
  if (!data) return { ok: false, mensagem: 'Foto não encontrada.' }

  const { error: erroDelete } = await supabase
    .from('portfolio_cortes')
    .delete()
    .eq('id', id)
    .eq('barbearia_id', barbeariaId)
  if (erroDelete) return { ok: false, mensagem: `Não foi possível remover: ${erroDelete.message}` }

  await supabase.storage.from(BUCKET).remove([(data as { imagem_path: string }).imagem_path])
  return { ok: true, valor: true }
}
