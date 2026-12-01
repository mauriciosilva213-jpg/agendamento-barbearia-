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
  clienteNome: string
  telefone: string
  servicoId: string
  profissionalId: string
  data: string
  horario: string
  observacoes: string
  status: StatusAgendamento
  criadoEm: string
}

export interface ExpedienteDia {
  aberto: boolean
  inicio: string | null
  fim: string | null
}

export interface Configuracao {
  senhaAdmin: string
  intervaloMinutos: number
  telefoneContato: string
  expediente: Record<DiaSemana, ExpedienteDia>
}

export interface DadosAdmin {
  agenda: AgendamentoDetalhado[]
  servicos: Servico[]
  profissionais: Profissional[]
  expediente: Record<DiaSemana, ExpedienteDia>
  telefoneContato: string
}

export interface AgendamentoDetalhado extends Agendamento {
  servicoNome: string
  profissionalNome: string
  duracaoMinutos: number
  preco: number
}

export type Resultado<T> =
  | { ok: true; valor: T }
  | { ok: false; mensagem: string }
