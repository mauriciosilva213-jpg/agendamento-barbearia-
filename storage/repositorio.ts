import type { Agendamento, Configuracao, Profissional, Servico, StatusAgendamento } from '@/models/tipos'

export type Expediente = Configuracao['expediente']

/** Lançado quando o banco recusa um agendamento que cruza outro do mesmo profissional. */
export class ErroConflitoHorario extends Error {
  constructor() {
    super('Horário já ocupado para este profissional.')
    this.name = 'ErroConflitoHorario'
  }
}

/**
 * Contrato de persistência. A regra de negócio chama só estes métodos.
 * Implementações: Supabase (produção) e memória (testes).
 */
export interface Repositorio {
  listarServicos(): Promise<Servico[]>
  salvarServico(servico: Servico): Promise<void>
  listarProfissionais(): Promise<Profissional[]>
  salvarProfissional(profissional: Profissional): Promise<void>
  excluirProfissional(id: string): Promise<void>
  obterConfiguracao(): Promise<{
    senhaAdmin: string
    intervaloMinutos: number
    telefoneContato: string
  }>
  salvarTelefoneContato(telefone: string): Promise<void>
  listarExpediente(): Promise<Expediente>
  salvarExpediente(expediente: Expediente): Promise<void>
  listarAgendamentos(): Promise<Agendamento[]>
  /** duracaoMinutos é a foto da duração do serviço no momento da reserva. */
  inserirAgendamento(agendamento: Agendamento, duracaoMinutos: number): Promise<void>
  atualizarStatus(id: string, status: StatusAgendamento): Promise<void>
}
