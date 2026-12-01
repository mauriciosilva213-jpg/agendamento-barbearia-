import type { Profissional, Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { criarId } from '@/utils/id'

export interface DadosProfissional {
  id?: string
  nome: string
  ativo: boolean
}

export async function listarProfissionais(): Promise<Profissional[]> {
  return obterRepositorio().listarProfissionais()
}

export async function listarProfissionaisAtivos(): Promise<Profissional[]> {
  return (await listarProfissionais()).filter((profissional) => profissional.ativo)
}

export async function salvarProfissional(dados: DadosProfissional): Promise<Resultado<Profissional>> {
  const nome = dados.nome.trim()
  if (!nome) return { ok: false, mensagem: 'Informe o nome do profissional.' }

  const repositorio = obterRepositorio()

  if (dados.id) {
    const lista = await repositorio.listarProfissionais()
    const atual = lista.find((profissional) => profissional.id === dados.id)
    if (!atual) return { ok: false, mensagem: 'Profissional não encontrado.' }
    const atualizado: Profissional = { ...atual, nome, ativo: dados.ativo }
    await repositorio.salvarProfissional(atualizado)
    return { ok: true, valor: atualizado }
  }

  const profissional: Profissional = { id: criarId(), nome, ativo: dados.ativo }
  await repositorio.salvarProfissional(profissional)
  return { ok: true, valor: profissional }
}

export async function excluirProfissional(id: string): Promise<Resultado<null>> {
  const repositorio = obterRepositorio()
  const [profissionais, agendamentos] = await Promise.all([
    repositorio.listarProfissionais(),
    repositorio.listarAgendamentos(),
  ])

  const atual = profissionais.find((item) => item.id === id)
  if (!atual) return { ok: false, mensagem: 'Profissional não encontrado.' }

  const temAgendamentos = agendamentos.some((item) => item.profissionalId === id)
  if (temAgendamentos) {
    return {
      ok: false,
      mensagem:
        'Este profissional já possui agendamentos no histórico. Para removê-lo de novas reservas, edite e desmarque "Ativo para novas reservas".',
    }
  }

  await repositorio.excluirProfissional(id)
  return { ok: true, valor: null }
}
