import type {
  AcaoAuditoriaPlataforma,
  Agendamento,
  Barbearia,
  Configuracao,
  ConviteRetornoCliente,
  ExecucaoAutomacaoWhatsapp,
  Profissional,
  TipoAutomacaoWhatsapp,
  RegistroAuditoriaPlataforma,
  RegistroOnboardingBarbearia,
  Servico,
  SolicitacaoCadastro,
  StatusAgendamento,
  StatusSolicitacaoCadastro,
  UsuarioAdmin,
} from '@/models/tipos'
import type { AvaliacaoCliente } from '@/utils/avaliacoes'
import type {
  ConfiguracaoInicial,
  DadosEtapaLocalEquipe,
  DadosEtapaNegocio,
  DadosEtapaServicosHorarios,
} from '@/models/configuracao-inicial'

export type Expediente = Configuracao['expediente']

/** Lançado quando o banco recusa um agendamento que cruza outro do mesmo profissional na mesma barbearia. */
export class ErroConflitoHorario extends Error {
  constructor() {
    super('Horário já ocupado para este profissional.')
    this.name = 'ErroConflitoHorario'
  }
}

/** Lançado quando o banco recusa vínculo cruzado entre barbearias (serviço ou profissional de outro tenant). */
export class ErroIntegridadeTenant extends Error {
  constructor(mensagem = 'Serviço ou profissional não pertence a esta barbearia.') {
    super(mensagem)
    this.name = 'ErroIntegridadeTenant'
  }
}

/** Lançado quando o banco recusa cadastro de barbearia com slug já existente. */
export class ErroSlugDuplicado extends Error {
  constructor(mensagem = 'Já existe uma barbearia cadastrada com este slug.') {
    super(mensagem)
    this.name = 'ErroSlugDuplicado'
  }
}

/** Lançado quando já existe avaliação para o mesmo agendamento. */
export class ErroAvaliacaoDuplicada extends Error {
  constructor(mensagem = 'Este atendimento já foi avaliado.') {
    super(mensagem)
    this.name = 'ErroAvaliacaoDuplicada'
  }
}

export type CampoDuplicidadeCadastro = 'email' | 'telefone' | 'nome_negocio' | 'slug'

/** Lançado quando o banco recusa uma solicitação de cadastro duplicada. */
export class ErroSolicitacaoDuplicada extends Error {
  campo?: CampoDuplicidadeCadastro
  constructor(mensagem = 'Já existe um cadastro ou solicitação com estes dados.', campo?: CampoDuplicidadeCadastro) {
    super(mensagem)
    this.name = 'ErroSolicitacaoDuplicada'
    this.campo = campo
  }
}

export interface FiltroAgendamentosPeriodo {
  profissionalId: string
  dataInicio: string
  dataFim: string
  apenasAgendados?: boolean
}

/**
 * Contrato de persistência multiempresa.
 * Todas as leituras e gravações recebem `barbeariaId` explícito e filtram na camada de dados.
 */
export interface Repositorio {
  // Barbearias
  obterBarbeariaPorId(barbeariaId: string): Promise<Barbearia | null>
  obterBarbeariaPorSlug(slug: string): Promise<Barbearia | null>
  listarBarbearias(): Promise<Barbearia[]>
  listarBarbeariasElegiveisLembrete(): Promise<Barbearia[]>
  criarBarbeariaOnboarding(registro: RegistroOnboardingBarbearia): Promise<Barbearia>
  atualizarBarbearia(
    barbeariaId: string,
    dados: { nome: string; subtitulo: string; logoUrl: string | null; ativa: boolean },
  ): Promise<void>

  // Auditoria da plataforma (nunca grava senhas, hashes ou chaves)
  registrarAuditoriaPlataforma(entrada: {
    ator: string
    acao: AcaoAuditoriaPlataforma
    barbeariaId: string
    detalhes?: string
  }): Promise<void>
  listarAuditoriaPlataforma(limite?: number): Promise<RegistroAuditoriaPlataforma[]>

  // Catálogo
  listarServicos(barbeariaId: string): Promise<Servico[]>
  obterServico(barbeariaId: string, id: string): Promise<Servico | null>
  salvarServico(barbeariaId: string, servico: Servico): Promise<void>

  listarProfissionais(barbeariaId: string): Promise<Profissional[]>
  obterProfissional(barbeariaId: string, id: string): Promise<Profissional | null>
  salvarProfissional(barbeariaId: string, profissional: Profissional): Promise<void>
  excluirProfissional(barbeariaId: string, id: string): Promise<void>

  // Configuração e expediente
  obterConfiguracao(barbeariaId: string): Promise<{
    intervaloMinutos: number
    telefoneContato: string
    endereco: string
  }>
  salvarTelefoneContato(barbeariaId: string, telefone: string): Promise<void>
  salvarEndereco(barbeariaId: string, endereco: string): Promise<void>
  listarExpediente(barbeariaId: string): Promise<Expediente>
  salvarExpediente(barbeariaId: string, expediente: Expediente): Promise<void>

  // Agendamentos (sempre filtrados no banco por barbeariaId)
  listarAgendamentos(barbeariaId: string): Promise<Agendamento[]>
  listarAgendamentosPorPeriodo(
    barbeariaId: string,
    filtro: FiltroAgendamentosPeriodo,
  ): Promise<Agendamento[]>
  listarAgendamentosPorTelefone(barbeariaId: string, telefone: string): Promise<Agendamento[]>
  obterAgendamentoPorId(barbeariaId: string, id: string): Promise<Agendamento | null>
  profissionalPossuiAgendamentos(barbeariaId: string, profissionalId: string): Promise<boolean>
  inserirAgendamento(barbeariaId: string, agendamento: Agendamento): Promise<void>
  atualizarStatus(barbeariaId: string, id: string, status: StatusAgendamento): Promise<void>
  /**
   * Atualiza nome e/ou telefone do cliente nos agendamentos (e convites de retorno)
   * desta barbearia. Usado quando o cadastro muda o celular.
   */
  atualizarContatoCliente(
    barbeariaId: string,
    entrada: {
      telefoneAtual: string
      telefoneNovo: string
      clienteNome: string
    },
  ): Promise<{ agendamentosAtualizados: number }>

  /**
   * Remove agendamentos com data estritamente anterior a `dataLimite` (AAAA-MM-DD).
   * Rotina de retenção LGPD (política: 30 dias).
   */
  excluirAgendamentosAnterioresA(
    barbeariaId: string,
    dataLimite: string,
  ): Promise<{ excluidos: number }>

  /**
   * Anonimiza avaliações com data de atendimento anterior a `dataLimite`
   * (remove telefone, nome e comentário; mantém nota/profissional para métricas).
   */
  anonimizarAvaliacoesAnterioresA(
    barbeariaId: string,
    dataLimite: string,
  ): Promise<{ anonimizadas: number }>

  /**
   * Remove convites de retorno vencidos: sem visita recente e sem agendamentos
   * restantes para o telefone na barbearia.
   */
  excluirConvitesRetornoVencidos(
    barbeariaId: string,
    dataLimite: string,
  ): Promise<{ excluidos: number }>

  // Autenticação administrativa individual por barbearia
  obterUsuarioAdminPorEmail(barbeariaId: string, email: string): Promise<UsuarioAdmin | null>
  obterUsuarioAdminPorId(barbeariaId: string, usuarioId: string): Promise<UsuarioAdmin | null>
  listarUsuariosAdmin(barbeariaId: string): Promise<UsuarioAdmin[]>
  /** Contas de painel com este e-mail, em qualquer barbearia. Usado na redefinição de senha. */
  listarUsuariosAdminPorEmail(email: string): Promise<UsuarioAdmin[]>
  criarUsuarioAdmin(barbeariaId: string, usuario: UsuarioAdmin): Promise<void>
  atualizarSenhaUsuarioAdmin(barbeariaId: string, usuarioId: string, senhaHash: string): Promise<void>

  // Lembretes WhatsApp com trava atômica contra concorrência
  reivindicarLembretesPendentes(
    barbeariaId: string,
    inicioMinIso: string,
    inicioMaxIso: string,
    lockMinutos?: number,
  ): Promise<Agendamento[]>
  confirmarLembreteEnviado(barbeariaId: string, agendamentoId: string): Promise<void>
  liberarLockLembrete(barbeariaId: string, agendamentoId: string): Promise<void>

  // Convites automáticos de retorno (ex.: a cada 15 dias)
  obterConviteRetorno(
    barbeariaId: string,
    telefone: string,
  ): Promise<ConviteRetornoCliente | null>
  registrarConviteRetornoEnviado(entrada: {
    barbeariaId: string
    telefone: string
    clienteNome: string
    ultimoServico?: string
    ultimaVisitaData?: string
  }): Promise<void>
  registrarRespostaConviteRetorno(entrada: {
    telefone: string
    resposta: '1' | '2'
  }): Promise<ConviteRetornoCliente | null>
  listarConvitesRetornoBarbearia(barbeariaId: string): Promise<ConviteRetornoCliente[]>
  registrarExecucaoAutomacaoWhatsapp(
    tipo: TipoAutomacaoWhatsapp,
    resumo: Record<string, unknown>,
  ): Promise<void>
  obterExecucaoAutomacaoWhatsapp(
    tipo: TipoAutomacaoWhatsapp,
  ): Promise<ExecucaoAutomacaoWhatsapp | null>

  // Avaliações de atendimento (cliente → painel)
  inserirAvaliacao(barbeariaId: string, avaliacao: AvaliacaoCliente): Promise<AvaliacaoCliente>
  listarAvaliacoes(barbeariaId: string): Promise<AvaliacaoCliente[]>
  obterAvaliacaoPorAgendamento(
    barbeariaId: string,
    agendamentoId: string,
  ): Promise<AvaliacaoCliente | null>
  listarIdsAgendamentosAvaliados(
    barbeariaId: string,
    telefone: string,
  ): Promise<string[]>

  // Solicitações de cadastro (pendentes de aprovação; não ativam barbearia)
  verificarDuplicidadeCadastro(entrada: {
    email: string
    telefone: string
    nomeNegocio: string
    slugSugerido: string
  }): Promise<CampoDuplicidadeCadastro | null>
  verificarNomeNegocioEmUso(entrada: {
    nomeNegocio: string
    slugSugerido: string
  }): Promise<Extract<CampoDuplicidadeCadastro, 'nome_negocio' | 'slug'> | null>
  criarSolicitacaoCadastro(
    entrada: Omit<SolicitacaoCadastro, 'id' | 'criadoEm'> & { senhaHash: string },
  ): Promise<SolicitacaoCadastro>
  listarSolicitacoesCadastro(limite?: number): Promise<SolicitacaoCadastro[]>

  // Descadastro de comunicados (prospecção)
  listarDescadastrosComunicado(): Promise<string[]>
  registrarDescadastroComunicado(contato: string, tipo: 'email' | 'telefone'): Promise<void>
  obterSolicitacaoCadastroPorId(id: string): Promise<SolicitacaoCadastro | null>
  confirmarPagamentoSolicitacaoCadastro(id: string, ator: string): Promise<SolicitacaoCadastro>
  atualizarStatusSolicitacaoCadastro(
    id: string,
    status: StatusSolicitacaoCadastro,
  ): Promise<SolicitacaoCadastro>
  atualizarEmailSolicitacaoCadastro(id: string, email: string): Promise<SolicitacaoCadastro>
  marcarEmailConfirmadoSolicitacaoCadastro(id: string): Promise<SolicitacaoCadastro>
  obterSenhaHashSolicitacaoCadastro(id: string): Promise<string | null>
  vincularBarbeariaSolicitacaoCadastro(id: string, barbeariaId: string): Promise<SolicitacaoCadastro>

  // Configuração inicial (wizard pós-confirmação de e-mail)
  obterConfiguracaoInicial(barbeariaId: string): Promise<ConfiguracaoInicial | null>
  salvarEtapaNegocioConfiguracaoInicial(
    barbeariaId: string,
    dados: DadosEtapaNegocio,
  ): Promise<ConfiguracaoInicial>
  salvarEtapaLocalEquipeConfiguracaoInicial(
    barbeariaId: string,
    dados: DadosEtapaLocalEquipe,
  ): Promise<ConfiguracaoInicial>
  salvarEtapaServicosHorariosConfiguracaoInicial(
    barbeariaId: string,
    dados: DadosEtapaServicosHorarios,
  ): Promise<ConfiguracaoInicial>
  concluirConfiguracaoInicial(barbeariaId: string): Promise<ConfiguracaoInicial>
}
