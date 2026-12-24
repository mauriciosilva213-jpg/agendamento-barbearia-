'use server'

import { abrirSessaoAdmin, encerrarSessaoAdmin, obterSessaoAdmin } from '@/lib/sessao-admin'
import {
  atualizarStatusListaEsperaServico,
  entrarListaEsperaServico,
  listarListaEsperaServico,
  notificarListaEsperaPorCancelamentoServico,
  removerListaEsperaServico,
  type EntradaListaEspera,
  type ItemListaEspera,
  type StatusListaEspera,
} from '@/services/lista-espera'
import {
  adicionarFotoPortfolioServico,
  listarPortfolioServico,
  removerFotoPortfolioServico,
  type FotoPortfolio,
} from '@/services/portfolio'
import {
  listarChavesPixEquipeServico,
  salvarChavePixProfissionalServico,
} from '@/services/pix-equipe'
import {
  asaasPixConfigurado,
  enviarPixComissaoAsaasServico,
  listarRepassesPixServico,
  obterAmbienteAsaas,
  type EntradaEnvioPixAsaas,
  type RepassePix,
} from '@/services/pix-asaas'
import { abrirSessaoCliente, obterTelefoneSessaoCliente } from '@/lib/sessao-cliente'
import { rotasDaBarbearia } from '@/lib/tenant'
import { enviarEmailTransacional, envioEmailConfigurado } from '@/lib/email/enviar'
import {
  abrirSessaoPlataforma,
  cancelarDesafioPlataforma,
  confirmarDesafioPlataforma,
  encerrarSessaoPlataforma,
  iniciarDesafioPlataforma,
  obterEmailAdminPlataforma,
  obterSessaoPlataforma,
  plataformaConfigurada,
  validarChavePlataforma,
} from '@/lib/sessao-plataforma'
import type {
  AgendamentoDetalhado,
  Barbearia,
  Configuracao,
  DadosAdmin,
  OnboardingBarbeariaInput,
  PapelAdmin,
  Profissional,
  RegistroAuditoriaPlataforma,
  Resultado,
  Servico,
  SolicitacaoCadastro,
  SolicitacaoCadastroInput,
  ConviteRetornoCliente,
  StatusAutomacaoWhatsapp,
  UsuarioAdminPublico,
} from '@/models/tipos'
import {
  obterStatusAutomacaoWhatsapp,
  processarConvitesRetornoAutomaticos,
  processarRespostaConviteRetorno,
  type ResumoConvitesRetorno,
} from '@/services/convites-retorno'
import {
  listarConfirmacoesWhatsapp,
  registrarConfirmacaoWhatsapp,
  type ConfirmacaoWhatsapp,
} from '@/lib/whatsapp-confirmacoes-store'
import { processarLembretesAutomaticos, type ResumoLembretes } from '@/services/lembretes'

export type ConfirmacaoWhatsappAdmin = ConfirmacaoWhatsapp
import {
  autenticarAdmin,
  autenticarAdminGlobal,
  criarUsuarioAcesso,
  listarUsuariosAcesso,
  obterConfiguracao,
  obterEndereco,
  obterTelefoneContato,
  salvarEndereco,
  salvarExpediente,
  salvarTelefoneContato,
} from '@/services/admin'
import {
  confirmarPagamentoSolicitacaoServico,
  criarSolicitacaoCadastroServico,
  listarSolicitacoesCadastroPlataforma,
  marcarSolicitacaoAprovadaServico,
  rejeitarSolicitacaoCadastroServico,
  verificarNomeNegocioDisponivelServico,
  type VerificacaoNomeNegocio,
} from '@/services/cadastro'
import {
  atualizarEmailSolicitacaoCadastroServico,
  confirmarEmailCadastroPorTokenServico,
  enviarConfirmacaoEmailCadastroServico,
} from '@/services/email-confirmacao'
import {
  MENSAGEM_REDEFINICAO_ENVIADA,
  redefinirSenhaPorTokenServico,
  solicitarRedefinicaoSenhaServico,
} from '@/services/redefinicao-senha'
import { entrarPainelAposConfirmacaoEmailServico } from '@/services/ativacao-conta'
import {
  enviarComunicadoTesteGratisServico,
  enviarComunicadoTesteParaServico,
  listarDestinatariosTesteServico,
  registrarDescadastroManualServico,
  type CanalComunicado,
  type DestinatarioComunicado,
  type ResultadoEnvioComunicado,
} from '@/services/comunicados'
import {
  concluirConfiguracaoInicialServico,
  obterConfiguracaoInicialServico,
  salvarEtapaLocalEquipeConfiguracaoInicialServico,
  salvarEtapaNegocioConfiguracaoInicialServico,
  salvarEtapaServicosHorariosConfiguracaoInicialServico,
} from '@/services/configuracao-inicial'
import type {
  ConfiguracaoInicial,
  DadosEtapaLocalEquipe,
  DadosEtapaNegocio,
  DadosEtapaServicosHorarios,
} from '@/models/configuracao-inicial'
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
  listarAgendamentosJaAvaliados,
  listarAvaliacoesBarbearia,
  registrarAvaliacaoAtendimento,
} from '@/services/avaliacoes'
import { atualizarContatoClienteServico } from '@/services/clientes-contato'
import { obterRepositorio } from '@/storage'
import type { AvaliacaoCliente } from '@/utils/avaliacoes'
import { resolverBarbeariaAtiva } from '@/services/barbearias'
import {
  atualizarBarbeariaPlataforma,
  cadastrarBarbeariaOnboarding,
  definirAtivaBarbeariaPlataforma,
  listarAdminsPlataforma,
  obterDadosEdicaoPlataforma,
  type DadosEdicaoPlataforma,
  listarAuditoriaPlataformaServico,
  listarBarbeariasPlataforma,
  redefinirSenhaAdminPlataforma,
  type AdminPlataforma,
  type EdicaoBarbeariaInput,
} from '@/services/onboarding'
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
import { apenasDigitos, telefoneValido } from '@/utils/telefone'
import { agoraDeDataHora } from '@/utils/tempo'

/*
 * Ponto único de entrada do navegador para o servidor.
 * Toda ação resolve e valida o tenant (`barbeariaSlug`) no servidor antes de acessar dados.
 * Toda ação administrativa valida a sessão individual vinculada ao usuário e à barbearia.
 */

const NAO_AUTORIZADO: Resultado<never> = {
  ok: false,
  mensagem: 'Sessão expirada. Entre novamente na administração.',
}

const BARBEARIA_INDISPONIVEL: Resultado<never> = {
  ok: false,
  mensagem: 'Barbearia não encontrada ou inativa.',
}

function agoraDoCliente(dataAtual: string, horaAtual: string): Date {
  return agoraDeDataHora(dataAtual, horaAtual)
}

async function exigirBarbeariaId(barbeariaSlug?: string): Promise<string | null> {
  const barbearia = await resolverBarbeariaAtiva(barbeariaSlug)
  return barbearia?.id ?? null
}

// ---------- Cliente ----------

export async function carregarTelefoneContato(barbeariaSlug?: string): Promise<string> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return ''
  return obterTelefoneContato(barbeariaId)
}

export async function carregarCatalogo(barbeariaSlug?: string): Promise<{
  servicos: Servico[]
  profissionais: Profissional[]
  endereco: string
}> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return { servicos: [], profissionais: [], endereco: '' }

  const [servicos, profissionais, endereco] = await Promise.all([
    listarServicosAtivos(barbeariaId),
    listarProfissionaisAtivos(barbeariaId),
    obterEndereco(barbeariaId),
  ])
  return { servicos, profissionais, endereco }
}

export async function datasDisponiveisParaReserva(entrada: {
  barbeariaSlug?: string
  servicoId: string
  profissionalId: string
  dataAtual: string
  horaAtual: string
}): Promise<DataDisponivel[]> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return []

  return datasDisponiveis(
    barbeariaId,
    entrada.servicoId,
    entrada.profissionalId,
    agoraDoCliente(entrada.dataAtual, entrada.horaAtual),
  )
}

export async function horariosParaData(entrada: {
  barbeariaSlug?: string
  servicoId: string
  profissionalId: string
  data: string
  dataAtual: string
  horaAtual: string
}): Promise<string[]> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return []

  return horariosDisponiveis(
    barbeariaId,
    entrada.servicoId,
    entrada.profissionalId,
    entrada.data,
    agoraDoCliente(entrada.dataAtual, entrada.horaAtual),
  )
}

export async function confirmarReserva(
  entrada: NovaReserva & { barbeariaSlug?: string; dataAtual: string; horaAtual: string },
): Promise<Resultado<AgendamentoDetalhado>> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL

  const resultado = await confirmarAgendamento(
    barbeariaId,
    entrada,
    entrada.dataAtual,
    entrada.horaAtual,
  )
  if (resultado.ok) {
    await abrirSessaoCliente(barbeariaId, resultado.valor.telefone)
  }
  return resultado
}

export async function consultarPorTelefone(
  telefone: string,
  barbeariaSlug?: string,
): Promise<AgendamentoDetalhado[]> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return []

  const digitos = apenasDigitos(telefone)
  if (!telefoneValido(digitos)) return []

  const encontrados = await buscarPorTelefone(barbeariaId, digitos)
  // Registra a titularidade da consulta para autorizar cancelamentos apenas deste telefone e tenant
  await abrirSessaoCliente(barbeariaId, digitos)
  return encontrados
}

export async function cancelarReserva(
  id: string,
  dataAtual: string,
  horaAtual: string,
  barbeariaSlug?: string,
  telefoneInformado?: string,
): Promise<Resultado<AgendamentoDetalhado>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL

  const telefoneSessao = await obterTelefoneSessaoCliente(barbeariaId)
  if (!telefoneSessao) {
    return {
      ok: false,
      mensagem: 'Sessão de consulta expirada. Busque seus horários novamente com seu telefone.',
    }
  }

  if (telefoneInformado) {
    const digitosInformados = apenasDigitos(telefoneInformado)
    if (digitosInformados && digitosInformados !== telefoneSessao) {
      return {
        ok: false,
        mensagem: 'O telefone informado não corresponde à consulta atual. Busque novamente.',
      }
    }
  }

  const resultado = await cancelarAgendamento(barbeariaId, id, telefoneSessao, dataAtual, horaAtual)
  if (resultado.ok) {
    await notificarListaEsperaPorCancelamentoServico(barbeariaId, {
      profissionalId: resultado.valor.profissionalId,
      data: resultado.valor.data,
      horario: resultado.valor.horario,
    })
  }
  return resultado
}

export async function registrarAvaliacaoCliente(
  entrada: {
    agendamentoId: string
    nota: number
    comentario?: string
    barbeariaSlug?: string
  },
): Promise<Resultado<AvaliacaoCliente>> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL

  const telefoneSessao = await obterTelefoneSessaoCliente(barbeariaId)
  if (!telefoneSessao) {
    return {
      ok: false,
      mensagem: 'Sessão de consulta expirada. Busque seus horários novamente com seu telefone.',
    }
  }

  return registrarAvaliacaoAtendimento(barbeariaId, telefoneSessao, {
    agendamentoId: entrada.agendamentoId,
    nota: entrada.nota,
    comentario: entrada.comentario,
  })
}

export async function listarAvaliacoesDoTelefone(
  telefone: string,
  barbeariaSlug?: string,
): Promise<string[]> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return []
  return listarAgendamentosJaAvaliados(barbeariaId, telefone)
}

export async function listarAvaliacoesAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<AvaliacaoCliente[]>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return { ok: true, valor: await listarAvaliacoesBarbearia(barbeariaId) }
}

// ---------- Administração ----------

export async function entrarAdmin(
  email: string,
  senha: string,
  barbeariaSlug?: string,
): Promise<Resultado<null>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL

  const autenticacao = await autenticarAdmin(barbeariaId, email, senha)
  if (!autenticacao.ok) return autenticacao

  await abrirSessaoAdmin(barbeariaId, autenticacao.valor.id)
  return { ok: true, valor: null }
}

export type RetornoLoginAdminGlobal =
  | { tipo: 'redirecionar'; destino: string }
  | { tipo: 'escolher_barbearia'; opcoes: { slug: string; nome: string }[] }

export async function entrarAdminGlobal(
  email: string,
  senha: string,
  barbeariaSlugOpcional?: string,
): Promise<Resultado<RetornoLoginAdminGlobal>> {
  const autenticacao = await autenticarAdminGlobal(email, senha, barbeariaSlugOpcional)
  if (!autenticacao.ok) return autenticacao

  if (autenticacao.valor.length === 1) {
    const unico = autenticacao.valor[0]
    await abrirSessaoAdmin(unico.usuario.barbeariaId, unico.usuario.id)
    return {
      ok: true,
      valor: {
        tipo: 'redirecionar',
        destino: rotasDaBarbearia(unico.barbeariaSlug).admin,
      },
    }
  }

  return {
    ok: true,
    valor: {
      tipo: 'escolher_barbearia',
      opcoes: autenticacao.valor.map((item) => ({
        slug: item.barbeariaSlug,
        nome: item.barbeariaNome,
      })),
    },
  }
}

export async function sairAdmin(barbeariaSlug?: string): Promise<void> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return
  await encerrarSessaoAdmin(barbeariaId)
}

export async function adminAutenticado(barbeariaSlug?: string): Promise<boolean> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return false
  return (await obterSessaoAdmin(barbeariaId)) !== null
}

export async function carregarAdmin(barbeariaSlug?: string): Promise<Resultado<DadosAdmin>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL

  const usuario = await obterSessaoAdmin(barbeariaId)
  if (!usuario) return NAO_AUTORIZADO

  const [agendaBruta, servicos, profissionais, configuracao] = await Promise.all([
    listarAgenda(barbeariaId),
    listarServicos(barbeariaId),
    listarProfissionais(barbeariaId),
    obterConfiguracao(barbeariaId),
  ])

  const agenda =
    usuario.papel === 'profissional' && usuario.profissionalId
      ? agendaBruta.filter((item) => item.profissionalId === usuario.profissionalId)
      : agendaBruta

  return {
    ok: true,
    valor: {
      agenda,
      servicos,
      profissionais,
      expediente: configuracao.expediente,
      telefoneContato: configuracao.telefoneContato,
      endereco: configuracao.endereco,
      usuario,
    },
  }
}

export async function listarUsuariosAcessoAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<UsuarioAdminPublico[]>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  const usuario = await obterSessaoAdmin(barbeariaId)
  if (!usuario) return NAO_AUTORIZADO
  return { ok: true, valor: await listarUsuariosAcesso(barbeariaId) }
}

export async function criarUsuarioAcessoAdmin(
  entrada: {
    nome: string
    email: string
    senha: string
    papel: PapelAdmin
    profissionalId?: string | null
  },
  barbeariaSlug?: string,
): Promise<Resultado<UsuarioAdminPublico>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  const ator = await obterSessaoAdmin(barbeariaId)
  if (!ator) return NAO_AUTORIZADO
  return criarUsuarioAcesso(barbeariaId, ator, entrada)
}


export async function obterConfiguracaoInicial(
  barbeariaSlug?: string,
): Promise<Resultado<ConfiguracaoInicial | null>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return { ok: true, valor: await obterConfiguracaoInicialServico(barbeariaId) }
}

/** Erros lançados pelo banco viram mensagem; senão o Next mascara tudo em produção. */
async function comDetalheConfiguracaoInicial<T>(
  executar: () => Promise<Resultado<T>>,
): Promise<Resultado<T>> {
  try {
    return await executar()
  } catch (falha) {
    console.error('[configuracao-inicial] Falha ao salvar:', falha)
    const detalhe = falha instanceof Error ? falha.message : 'erro desconhecido'
    return { ok: false, mensagem: `Não foi possível salvar agora: ${detalhe}` }
  }
}

export async function salvarEtapaNegocioConfiguracaoInicial(
  dados: DadosEtapaNegocio,
  barbeariaSlug?: string,
): Promise<Resultado<ConfiguracaoInicial>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return comDetalheConfiguracaoInicial(() =>
    salvarEtapaNegocioConfiguracaoInicialServico(barbeariaId, dados),
  )
}

export async function salvarEtapaLocalEquipeConfiguracaoInicial(
  dados: DadosEtapaLocalEquipe,
  barbeariaSlug?: string,
): Promise<Resultado<ConfiguracaoInicial>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return comDetalheConfiguracaoInicial(() =>
    salvarEtapaLocalEquipeConfiguracaoInicialServico(barbeariaId, dados),
  )
}

export async function salvarEtapaServicosHorariosConfiguracaoInicial(
  dados: DadosEtapaServicosHorarios,
  barbeariaSlug?: string,
): Promise<Resultado<ConfiguracaoInicial>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return comDetalheConfiguracaoInicial(() =>
    salvarEtapaServicosHorariosConfiguracaoInicialServico(barbeariaId, dados),
  )
}

export async function concluirConfiguracaoInicial(
  barbeariaSlug?: string,
): Promise<Resultado<ConfiguracaoInicial>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return comDetalheConfiguracaoInicial(() => concluirConfiguracaoInicialServico(barbeariaId))
}

export async function salvarTelefoneContatoAdmin(
  telefone: string,
  barbeariaSlug?: string,
): Promise<Resultado<string>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return salvarTelefoneContato(barbeariaId, telefone)
}

export async function salvarEnderecoAdmin(
  endereco: string,
  barbeariaSlug?: string,
): Promise<Resultado<string>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return salvarEndereco(barbeariaId, endereco)
}

export async function concluirReserva(
  id: string,
  barbeariaSlug?: string,
): Promise<Resultado<AgendamentoDetalhado>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return concluirAgendamento(barbeariaId, id)
}

export async function criarAgendamentoAdmin(
  entrada: NovaReserva & { barbeariaSlug?: string; dataAtual: string; horaAtual: string },
): Promise<Resultado<AgendamentoDetalhado>> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO

  return confirmarAgendamento(
    barbeariaId,
    {
      servicoId: entrada.servicoId,
      profissionalId: entrada.profissionalId,
      data: entrada.data,
      horario: entrada.horario,
      clienteNome: entrada.clienteNome,
      telefone: entrada.telefone,
      observacoes: entrada.observacoes,
    },
    entrada.dataAtual,
    entrada.horaAtual,
  )
}

export async function atualizarContatoClienteAdmin(
  entrada: {
    telefoneAtual: string
    telefoneNovo: string
    clienteNome: string
    barbeariaSlug?: string
  },
): Promise<Resultado<{ agendamentosAtualizados: number }>> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return atualizarContatoClienteServico(barbeariaId, {
    telefoneAtual: entrada.telefoneAtual,
    telefoneNovo: entrada.telefoneNovo,
    clienteNome: entrada.clienteNome,
  })
}

export async function statusAutomacaoWhatsappAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<StatusAutomacaoWhatsapp>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return { ok: true, valor: await obterStatusAutomacaoWhatsapp(barbeariaId) }
}

export async function dispararConvitesRetornoAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<ResumoConvitesRetorno>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  const resumo = await processarConvitesRetornoAutomaticos()
  return { ok: true, valor: resumo }
}

export async function dispararLembretesAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<ResumoLembretes>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  const resumo = await processarLembretesAutomaticos()
  return { ok: true, valor: resumo }
}

export async function listarConfirmacoesWhatsappAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<ConfirmacaoWhatsappAdmin[]>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  const lista = await listarConfirmacoesWhatsapp(barbeariaId)
  return { ok: true, valor: lista }
}

export async function registrarConfirmacaoHorarioAdmin(entrada: {
  agendamentoId: string
  status: 'confirmado' | 'cancelado_pedido' | 'remarcar'
  barbeariaSlug?: string
}): Promise<Resultado<ConfirmacaoWhatsappAdmin>> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO

  const repositorio = obterRepositorio()
  const agendamento = await repositorio.obterAgendamentoPorId(barbeariaId, entrada.agendamentoId)
  if (!agendamento || agendamento.barbeariaId !== barbeariaId) {
    return { ok: false, mensagem: 'Agendamento não encontrado.' }
  }

  if (entrada.status === 'cancelado_pedido' && agendamento.status === 'Agendado') {
    try {
      await repositorio.atualizarStatus(barbeariaId, agendamento.id, 'Cancelado')
    } catch (erro) {
      return {
        ok: false,
        mensagem: erro instanceof Error ? erro.message : 'Não foi possível cancelar.',
      }
    }
  }

  const registro = await registrarConfirmacaoWhatsapp({
    agendamentoId: agendamento.id,
    barbeariaId,
    telefone: apenasDigitos(agendamento.telefone),
    clienteNome: agendamento.clienteNome,
    status: entrada.status,
    origem: 'painel',
    criadoEm: new Date().toISOString(),
    dataAgendamento: agendamento.data,
    horario: agendamento.horario,
  })
  return { ok: true, valor: registro }
}

export async function registrarRespostaConviteAdmin(
  entrada: { telefone: string; resposta: '1' | '2'; barbeariaSlug?: string },
): Promise<Resultado<ConviteRetornoCliente>> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO

  const resultado = await processarRespostaConviteRetorno({
    telefone: entrada.telefone,
    texto: entrada.resposta,
  })
  if (!resultado.ok || !resultado.convite) {
    return {
      ok: false,
      mensagem: resultado.mensagem || 'Não foi possível registrar a resposta.',
    }
  }
  if (resultado.convite.barbeariaId !== barbeariaId) {
    return { ok: false, mensagem: 'Este convite não pertence a esta barbearia.' }
  }
  return { ok: true, valor: resultado.convite }
}

export async function salvarServicoAdmin(
  dados: DadosServico,
  barbeariaSlug?: string,
): Promise<Resultado<Servico>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return salvarServico(barbeariaId, dados)
}

export async function salvarProfissionalAdmin(
  dados: DadosProfissional,
  barbeariaSlug?: string,
): Promise<Resultado<Profissional>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return salvarProfissional(barbeariaId, dados)
}

export async function excluirProfissionalAdmin(
  id: string,
  barbeariaSlug?: string,
): Promise<Resultado<null>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return excluirProfissional(barbeariaId, id)
}

export async function salvarExpedienteAdmin(
  expediente: Configuracao['expediente'],
  barbeariaSlug?: string,
): Promise<Resultado<Configuracao>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return salvarExpediente(barbeariaId, expediente)
}

export async function reagendarAutomaticoAdmin(
  entrada: NovaReserva & { barbeariaSlug?: string; dataAtual: string; horaAtual: string },
): Promise<Resultado<AgendamentoDetalhado>> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO

  return confirmarAgendamento(
    barbeariaId,
    {
      ...entrada,
      observacoes: entrada.observacoes || 'Reagendamento automático via WhatsApp (opção 1)',
    },
    entrada.dataAtual,
    entrada.horaAtual,
  )
}

// ---------- Plataforma (onboarding controlado) ----------

const PLATAFORMA_NAO_AUTORIZADA: Resultado<never> = {
  ok: false,
  mensagem: 'Sessão da plataforma expirada. Entre novamente.',
}

export async function plataformaAutenticada(): Promise<{
  configurada: boolean
  autenticada: boolean
  ator: string | null
}> {
  const configurada = plataformaConfigurada()
  if (!configurada) return { configurada: false, autenticada: false, ator: null }
  const sessao = await obterSessaoPlataforma()
  return { configurada: true, autenticada: sessao !== null, ator: sessao?.ator ?? null }
}

/** Primeira etapa do login: valida a chave e envia o código de 6 dígitos ao e-mail do admin. */
export async function entrarPlataforma(
  identificador: string,
  chave: string,
): Promise<Resultado<{ destinoCodigo: string }>> {
  if (!plataformaConfigurada()) {
    return {
      ok: false,
      mensagem: 'Área da plataforma desabilitada (PLATFORM_ADMIN_SECRET não configurada).',
    }
  }
  const ator = identificador.trim().toLowerCase()
  if (ator.length < 3) {
    return {
      ok: false,
      mensagem: 'Informe seu e-mail ou identificação de administrador da plataforma.',
    }
  }
  if (!validarChavePlataforma(chave)) {
    return {
      ok: false,
      mensagem: 'Chave inválida. Confira a chave PLATFORM_ADMIN_SECRET configurada na Vercel.',
    }
  }
  const emailAdmin = obterEmailAdminPlataforma()
  if (!emailAdmin) {
    return {
      ok: false,
      mensagem: 'Login em duas etapas indisponível: defina PLATFORM_ADMIN_EMAIL na Vercel.',
    }
  }
  if (!envioEmailConfigurado()) {
    return { ok: false, mensagem: 'Envio de e-mail indisponível (RESEND_API_KEY não configurada).' }
  }

  try {
    const codigo = await iniciarDesafioPlataforma(ator)
    await enviarEmailTransacional({
      para: emailAdmin,
      assunto: 'Código de acesso à plataforma BarberGold',
      html: `<p>Seu código de acesso à plataforma BarberGold é <strong style="font-size:20px">${codigo}</strong>.</p><p>Ele vale por 10 minutos. Se não foi você, ignore este e-mail e troque a chave PLATFORM_ADMIN_SECRET.</p>`,
      texto: `Seu código de acesso à plataforma BarberGold é ${codigo}. Ele vale por 10 minutos. Se não foi você, ignore este e-mail e troque a chave PLATFORM_ADMIN_SECRET.`,
    })
  } catch (falha) {
    console.error('[plataforma] Falha ao enviar código de acesso:', falha)
    const detalhe = falha instanceof Error ? falha.message : 'erro desconhecido'
    return { ok: false, mensagem: `Não foi possível enviar o código: ${detalhe}` }
  }

  const [usuario, dominio] = emailAdmin.split('@')
  const destinoCodigo = `${usuario.slice(0, 2)}***@${dominio}`
  return { ok: true, valor: { destinoCodigo } }
}

/** Segunda etapa do login: confere o código e abre a sessão da plataforma. */
export async function confirmarCodigoPlataforma(
  codigo: string,
): Promise<Resultado<{ ator: string }>> {
  if (!plataformaConfigurada()) {
    return { ok: false, mensagem: 'Área da plataforma desabilitada.' }
  }
  const resultado = await confirmarDesafioPlataforma(codigo)
  if (!resultado.ok) return { ok: false, mensagem: resultado.mensagem }
  await abrirSessaoPlataforma(resultado.ator)
  return { ok: true, valor: { ator: resultado.ator } }
}

export async function cancelarCodigoPlataforma(): Promise<void> {
  await cancelarDesafioPlataforma()
}

export async function sairPlataforma(): Promise<void> {
  await encerrarSessaoPlataforma()
}

export async function carregarBarbeariasPlataforma(): Promise<Resultado<Barbearia[]>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return { ok: true, valor: await listarBarbeariasPlataforma() }
}

export async function carregarAuditoriaPlataforma(): Promise<
  Resultado<RegistroAuditoriaPlataforma[]>
> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return { ok: true, valor: await listarAuditoriaPlataformaServico(50) }
}

export async function criarBarbeariaPlataforma(
  entrada: OnboardingBarbeariaInput,
): Promise<Resultado<Barbearia>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return cadastrarBarbeariaOnboarding(entrada, sessao.ator)
}

export async function carregarEdicaoBarbeariaPlataforma(
  barbeariaId: string,
): Promise<Resultado<DadosEdicaoPlataforma>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return obterDadosEdicaoPlataforma(barbeariaId)
}

export async function listarAdminsBarbeariaPlataforma(
  barbeariaId: string,
): Promise<Resultado<AdminPlataforma[]>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return listarAdminsPlataforma(barbeariaId)
}

export async function editarBarbeariaPlataforma(
  barbeariaId: string,
  entrada: EdicaoBarbeariaInput,
): Promise<Resultado<Barbearia>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return atualizarBarbeariaPlataforma(barbeariaId, entrada, sessao.ator)
}

export async function definirAtivaBarbeariaPlataformaAcao(
  barbeariaId: string,
  ativa: boolean,
): Promise<Resultado<Barbearia>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return definirAtivaBarbeariaPlataforma(barbeariaId, ativa, sessao.ator)
}

export async function redefinirSenhaAdminPlataformaAcao(
  barbeariaId: string,
  usuarioId: string,
  novaSenha: string,
): Promise<Resultado<null>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return redefinirSenhaAdminPlataforma(barbeariaId, usuarioId, novaSenha, sessao.ator)
}

export async function solicitarCadastroBarbearia(
  entrada: SolicitacaoCadastroInput,
): Promise<Resultado<SolicitacaoCadastro>> {
  return criarSolicitacaoCadastroServico(entrada)
}

export async function reenviarEmailConfirmacaoCadastro(
  solicitacaoId: string,
): Promise<Resultado<{ email: string }>> {
  return enviarConfirmacaoEmailCadastroServico(solicitacaoId)
}

export async function atualizarEmailSolicitacaoCadastro(
  solicitacaoId: string,
  novoEmail: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  return atualizarEmailSolicitacaoCadastroServico(solicitacaoId, novoEmail)
}

export async function confirmarEmailCadastroPorToken(
  token: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  return confirmarEmailCadastroPorTokenServico(token)
}

export async function solicitarRedefinicaoSenha(
  email: string,
): Promise<Resultado<{ mensagem: string }>> {
  const resultado = await solicitarRedefinicaoSenhaServico(email)
  if (!resultado.ok) return resultado
  return { ok: true, valor: { mensagem: MENSAGEM_REDEFINICAO_ENVIADA } }
}

export async function redefinirSenhaComToken(
  token: string,
  novaSenha: string,
): Promise<Resultado<{ email: string }>> {
  return redefinirSenhaPorTokenServico(token, novaSenha)
}

export async function entrarPainelAposConfirmacaoEmail(
  solicitacaoId: string,
): Promise<Resultado<{ destino: string }>> {
  return entrarPainelAposConfirmacaoEmailServico(solicitacaoId)
}

export async function verificarNomeNegocioDisponivel(
  nomeNegocio: string,
): Promise<VerificacaoNomeNegocio> {
  return verificarNomeNegocioDisponivelServico(nomeNegocio)
}

export async function carregarSolicitacoesCadastroPlataforma(): Promise<
  Resultado<SolicitacaoCadastro[]>
> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return { ok: true, valor: await listarSolicitacoesCadastroPlataforma(50) }
}

export async function confirmarPagamentoSolicitacaoPlataforma(
  id: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return confirmarPagamentoSolicitacaoServico(id, sessao.ator)
}

export async function aprovarSolicitacaoCadastroPlataforma(
  id: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return marcarSolicitacaoAprovadaServico(id)
}

export async function rejeitarSolicitacaoCadastroPlataforma(
  id: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return rejeitarSolicitacaoCadastroServico(id)
}

export async function carregarDestinatariosComunicadoPlataforma(): Promise<
  Resultado<DestinatarioComunicado[]>
> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  try {
    return { ok: true, valor: await listarDestinatariosTesteServico() }
  } catch (falha) {
    console.error('[comunicados] Falha ao carregar destinatários:', falha)
    const detalhe = falha instanceof Error ? falha.message : 'erro desconhecido'
    return { ok: false, mensagem: `Não foi possível carregar os destinatários: ${detalhe}` }
  }
}

export async function enviarComunicadoTestePlataforma(
  canal: CanalComunicado,
  contato: { email?: string; telefone?: string },
  assunto: string,
  corpo: string,
): Promise<Resultado<{ destinos: string[] }>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return enviarComunicadoTesteParaServico(canal, contato, assunto, corpo)
}

export async function enviarComunicadoTesteGratisPlataforma(
  canal: CanalComunicado,
  assunto: string,
  corpo: string,
): Promise<Resultado<ResultadoEnvioComunicado>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  return enviarComunicadoTesteGratisServico(canal, assunto, corpo, sessao.ator)
}

export async function descadastrarContatoComunicadoPlataforma(
  contato: string,
  tipo: 'email' | 'telefone',
): Promise<Resultado<{ contato: string; tipo: 'email' | 'telefone' }>> {
  const sessao = await obterSessaoPlataforma()
  if (!sessao) return PLATAFORMA_NAO_AUTORIZADA
  try {
    return await registrarDescadastroManualServico(contato, tipo)
  } catch (falha) {
    console.error('[comunicados] Falha ao descadastrar contato:', falha)
    const detalhe = falha instanceof Error ? falha.message : 'erro desconhecido'
    return { ok: false, mensagem: `Não foi possível descadastrar: ${detalhe}` }
  }
}

export async function entrarNaListaEspera(
  entrada: EntradaListaEspera & { barbeariaSlug?: string },
): Promise<Resultado<ItemListaEspera>> {
  const barbeariaId = await exigirBarbeariaId(entrada.barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  try {
    return await entrarListaEsperaServico(barbeariaId, entrada)
  } catch (falha) {
    console.error('[lista-espera] Falha ao entrar na lista:', falha)
    const detalhe = falha instanceof Error ? falha.message : 'erro desconhecido'
    return { ok: false, mensagem: `Não foi possível entrar na lista de espera: ${detalhe}` }
  }
}

export async function listarListaEsperaAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<ItemListaEspera[]>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  try {
    const lista = await listarListaEsperaServico(barbeariaId)
    return { ok: true, valor: lista }
  } catch (falha) {
    console.error('[lista-espera] Falha ao listar:', falha)
    const detalhe = falha instanceof Error ? falha.message : 'erro desconhecido'
    return { ok: false, mensagem: `Não foi possível carregar a lista de espera: ${detalhe}` }
  }
}

export async function atualizarStatusListaEsperaAdmin(
  id: string,
  status: StatusListaEspera,
  barbeariaSlug?: string,
): Promise<Resultado<true>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return atualizarStatusListaEsperaServico(barbeariaId, id, status)
}

export async function listarPortfolioVitrine(barbeariaSlug?: string): Promise<FotoPortfolio[]> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return []
  try {
    return await listarPortfolioServico(barbeariaId)
  } catch (falha) {
    console.error('[portfolio] Falha ao listar na vitrine:', falha)
    return []
  }
}

export async function listarPortfolioAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<FotoPortfolio[]>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  try {
    return { ok: true, valor: await listarPortfolioServico(barbeariaId) }
  } catch (falha) {
    const detalhe = falha instanceof Error ? falha.message : 'erro desconhecido'
    return { ok: false, mensagem: `Não foi possível carregar o portfólio: ${detalhe}` }
  }
}

export async function adicionarFotoPortfolioAdmin(formData: FormData): Promise<Resultado<true>> {
  const slug = formData.get('barbeariaSlug')
  const barbeariaId = await exigirBarbeariaId(typeof slug === 'string' ? slug : undefined)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO

  const arquivo = formData.get('arquivo')
  if (!(arquivo instanceof File)) return { ok: false, mensagem: 'Selecione uma foto.' }
  const titulo = formData.get('titulo')
  const servicoId = formData.get('servicoId')

  try {
    return await adicionarFotoPortfolioServico(barbeariaId, {
      arquivo,
      titulo: typeof titulo === 'string' ? titulo : '',
      servicoId: typeof servicoId === 'string' && servicoId ? servicoId : null,
    })
  } catch (falha) {
    console.error('[portfolio] Falha ao adicionar foto:', falha)
    const detalhe = falha instanceof Error ? falha.message : 'erro desconhecido'
    return { ok: false, mensagem: `Não foi possível salvar a foto: ${detalhe}` }
  }
}

export async function removerFotoPortfolioAdmin(
  id: string,
  barbeariaSlug?: string,
): Promise<Resultado<true>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return removerFotoPortfolioServico(barbeariaId, id)
}

export async function removerListaEsperaAdmin(
  id: string,
  barbeariaSlug?: string,
): Promise<Resultado<true>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return removerListaEsperaServico(barbeariaId, id)
}

export async function listarChavesPixEquipeAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<Record<string, string>>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  const mapa = await listarChavesPixEquipeServico(barbeariaId)
  return { ok: true, valor: mapa }
}

export async function salvarChavePixProfissionalAdmin(
  profissionalId: string,
  chavePix: string,
  barbeariaSlug?: string,
): Promise<Resultado<{ profissionalId: string; chavePix: string }>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return salvarChavePixProfissionalServico(barbeariaId, profissionalId, chavePix)
}

export async function obterStatusPixAsaasAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<{ configurado: boolean; ambiente: 'sandbox' | 'production' }>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return {
    ok: true,
    valor: {
      configurado: asaasPixConfigurado(),
      ambiente: obterAmbienteAsaas(),
    },
  }
}

export async function enviarPixComissaoAsaasAdmin(
  entrada: EntradaEnvioPixAsaas,
  barbeariaSlug?: string,
): Promise<Resultado<RepassePix>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  return enviarPixComissaoAsaasServico(barbeariaId, entrada)
}

export async function listarRepassesPixAdmin(
  barbeariaSlug?: string,
): Promise<Resultado<RepassePix[]>> {
  const barbeariaId = await exigirBarbeariaId(barbeariaSlug)
  if (!barbeariaId) return BARBEARIA_INDISPONIVEL
  if (!(await obterSessaoAdmin(barbeariaId))) return NAO_AUTORIZADO
  const lista = await listarRepassesPixServico(barbeariaId)
  return { ok: true, valor: lista }
}
