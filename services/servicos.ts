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

export async function listarServicos(barbeariaId: string): Promise<Servico[]> {
  return obterRepositorio().listarServicos(barbeariaId)
}

export async function listarServicosAtivos(barbeariaId: string): Promise<Servico[]> {
  return (await listarServicos(barbeariaId)).filter((servico) => servico.ativo)
}

export async function salvarServico(
  barbeariaId: string,
  dados: DadosServico,
): Promise<Resultado<Servico>> {
  const nome = dados.nome.trim()
  if (!nome) return { ok: false, mensagem: 'Informe o nome do serviço.' }
  if (!Number.isInteger(dados.duracaoMinutos) || dados.duracaoMinutos <= 0) {
    return { ok: false, mensagem: 'A duração precisa ser um número inteiro de minutos, maior que zero.' }
  }
  if (!Number.isFinite(dados.preco) || dados.preco < 0) {
    return { ok: false, mensagem: 'Informe um preço válido.' }
  }

  const repositorio = obterRepositorio()

  if (dados.id) {
    const atual = await repositorio.obterServico(barbeariaId, dados.id)
    if (!atual) return { ok: false, mensagem: 'Serviço não encontrado.' }
    const atualizado: Servico = {
      ...atual,
      nome,
      duracaoMinutos: dados.duracaoMinutos,
      preco: dados.preco,
      ativo: dados.ativo,
    }
    await repositorio.salvarServico(barbeariaId, atualizado)
    return { ok: true, valor: atualizado }
  }

  const servico: Servico = {
    id: criarId(),
    nome,
    duracaoMinutos: dados.duracaoMinutos,
    preco: dados.preco,
    ativo: dados.ativo,
  }
  await repositorio.salvarServico(barbeariaId, servico)
  return { ok: true, valor: servico }
}
