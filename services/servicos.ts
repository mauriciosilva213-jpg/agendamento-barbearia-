import type { Resultado, Servico } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { criarId } from '@/utils/id'

export interface DadosServico {
  id?: string
  nome: string
  duracaoMinutos: number
  preco: number
  ativo: boolean
}

export function listarServicos(): Servico[] {
  return obterRepositorio().lerServicos()
}

export function listarServicosAtivos(): Servico[] {
  return listarServicos().filter((servico) => servico.ativo)
}

export function salvarServico(dados: DadosServico): Resultado<Servico> {
  const nome = dados.nome.trim()
  if (!nome) return { ok: false, mensagem: 'Informe o nome do serviço.' }
  if (!Number.isInteger(dados.duracaoMinutos) || dados.duracaoMinutos <= 0) {
    return { ok: false, mensagem: 'A duração precisa ser um número inteiro de minutos, maior que zero.' }
  }
  if (!Number.isFinite(dados.preco) || dados.preco < 0) {
    return { ok: false, mensagem: 'Informe um preço válido.' }
  }

  const repositorio = obterRepositorio()
  const lista = repositorio.lerServicos()

  if (dados.id) {
    const indice = lista.findIndex((servico) => servico.id === dados.id)
    if (indice < 0) return { ok: false, mensagem: 'Serviço não encontrado.' }
    const atualizado: Servico = {
      ...lista[indice],
      nome,
      duracaoMinutos: dados.duracaoMinutos,
      preco: dados.preco,
      ativo: dados.ativo,
    }
    const proxima = lista.slice()
    proxima[indice] = atualizado
    repositorio.gravarServicos(proxima)
    return { ok: true, valor: atualizado }
  }

  const servico: Servico = {
    id: criarId(),
    nome,
    duracaoMinutos: dados.duracaoMinutos,
    preco: dados.preco,
    ativo: dados.ativo,
  }
  repositorio.gravarServicos([...lista, servico])
  return { ok: true, valor: servico }
}
