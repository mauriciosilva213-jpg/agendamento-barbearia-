import {
  CHAVES,
  CONFIGURACAO_INICIAL,
  PROFISSIONAIS_INICIAIS,
  SENHA_INICIAL,
  SERVICOS_INICIAIS,
} from '@/constants/barbearia'
import type { Agendamento, Configuracao, Profissional, Servico } from '@/models/tipos'
import type { Repositorio } from '@/storage/repositorio'

function lerOuGravar<T>(chave: string, inicial: T): T {
  const bruto = window.localStorage.getItem(chave)
  if (bruto === null) {
    window.localStorage.setItem(chave, JSON.stringify(inicial))
    return JSON.parse(JSON.stringify(inicial)) as T
  }

  try {
    return JSON.parse(bruto) as T
  } catch {
    return JSON.parse(JSON.stringify(inicial)) as T
  }
}

function gravar<T>(chave: string, valor: T) {
  window.localStorage.setItem(chave, JSON.stringify(valor))
}

export function criarRepositorioLocal(): Repositorio {
  if (typeof window === 'undefined') {
    throw new Error('O LocalStorage só existe no navegador.')
  }

  return {
    lerServicos: () => {
      const atuais = lerOuGravar<Servico[]>(CHAVES.servicos, SERVICOS_INICIAIS)
      const ids = new Set(atuais.map((servico) => servico.id))
      const faltantes = SERVICOS_INICIAIS.filter((servico) => !ids.has(servico.id))
      if (faltantes.length === 0) return atuais
      const proxima = [...atuais, ...faltantes]
      gravar(CHAVES.servicos, proxima)
      return proxima
    },
    gravarServicos: (itens) => gravar(CHAVES.servicos, itens),
    lerProfissionais: () =>
      lerOuGravar<Profissional[]>(CHAVES.profissionais, PROFISSIONAIS_INICIAIS),
    gravarProfissionais: (itens) => gravar(CHAVES.profissionais, itens),
    lerAgendamentos: () => lerOuGravar<Agendamento[]>(CHAVES.agendamentos, []),
    gravarAgendamentos: (itens) => gravar(CHAVES.agendamentos, itens),
    lerConfiguracao: () => {
      const configuracao = lerOuGravar<Configuracao>(CHAVES.configuracao, CONFIGURACAO_INICIAL)
      if (configuracao.senhaAdmin === 'admin') {
        configuracao.senhaAdmin = SENHA_INICIAL
        gravar(CHAVES.configuracao, configuracao)
      }
      return configuracao
    },
    gravarConfiguracao: (configuracao) => gravar(CHAVES.configuracao, configuracao),
  }
}
