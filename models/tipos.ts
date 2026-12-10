export const STATUS_AGENDAMENTO = ['Agendado', 'Cancelado', 'Concluído'] as const

export type StatusAgendamento = (typeof STATUS_AGENDAMENTO)[number]

export const DIAS_SEMANA = [
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
  'domingo',
] as const

export type DiaSemana = (typeof DIAS_SEMANA)[number]

/** Papéis de acesso ao painel. `dono` = Gestor comercial. */
export type PapelAdmin = 'dono' | 'gerente' | 'recepcao' | 'profissional'

export interface Barbearia {
  id: string
  slug: string
  nome: string
  subtitulo: string
  logoUrl: string | null
  ficticia: boolean
  notificacoesAtivas: boolean
  ativa: boolean
}

export interface BarbeariaPublica {
  id: string
  slug: string
  nome: string
  subtitulo: string
  logoUrl: string | null
  ficticia: boolean
}

export interface UsuarioAdmin {
  id: string
  barbeariaId: string
  email: string
  nome: string
  senhaHash: string
  papel: PapelAdmin
  ativo: boolean
  /** Quando papel = profissional, limita a agenda a este profissional do catálogo. */
  profissionalId?: string | null
}

export interface UsuarioAdminPublico {
  id: string
  barbeariaId: string
  email: string
  nome: string
  papel: PapelAdmin
  profissionalId?: string | null
}

export interface Servico {
  id: string
  nome: string
  duracaoMinutos: number
  preco: number
  ativo: boolean
}

export interface Profissional {
  id: string
  nome: string
  ativo: boolean
}

export interface Agendamento {
  id: string
  barbeariaId: string
  clienteNome: string
  telefone: string
  servicoId: string
  profissionalId: string
  data: string
  horario: string
  /** Foto da duração do serviço no momento da reserva. */
  duracaoMinutos: number
  observacoes: string
  status: StatusAgendamento
  criadoEm: string
}

export interface ExpedienteDia {
  aberto: boolean
  inicio: string | null
  fim: string | null
  /** Intervalo em que a agenda não oferece horários. Ausente quando não há pausa. */
  pausaInicio?: string | null
  pausaFim?: string | null
  /** false quando o usuário desligou a pausa. Ausente nos cadastros anteriores. */
  pausaAtiva?: boolean
}

export interface Configuracao {
  intervaloMinutos: number
  telefoneContato: string
  endereco: string
  expediente: Record<DiaSemana, ExpedienteDia>
}

export interface DadosAdmin {
  agenda: AgendamentoDetalhado[]
  servicos: Servico[]
  profissionais: Profissional[]
  expediente: Record<DiaSemana, ExpedienteDia>
  telefoneContato: string
  endereco: string
  usuario: UsuarioAdminPublico
}

export interface AgendamentoDetalhado extends Agendamento {
  servicoNome: string
  profissionalNome: string
  preco: number
}

export type Resultado<T> =
  | { ok: true; valor: T }
  | { ok: false; mensagem: string }

export interface ServicoOnboardingInput {
  nome: string
  duracaoMinutos: number
  preco: number
}

export interface ProfissionalOnboardingInput {
  nome: string
}

export interface OnboardingBarbeariaInput {
  slug: string
  nome: string
  subtitulo: string
  logoUrl?: string | null
  telefoneContato: string
  endereco: string
  intervaloMinutos?: number
  expediente: Record<DiaSemana, ExpedienteDia>
  servicos: ServicoOnboardingInput[]
  profissionais: ProfissionalOnboardingInput[]
  admin: {
    nome: string
    email: string
    senha: string
  }
}

export interface RegistroOnboardingBarbearia {
  barbearia: Barbearia
  intervaloMinutos: number
  telefoneContato: string
  endereco: string
  expediente: Record<DiaSemana, ExpedienteDia>
  servicos: Servico[]
  profissionais: Profissional[]
  admin: {
    email: string
    nome: string
    senhaHash: string
    papel: PapelAdmin
  }
}

export type AcaoAuditoriaPlataforma =
  | 'barbearia_criada'
  | 'barbearia_editada'
  | 'barbearia_ativada'
  | 'barbearia_desativada'
  | 'admin_senha_redefinida'

export interface RegistroAuditoriaPlataforma {
  id: string
  ator: string
  acao: AcaoAuditoriaPlataforma
  barbeariaId: string
  detalhes: string
  criadoEm: string
}

export interface ConviteRetornoCliente {
  barbeariaId: string
  telefone: string
  clienteNome: string
  ultimoServico: string | null
  ultimaVisitaData: string | null
  ultimoEnvioEm: string | null
  resposta: '1' | '2' | null
  respondidoEm: string | null
  optOut: boolean
}

export type TipoAutomacaoWhatsapp = 'lembretes' | 'convites-retorno'

export interface ExecucaoAutomacaoWhatsapp {
  tipo: TipoAutomacaoWhatsapp
  executadoEm: string
  resumo: Record<string, unknown>
}

export interface StatusAutomacaoWhatsapp {
  whatsappConfigurado: boolean
  cronSecretConfigurado: boolean
  notificacoesBarbeariaAtivas: boolean
  intervaloConviteDias: number
  antecedenciaLembreteHoras: number
  ultimoLembreteCron: ExecucaoAutomacaoWhatsapp | null
  ultimoConviteCron: ExecucaoAutomacaoWhatsapp | null
  ultimoConviteBarbeariaEm: string | null
  totalConvitesBarbearia: number
  respostasConfirmar: number
  respostasNaoConfirmar: number
  aguardandoResposta: number
  convites: ConviteRetornoCliente[]
}

export type StatusSolicitacaoCadastro = 'pendente_aprovacao' | 'aprovada' | 'rejeitada'

export interface SolicitacaoCadastroInput {
  nomeResponsavel: string
  telefone: string
  cpfCnpj: string
  email: string
  senha: string
  nomeNegocio: string
  planoInteresse?: string
  cupomInformado?: string
  cienciaTermos: boolean
}

export interface SolicitacaoCadastro {
  id: string
  status: StatusSolicitacaoCadastro
  pagamentoConfirmado: boolean
  nomeResponsavel: string
  telefone: string
  cpfCnpj: string
  email: string
  nomeNegocio: string
  slugSugerido: string
  planoInteresse: string | null
  cupomInformado: string | null
  termosAceitos: boolean
  termosPendentesPublicacao: boolean
  emailConfirmado: boolean
  emailConfirmadoEm: string | null
  barbeariaId: string | null
  criadoEm: string
}

