import 'server-only'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { enviarEmailTransacional, envioEmailConfigurado } from '@/lib/email/enviar'
import { obterUrlPublicaApp } from '@/lib/email/url-publica'
import type { Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { criarId } from '@/utils/id'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

export type PeriodoListaEspera = 'manha' | 'tarde' | 'noite' | 'qualquer'
export type StatusListaEspera = 'aguardando' | 'avisado' | 'agendado' | 'cancelado'

export interface ItemListaEspera {
  id: string
  barbeariaId: string
  servicoId: string
  servicoNome: string
  profissionalId: string
  profissionalNome: string
  data: string
  periodo: PeriodoListaEspera
  clienteNome: string
  telefone: string
  email: string | null
  observacoes: string | null
  status: StatusListaEspera
  criadoEm: string
  avisadoEm: string | null
}

export interface EntradaListaEspera {
  servicoId: string
  profissionalId: string
  data: string
  periodo?: PeriodoListaEspera
  clienteNome: string
  telefone: string
  email?: string
  observacoes?: string
}

interface LinhaListaEspera {
  id: string
  barbearia_id: string
  servico_id: string
  profissional_id: string
  data: string
  periodo: PeriodoListaEspera
  cliente_nome: string
  telefone: string
  email: string | null
  observacoes: string | null
  status: StatusListaEspera
  criado_em: string
  avisado_em: string | null
}

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PERIODOS_VALIDOS = new Set<PeriodoListaEspera>(['manha', 'tarde', 'noite', 'qualquer'])
const STATUS_VALIDOS = new Set<StatusListaEspera>(['aguardando', 'avisado', 'agendado', 'cancelado'])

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

function formatarDataBr(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split('-')
  if (!ano || !mes || !dia) return dataIso
  return `${dia}/${mes}/${ano}`
}

function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export async function entrarListaEsperaServico(
  barbeariaId: string,
  entrada: EntradaListaEspera,
): Promise<Resultado<ItemListaEspera>> {
  const nome = entrada.clienteNome.trim()
  if (nome.length < 2) {
    return { ok: false, mensagem: 'Informe seu nome para entrar na lista de espera.' }
  }
  if (!telefoneValido(entrada.telefone)) {
    return { ok: false, mensagem: 'Informe um telefone válido com DDD.' }
  }
  if (!REGEX_DATA.test(entrada.data)) {
    return { ok: false, mensagem: 'Escolha uma data válida.' }
  }

  const emailLimpo = entrada.email?.trim().toLowerCase() || null
  if (emailLimpo && !REGEX_EMAIL.test(emailLimpo)) {
    return { ok: false, mensagem: 'Informe um e-mail válido ou deixe o campo em branco.' }
  }

  const periodo: PeriodoListaEspera =
    entrada.periodo && PERIODOS_VALIDOS.has(entrada.periodo) ? entrada.periodo : 'qualquer'

  const repositorio = obterRepositorio()
  const [servico, profissional] = await Promise.all([
    repositorio.obterServico(barbeariaId, entrada.servicoId),
    repositorio.obterProfissional(barbeariaId, entrada.profissionalId),
  ])

  if (!servico || !servico.ativo) {
    return { ok: false, mensagem: 'Serviço indisponível no momento.' }
  }
  if (!profissional || !profissional.ativo) {
    return { ok: false, mensagem: 'Profissional indisponível no momento.' }
  }

  const telefoneDigitos = apenasDigitos(entrada.telefone)
  const supabase = obterClienteSupabase()

  const { data: existentes, error: erroBusca } = await supabase
    .from('lista_espera')
    .select('id')
    .eq('barbearia_id', barbeariaId)
    .eq('profissional_id', entrada.profissionalId)
    .eq('data', entrada.data)
    .eq('telefone', telefoneDigitos)
    .eq('status', 'aguardando')
    .limit(1)

  if (erroBusca) {
    return { ok: false, mensagem: `Não foi possível registrar na lista de espera: ${erroBusca.message}` }
  }

  if (existentes && existentes.length > 0) {
    return {
      ok: false,
      mensagem: 'Você já está na lista de espera para esse profissional nesta data.',
    }
  }

  const id = criarId()
  const { data: criado, error: erroInsert } = await supabase
    .from('lista_espera')
    .insert({
      id,
      barbearia_id: barbeariaId,
      servico_id: entrada.servicoId,
      profissional_id: entrada.profissionalId,
      data: entrada.data,
      periodo,
      cliente_nome: nome,
      telefone: telefoneDigitos,
      email: emailLimpo,
      observacoes: entrada.observacoes?.trim() || null,
      status: 'aguardando',
    })
    .select('*')
    .single()

  if (erroInsert || !criado) {
    return {
      ok: false,
      mensagem: `Não foi possível entrar na lista de espera: ${erroInsert?.message ?? 'erro inesperado'}`,
    }
  }

  const linha = criado as LinhaListaEspera
  return {
    ok: true,
    valor: {
      id: linha.id,
      barbeariaId: linha.barbearia_id,
      servicoId: linha.servico_id,
      servicoNome: servico.nome,
      profissionalId: linha.profissional_id,
      profissionalNome: profissional.nome,
      data: linha.data,
      periodo: linha.periodo,
      clienteNome: linha.cliente_nome,
      telefone: linha.telefone,
      email: linha.email,
      observacoes: linha.observacoes,
      status: linha.status,
      criadoEm: linha.criado_em,
      avisadoEm: linha.avisado_em,
    },
  }
}

export async function listarListaEsperaServico(barbeariaId: string): Promise<ItemListaEspera[]> {
  const supabase = obterClienteSupabase()
  const repositorio = obterRepositorio()

  const [{ data, error }, servicos, profissionais] = await Promise.all([
    supabase
      .from('lista_espera')
      .select('*')
      .eq('barbearia_id', barbeariaId)
      .order('data', { ascending: true })
      .order('criado_em', { ascending: true })
      .limit(200),
    repositorio.listarServicos(barbeariaId),
    repositorio.listarProfissionais(barbeariaId),
  ])

  if (error || !data) {
    throw new Error(error?.message ?? 'Erro ao carregar lista de espera.')
  }

  const mapaServicos = new Map(servicos.map((s) => [s.id, s.nome]))
  const mapaProfissionais = new Map(profissionais.map((p) => [p.id, p.nome]))

  return (data as LinhaListaEspera[]).map((linha) => ({
    id: linha.id,
    barbeariaId: linha.barbearia_id,
    servicoId: linha.servico_id,
    servicoNome: mapaServicos.get(linha.servico_id) ?? 'Serviço',
    profissionalId: linha.profissional_id,
    profissionalNome: mapaProfissionais.get(linha.profissional_id) ?? 'Profissional',
    data: linha.data,
    periodo: linha.periodo,
    clienteNome: linha.cliente_nome,
    telefone: linha.telefone,
    email: linha.email,
    observacoes: linha.observacoes,
    status: linha.status,
    criadoEm: linha.criado_em,
    avisadoEm: linha.avisado_em,
  }))
}

export async function atualizarStatusListaEsperaServico(
  barbeariaId: string,
  id: string,
  status: StatusListaEspera,
): Promise<Resultado<true>> {
  if (!STATUS_VALIDOS.has(status)) {
    return { ok: false, mensagem: 'Status inválido.' }
  }
  const supabase = obterClienteSupabase()
  const atualizacao: Record<string, unknown> = { status }
  if (status === 'avisado') {
    atualizacao.avisado_em = new Date().toISOString()
  }

  const { error } = await supabase
    .from('lista_espera')
    .update(atualizacao)
    .eq('id', id)
    .eq('barbearia_id', barbeariaId)

  if (error) {
    return { ok: false, mensagem: `Não foi possível atualizar: ${error.message}` }
  }
  return { ok: true, valor: true }
}

export async function removerListaEsperaServico(
  barbeariaId: string,
  id: string,
): Promise<Resultado<true>> {
  const supabase = obterClienteSupabase()
  const { error } = await supabase
    .from('lista_espera')
    .delete()
    .eq('id', id)
    .eq('barbearia_id', barbeariaId)

  if (error) {
    return { ok: false, mensagem: `Não foi possível remover: ${error.message}` }
  }
  return { ok: true, valor: true }
}

/**
 * Avisa por e-mail (melhor esforço) os clientes na lista de espera quando um
 * agendamento da mesma data e profissional é cancelado.
 */
export async function notificarListaEsperaPorCancelamentoServico(
  barbeariaId: string,
  dados: { profissionalId: string; data: string; horario: string },
): Promise<void> {
  try {
    if (!envioEmailConfigurado()) return
    const supabase = obterClienteSupabase()
    const repositorio = obterRepositorio()
    const barbearia = await repositorio.obterBarbeariaPorId(barbeariaId)
    if (!barbearia) return

    const { data: filas, error } = await supabase
      .from('lista_espera')
      .select('*')
      .eq('barbearia_id', barbeariaId)
      .eq('profissional_id', dados.profissionalId)
      .eq('data', dados.data)
      .eq('status', 'aguardando')
      .not('email', 'is', null)
      .order('criado_em', { ascending: true })
      .limit(5)

    if (error || !filas || filas.length === 0) return

    const urlAgendar = `${obterUrlPublicaApp()}/b/${barbearia.slug}/agendar`
    const dataBr = formatarDataBr(dados.data)

    for (const item of filas as LinhaListaEspera[]) {
      if (!item.email) continue
      const assunto = `Abriu vaga em ${barbearia.nome} (${dataBr} às ${dados.horario})`
      const texto = `Olá, ${item.cliente_nome}! Abriu um horário em ${barbearia.nome} no dia ${dataBr} às ${dados.horario}. Reserve antes que ocupe: ${urlAgendar}`
      const html = `
        <div style="font-family: Arial, sans-serif; color: #1a1a1a; line-height: 1.5;">
          <p>Olá, <strong>${escaparHtml(item.cliente_nome)}</strong>!</p>
          <p>Abriu uma vaga em <strong>${escaparHtml(barbearia.nome)}</strong> para o dia <strong>${escaparHtml(dataBr)}</strong> às <strong>${escaparHtml(dados.horario)}</strong>.</p>
          <p style="margin: 20px 0;">
            <a href="${escaparHtml(urlAgendar)}" style="background:#d4a017;color:#111;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">
              Reservar horário agora
            </a>
          </p>
          <p style="font-size:12px;color:#666;">Este aviso foi enviado porque você entrou na lista de espera.</p>
        </div>
      `
      try {
        await enviarEmailTransacional({
          para: item.email,
          assunto,
          html,
          texto,
        })
        await supabase
          .from('lista_espera')
          .update({ status: 'avisado', avisado_em: new Date().toISOString() })
          .eq('id', item.id)
          .eq('barbearia_id', barbeariaId)
      } catch {
        // Segue para o próximo contato da fila se um envio falhar.
      }
    }
  } catch {
    // Melhor esforço: nunca bloqueia o cancelamento do agendamento.
  }
}
