import 'server-only'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import type { Resultado } from '@/models/tipos'
import { criarId } from '@/utils/id'

export type StatusRepassePix = 'pendente' | 'processando' | 'pago' | 'erro' | 'cancelado'

export interface RepassePix {
  id: string
  profissionalId: string
  profissionalNome: string
  chavePix: string
  valor: number
  periodoInicio: string
  periodoFim: string
  status: StatusRepassePix
  provedorTransferId: string | null
  comprovanteUrl: string | null
  erroMensagem: string | null
  criadoEm: string
}

export interface EntradaEnvioPixAsaas {
  profissionalId: string
  profissionalNome: string
  chavePix: string
  valor: number
  periodoInicio: string
  periodoFim: string
}

interface LinhaRepassePix {
  id: string
  profissional_id: string
  profissional_nome: string
  chave_pix: string
  valor: number | string
  periodo_inicio: string
  periodo_fim: string
  status: StatusRepassePix
  provedor_transfer_id: string | null
  comprovante_url: string | null
  erro_mensagem: string | null
  criado_em: string
}

function criarClienteAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!url || !chave) return null
  return createClient(url, chave, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export function obterAmbienteAsaas(): 'sandbox' | 'production' {
  return process.env.ASAAS_ENV?.trim().toLowerCase() === 'production' ? 'production' : 'sandbox'
}

export function asaasPixConfigurado(): boolean {
  return Boolean(process.env.ASAAS_API_KEY?.trim())
}

function baseUrlAsaas(): string {
  return obterAmbienteAsaas() === 'production'
    ? 'https://api.asaas.com/v3'
    : 'https://api-sandbox.asaas.com/v3'
}

export function detectarTipoChavePixAsaas(
  chaveBruta: string,
): { tipo: 'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP'; chaveNormalizada: string } {
  const chave = chaveBruta.trim()
  if (chave.includes('@')) {
    return { tipo: 'EMAIL', chaveNormalizada: chave.toLowerCase() }
  }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(chave)) {
    return { tipo: 'EVP', chaveNormalizada: chave.toLowerCase() }
  }
  const digitos = chave.replace(/\D/g, '')
  if (chave.startsWith('+') || (digitos.length === 13 && digitos.startsWith('55'))) {
    const comMais = chave.startsWith('+') ? `+${digitos}` : `+${digitos}`
    return { tipo: 'PHONE', chaveNormalizada: comMais }
  }
  if (digitos.length === 14) {
    return { tipo: 'CNPJ', chaveNormalizada: digitos }
  }
  if (digitos.length === 11) {
    // 11 dígitos começando com DDD + 9 pode ser celular ou CPF; se tiver parênteses/espaço trata como telefone
    if (/[()\s]/.test(chave) && digitos[2] === '9') {
      return { tipo: 'PHONE', chaveNormalizada: `+55${digitos}` }
    }
    return { tipo: 'CPF', chaveNormalizada: digitos }
  }
  return { tipo: 'EVP', chaveNormalizada: chave }
}

function mapearLinha(linha: LinhaRepassePix): RepassePix {
  return {
    id: linha.id,
    profissionalId: linha.profissional_id,
    profissionalNome: linha.profissional_nome,
    chavePix: linha.chave_pix,
    valor: Number(linha.valor),
    periodoInicio: linha.periodo_inicio,
    periodoFim: linha.periodo_fim,
    status: linha.status,
    provedorTransferId: linha.provedor_transfer_id,
    comprovanteUrl: linha.comprovante_url,
    erroMensagem: linha.erro_mensagem,
    criadoEm: linha.criado_em,
  }
}

export async function listarRepassesPixServico(barbeariaId: string): Promise<RepassePix[]> {
  const cliente = criarClienteAdmin()
  if (!cliente) return []

  const { data, error } = await cliente
    .from('repasses_pix')
    .select(
      'id, profissional_id, profissional_nome, chave_pix, valor, periodo_inicio, periodo_fim, status, provedor_transfer_id, comprovante_url, erro_mensagem, criado_em',
    )
    .eq('barbearia_id', barbeariaId)
    .order('criado_em', { ascending: false })
    .limit(30)

  if (error) return []
  return ((data ?? []) as LinhaRepassePix[]).map(mapearLinha)
}

export async function enviarPixComissaoAsaasServico(
  barbeariaId: string,
  entrada: EntradaEnvioPixAsaas,
): Promise<Resultado<RepassePix>> {
  const apiKey = process.env.ASAAS_API_KEY?.trim()
  if (!apiKey) {
    return {
      ok: false,
      mensagem:
        'Pix automático indisponível: configure ASAAS_API_KEY nas variáveis de ambiente da Vercel.',
    }
  }

  const cliente = criarClienteAdmin()
  if (!cliente) {
    return { ok: false, mensagem: 'Supabase não configurado neste ambiente.' }
  }

  const valor = Math.round(entrada.valor * 100) / 100
  if (!Number.isFinite(valor) || valor <= 0) {
    return { ok: false, mensagem: 'Valor do repasse deve ser maior que zero.' }
  }

  const chavePix = entrada.chavePix.trim()
  if (!chavePix) {
    return { ok: false, mensagem: 'Informe a chave Pix do profissional antes de enviar.' }
  }

  const idempotencyKey = `${barbeariaId}:${entrada.profissionalId}:${entrada.periodoInicio}:${entrada.periodoFim}:${valor.toFixed(2)}`

  // Trava de idempotência: evita pagar duas vezes a mesma comissão no mesmo período
  const { data: existente } = await cliente
    .from('repasses_pix')
    .select(
      'id, profissional_id, profissional_nome, chave_pix, valor, periodo_inicio, periodo_fim, status, provedor_transfer_id, comprovante_url, erro_mensagem, criado_em',
    )
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle()

  if (existente) {
    const registro = mapearLinha(existente as LinhaRepassePix)
    if (registro.status === 'pago' || registro.status === 'processando') {
      return {
        ok: false,
        mensagem:
          registro.status === 'pago'
            ? 'Este repasse já foi pago via Asaas para este período e valor.'
            : 'Já existe um Pix em processamento na Asaas para este período e valor.',
      }
    }
  }

  const id = criarId()
  const { error: erroInsert } = await cliente.from('repasses_pix').upsert(
    {
      id,
      barbearia_id: barbeariaId,
      profissional_id: entrada.profissionalId,
      profissional_nome: entrada.profissionalNome,
      chave_pix: chavePix,
      valor,
      periodo_inicio: entrada.periodoInicio,
      periodo_fim: entrada.periodoFim,
      idempotency_key: idempotencyKey,
      provedor: 'asaas',
      status: 'pendente',
      erro_mensagem: null,
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: 'idempotency_key' },
  )

  if (erroInsert) {
    return { ok: false, mensagem: `Não foi possível registrar o repasse: ${erroInsert.message}` }
  }

  const { tipo, chaveNormalizada } = detectarTipoChavePixAsaas(chavePix)

  try {
    const resposta = await fetch(`${baseUrlAsaas()}/transfers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        access_token: apiKey,
      },
      body: JSON.stringify({
        value: valor,
        pixAddressKey: chaveNormalizada,
        pixAddressKeyType: tipo,
        description: `Comissao ${entrada.profissionalNome} (${entrada.periodoInicio} a ${entrada.periodoFim})`,
      }),
    })

    const corpo = (await resposta.json().catch(() => ({}))) as {
      id?: string
      status?: string
      transactionReceiptUrl?: string
      errors?: Array<{ description?: string }>
    }

    if (!resposta.ok) {
      const msgErro =
        corpo.errors?.map((e) => e.description).filter(Boolean).join('; ') ||
        `Asaas retornou status ${resposta.status}`

      await cliente
        .from('repasses_pix')
        .update({
          status: 'erro',
          erro_mensagem: msgErro,
          atualizado_em: new Date().toISOString(),
        })
        .eq('idempotency_key', idempotencyKey)

      return { ok: false, mensagem: `Falha ao enviar Pix via Asaas: ${msgErro}` }
    }

    const statusMapeado: StatusRepassePix =
      corpo.status === 'DONE' ? 'pago' : 'processando'

    const { data: atualizado } = await cliente
      .from('repasses_pix')
      .update({
        provedor_transfer_id: corpo.id ?? null,
        status: statusMapeado,
        comprovante_url: corpo.transactionReceiptUrl ?? null,
        erro_mensagem: null,
        atualizado_em: new Date().toISOString(),
      })
      .eq('idempotency_key', idempotencyKey)
      .select(
        'id, profissional_id, profissional_nome, chave_pix, valor, periodo_inicio, periodo_fim, status, provedor_transfer_id, comprovante_url, erro_mensagem, criado_em',
      )
      .single()

    return {
      ok: true,
      valor: mapearLinha(atualizado as LinhaRepassePix),
    }
  } catch (falha) {
    const detalhe = falha instanceof Error ? falha.message : 'erro de rede'
    await cliente
      .from('repasses_pix')
      .update({
        status: 'erro',
        erro_mensagem: detalhe,
        atualizado_em: new Date().toISOString(),
      })
      .eq('idempotency_key', idempotencyKey)

    return { ok: false, mensagem: `Erro ao conectar na Asaas: ${detalhe}` }
  }
}

export async function processarWebhookTransferenciaAsaas(payload: {
  event?: string
  transfer?: {
    id?: string
    status?: string
    transactionReceiptUrl?: string
    failReason?: string
  }
}): Promise<{ ok: boolean; atualizado: boolean }> {
  const transferId = payload.transfer?.id?.trim()
  if (!transferId) return { ok: true, atualizado: false }

  const cliente = criarClienteAdmin()
  if (!cliente) return { ok: false, atualizado: false }

  const evento = (payload.event ?? '').toUpperCase()
  const statusAsaas = (payload.transfer?.status ?? '').toUpperCase()

  let novoStatus: StatusRepassePix | null = null
  if (evento === 'TRANSFER_DONE' || statusAsaas === 'DONE') novoStatus = 'pago'
  else if (evento === 'TRANSFER_FAILED' || statusAsaas === 'FAILED') novoStatus = 'erro'
  else if (evento === 'TRANSFER_CANCELLED' || statusAsaas === 'CANCELLED') novoStatus = 'cancelado'
  else if (
    evento === 'TRANSFER_PENDING' ||
    evento === 'TRANSFER_IN_BANK_PROCESSING' ||
    statusAsaas === 'PENDING' ||
    statusAsaas === 'BANK_PROCESSING'
  ) {
    novoStatus = 'processando'
  }

  if (!novoStatus) return { ok: true, atualizado: false }

  const { error } = await cliente
    .from('repasses_pix')
    .update({
      status: novoStatus,
      comprovante_url: payload.transfer?.transactionReceiptUrl ?? undefined,
      erro_mensagem: payload.transfer?.failReason ?? null,
      atualizado_em: new Date().toISOString(),
    })
    .eq('provedor_transfer_id', transferId)

  return { ok: !error, atualizado: !error }
}
