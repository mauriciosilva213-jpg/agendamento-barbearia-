import {
  CONFIGURACAO_INICIAL,
  PROFISSIONAIS_INICIAIS,
  SERVICOS_INICIAIS,
} from '@/constants/barbearia'
import type { Agendamento, Configuracao, Profissional, Servico } from '@/models/tipos'
import type { Repositorio } from '@/storage/repositorio'

function copiar<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T
}

export function criarRepositorioMemoria(): Repositorio {
  let servicos = copiar(SERVICOS_INICIAIS)
  let profissionais = copiar(PROFISSIONAIS_INICIAIS)
  let agendamentos: Agendamento[] = []
  let configuracao = copiar(CONFIGURACAO_INICIAL)

  return {
    lerServicos: () => copiar(servicos),
    gravarServicos: (itens: Servico[]) => {
      servicos = copiar(itens)
    },
    lerProfissionais: () => copiar(profissionais),
    gravarProfissionais: (itens: Profissional[]) => {
      profissionais = copiar(itens)
    },
    lerAgendamentos: () => copiar(agendamentos),
    gravarAgendamentos: (itens: Agendamento[]) => {
      agendamentos = copiar(itens)
    },
    lerConfiguracao: () => copiar(configuracao),
    gravarConfiguracao: (proxima: Configuracao) => {
      configuracao = copiar(proxima)
    },
  }
}
