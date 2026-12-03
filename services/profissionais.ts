import type { Profissional, Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { criarId } from '@/utils/id'

export interface DadosProfissional {
  id?: string
  nome: string
  ativo: boolean
}

export async function listarProfissionais(barbeariaId: string): Promise<Profissional[]> {
  return obterRepositorio().listarProfissionais(barbeariaId)
}

export async function listarProfissionaisAtivos(barbeariaId: string): Promise<Profissional[]> {
  return (await listarProfissionais(barbeariaId)).filter((profissional) => profissional.ativo)
}

export async function salvarProfissional(
  barbeariaId: string,
  dados: DadosProfissional,
): Promise<Resultado<Profissional>> {
  const nome = dados.nome.trim()
  if (!nome) return { ok: false, mensagem: 'Informe o nome do profissional.' }

  const repositorio = obterRepositorio()

  if (dados.id) {
    const atual = await repositorio.obterProfissional(barbeariaId, dados.id)
    if (!atual) return { ok: false, mensagem: 'Profissional não encontrado.' }
    const atualizado: Profissional = { ...atual, nome, ativo: dados.ativo }
    await repositorio.salvarProfissional(barbeariaId, atualizado)
    return { ok: true, valor: atualizado }
  }

  const profissional: Profissional = { id: criarId(), nome, ativo: dados.ativo }
  await repositorio.salvarProfissional(barbeariaId, profissional)
  return { ok: true, valor: profissional }
}

export async function excluirProfissional(
  barbeariaId: string,
  id: string,
): Promise<Resultado<null>> {
  const repositorio = obterRepositorio()
  const [atual, temAgendamentos] = await Promise.all([
    repositorio.obterProfissional(barbeariaId, id),
    repositorio.profissionalPossuiAgendamentos(barbeariaId, id),
  ])

  if (!atual) return { ok: false, mensagem: 'Profissional não encontrado.' }

  if (temAgendamentos) {
    return {
      ok: false,
      mensagem:
        'Este profissional já possui agendamentos no histórico. Para removê-lo de novas reservas, edite e desmarque "Ativo para novas reservas".',
    }
  }

  await repositorio.excluirProfissional(barbeariaId, id)
  return { ok: true, valor: null }
}
