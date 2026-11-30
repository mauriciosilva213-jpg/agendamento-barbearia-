import type { Profissional, Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { criarId } from '@/utils/id'

export interface DadosProfissional {
  id?: string
  nome: string
  ativo: boolean
}

export function listarProfissionais(): Profissional[] {
  return obterRepositorio().lerProfissionais()
}

export function listarProfissionaisAtivos(): Profissional[] {
  return listarProfissionais().filter((profissional) => profissional.ativo)
}

export function salvarProfissional(dados: DadosProfissional): Resultado<Profissional> {
  const nome = dados.nome.trim()
  if (!nome) return { ok: false, mensagem: 'Informe o nome do profissional.' }

  const repositorio = obterRepositorio()
  const lista = repositorio.lerProfissionais()

  if (dados.id) {
    const indice = lista.findIndex((profissional) => profissional.id === dados.id)
    if (indice < 0) return { ok: false, mensagem: 'Profissional não encontrado.' }
    const atualizado: Profissional = { ...lista[indice], nome, ativo: dados.ativo }
    const proxima = lista.slice()
    proxima[indice] = atualizado
    repositorio.gravarProfissionais(proxima)
    return { ok: true, valor: atualizado }
  }

  const profissional: Profissional = { id: criarId(), nome, ativo: dados.ativo }
  repositorio.gravarProfissionais([...lista, profissional])
  return { ok: true, valor: profissional }
}
