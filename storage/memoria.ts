import {
  CONFIGURACAO_INICIAL,
  PROFISSIONAIS_INICIAIS,
  SERVICOS_INICIAIS,
} from '@/constants/barbearia'
import type { Agendamento, Profissional, Servico } from '@/models/tipos'
import { ErroConflitoHorario, type Expediente, type Repositorio } from '@/storage/repositorio'
import { intervalosCruzam, minutosDoHorario } from '@/utils/tempo'

function copiar<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T
}

/** Repositório em memória, para testes. Replica as regras que o banco aplica. */
export function criarRepositorioMemoria(): Repositorio {
  let servicos: Servico[] = copiar(SERVICOS_INICIAIS)
  let profissionais: Profissional[] = copiar(PROFISSIONAIS_INICIAIS)
  let agendamentos: Agendamento[] = []
  let duracoes = new Map<string, number>()
  let expediente: Expediente = copiar(CONFIGURACAO_INICIAL.expediente)
  let telefoneContato = CONFIGURACAO_INICIAL.telefoneContato

  return {
    async listarServicos() {
      return copiar(servicos)
    },
    async salvarServico(servico) {
      const indice = servicos.findIndex((item) => item.id === servico.id)
      if (indice >= 0) servicos[indice] = copiar(servico)
      else servicos = [...servicos, copiar(servico)]
    },
    async listarProfissionais() {
      return copiar(profissionais)
    },
    async salvarProfissional(profissional) {
      const indice = profissionais.findIndex((item) => item.id === profissional.id)
      if (indice >= 0) profissionais[indice] = copiar(profissional)
      else profissionais = [...profissionais, copiar(profissional)]
    },
    async excluirProfissional(id) {
      profissionais = profissionais.filter((item) => item.id !== id)
    },
    async obterConfiguracao() {
      return {
        senhaAdmin: CONFIGURACAO_INICIAL.senhaAdmin,
        intervaloMinutos: CONFIGURACAO_INICIAL.intervaloMinutos,
        telefoneContato,
      }
    },
    async salvarTelefoneContato(telefone) {
      telefoneContato = telefone
    },
    async listarExpediente() {
      return copiar(expediente)
    },
    async salvarExpediente(proximo) {
      expediente = copiar(proximo)
    },
    async listarAgendamentos() {
      return copiar(agendamentos)
    },
    async inserirAgendamento(agendamento, duracaoMinutos) {
      const inicio = minutosDoHorario(agendamento.horario)
      const cruza = agendamentos.some(
        (item) =>
          item.status === 'Agendado' &&
          item.profissionalId === agendamento.profissionalId &&
          item.data === agendamento.data &&
          intervalosCruzam(
            inicio,
            inicio + duracaoMinutos,
            minutosDoHorario(item.horario),
            minutosDoHorario(item.horario) + (duracoes.get(item.id) ?? 0),
          ),
      )
      if (cruza && agendamento.status === 'Agendado') throw new ErroConflitoHorario()
      duracoes.set(agendamento.id, duracaoMinutos)
      agendamentos = [...agendamentos, copiar(agendamento)]
    },
    async atualizarStatus(id, status) {
      agendamentos = agendamentos.map((item) => (item.id === id ? { ...item, status } : item))
    },
  }
}
