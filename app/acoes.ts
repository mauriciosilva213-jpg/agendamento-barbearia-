'use server'

import type {
  AgendamentoDetalhado,
  Configuracao,
  DadosAdmin,
  Profissional,
  Resultado,
  Servico,
} from '@/models/tipos'
import { abrirSessaoAdmin, encerrarSessaoAdmin, sessaoAdminAtiva } from '@/lib/sessao-admin'
import {
  obterConfiguracao,
  obterTelefoneContato,
  salvarExpediente,
  salvarTelefoneContato,
  senhaConfere,
} from '@/services/admin'
import {
  buscarPorTelefone,
  cancelarAgendamento,
  concluirAgendamento,
  confirmarAgendamento,
  datasDisponiveis,
  horariosDisponiveis,
  listarAgenda,
  type DataDisponivel,
  type NovaReserva,
} from '@/services/agenda'
import {
  excluirProfissional,
  listarProfissionais,
  listarProfissionaisAtivos,
  salvarProfissional,
  type DadosProfissional,
} from '@/services/profissionais'
import {
  listarServicos,
  listarServicosAtivos,
  salvarServico,
  type DadosServico,
} from '@/services/servicos'
import { agoraDeDataHora } from '@/utils/tempo'

/*
 * Ponto único de entrada do navegador para o servidor.
 * Toda ação de administrador confere a sessão antes de tocar nos dados.
 */

const NAO_AUTORIZADO: Resultado<never> = {
  ok: false,
  mensagem: 'Sessão expirada. Entre novamente na administração.',
}

function agoraDoCliente(dataAtual: string, horaAtual: string): Date {
  return agoraDeDataHora(dataAtual, horaAtual)
}

// ---------- Cliente ----------

export async function carregarTelefoneContato(): Promise<string> {
  return obterTelefoneContato()
}

export async function carregarCatalogo(): Promise<{
  servicos: Servico[]
  profissionais: Profissional[]
}> {
  const [servicos, profissionais] = await Promise.all([
    listarServicosAtivos(),
    listarProfissionaisAtivos(),
  ])
  return { servicos, profissionais }
}

export async function datasDisponiveisParaReserva(entrada: {
  servicoId: string
  profissionalId: string
  dataAtual: string
  horaAtual: string
}): Promise<DataDisponivel[]> {
  return datasDisponiveis(
    entrada.servicoId,
    entrada.profissionalId,
    agoraDoCliente(entrada.dataAtual, entrada.horaAtual),
  )
}

export async function horariosParaData(entrada: {
  servicoId: string
  profissionalId: string
  data: string
  dataAtual: string
  horaAtual: string
}): Promise<string[]> {
  return horariosDisponiveis(
    entrada.servicoId,
    entrada.profissionalId,
    entrada.data,
    agoraDoCliente(entrada.dataAtual, entrada.horaAtual),
  )
}

export async function confirmarReserva(
  entrada: NovaReserva & { dataAtual: string; horaAtual: string },
): Promise<Resultado<AgendamentoDetalhado>> {
  return confirmarAgendamento(entrada, entrada.dataAtual, entrada.horaAtual)
}

export async function consultarPorTelefone(telefone: string): Promise<AgendamentoDetalhado[]> {
  return buscarPorTelefone(telefone)
}

export async function cancelarReserva(
  id: string,
  dataAtual: string,
  horaAtual: string,
): Promise<Resultado<AgendamentoDetalhado>> {
  return cancelarAgendamento(id, dataAtual, horaAtual)
}

// ---------- Administração ----------

export async function entrarAdmin(senha: string): Promise<Resultado<null>> {
  if (!(await senhaConfere(senha))) {
    return { ok: false, mensagem: 'Senha incorreta.' }
  }
  await abrirSessaoAdmin()
  return { ok: true, valor: null }
}

export async function sairAdmin(): Promise<void> {
  await encerrarSessaoAdmin()
}

export async function adminAutenticado(): Promise<boolean> {
  return sessaoAdminAtiva()
}

export async function carregarAdmin(): Promise<Resultado<DadosAdmin>> {
  if (!(await sessaoAdminAtiva())) return NAO_AUTORIZADO

  const [agenda, servicos, profissionais, configuracao] = await Promise.all([
    listarAgenda(),
    listarServicos(),
    listarProfissionais(),
    obterConfiguracao(),
  ])
  return {
    ok: true,
    valor: {
      agenda,
      servicos,
      profissionais,
      expediente: configuracao.expediente,
      telefoneContato: configuracao.telefoneContato,
    },
  }
}

export async function salvarTelefoneContatoAdmin(telefone: string): Promise<Resultado<string>> {
  if (!(await sessaoAdminAtiva())) return NAO_AUTORIZADO
  return salvarTelefoneContato(telefone)
}

export async function concluirReserva(id: string): Promise<Resultado<AgendamentoDetalhado>> {
  if (!(await sessaoAdminAtiva())) return NAO_AUTORIZADO
  return concluirAgendamento(id)
}

export async function salvarServicoAdmin(dados: DadosServico): Promise<Resultado<Servico>> {
  if (!(await sessaoAdminAtiva())) return NAO_AUTORIZADO
  return salvarServico(dados)
}

export async function salvarProfissionalAdmin(
  dados: DadosProfissional,
): Promise<Resultado<Profissional>> {
  if (!(await sessaoAdminAtiva())) return NAO_AUTORIZADO
  return salvarProfissional(dados)
}

export async function excluirProfissionalAdmin(id: string): Promise<Resultado<null>> {
  if (!(await sessaoAdminAtiva())) return NAO_AUTORIZADO
  return excluirProfissional(id)
}

export async function salvarExpedienteAdmin(
  expediente: Configuracao['expediente'],
): Promise<Resultado<Configuracao>> {
  if (!(await sessaoAdminAtiva())) return NAO_AUTORIZADO
  return salvarExpediente(expediente)
}

export async function reagendarAutomaticoAdmin(
  entrada: NovaReserva & { dataAtual: string; horaAtual: string },
): Promise<Resultado<AgendamentoDetalhado>> {
  if (!(await sessaoAdminAtiva())) return NAO_AUTORIZADO
  return confirmarAgendamento(
    {
      ...entrada,
      observacoes: entrada.observacoes || 'Reagendamento automático via WhatsApp (opção 1)',
    },
    entrada.dataAtual,
    entrada.horaAtual,
  )
}
