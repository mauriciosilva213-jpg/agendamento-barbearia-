import type { Agendamento, Configuracao, Profissional, Servico } from '@/models/tipos'

export interface Repositorio {
  lerServicos(): Servico[]
  gravarServicos(itens: Servico[]): void
  lerProfissionais(): Profissional[]
  gravarProfissionais(itens: Profissional[]): void
  lerAgendamentos(): Agendamento[]
  gravarAgendamentos(itens: Agendamento[]): void
  lerConfiguracao(): Configuracao
  gravarConfiguracao(configuracao: Configuracao): void
}
