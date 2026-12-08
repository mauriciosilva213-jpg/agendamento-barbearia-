import type { Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

export async function atualizarContatoClienteServico(
  barbeariaId: string,
  entrada: {
    telefoneAtual: string
    telefoneNovo: string
    clienteNome: string
  },
): Promise<Resultado<{ agendamentosAtualizados: number }>> {
  const telefoneAtual = apenasDigitos(entrada.telefoneAtual)
  const telefoneNovo = apenasDigitos(entrada.telefoneNovo)
  const clienteNome = entrada.clienteNome?.trim() ?? ''

  if (clienteNome.length < 2) {
    return { ok: false, mensagem: 'Informe o nome do cliente.' }
  }
  if (!telefoneValido(telefoneAtual) || !telefoneValido(telefoneNovo)) {
    return { ok: false, mensagem: 'Informe telefones válidos com DDD (10 ou 11 dígitos).' }
  }

  const repositorio = obterRepositorio()

  try {
    const resultado = await repositorio.atualizarContatoCliente(barbeariaId, {
      telefoneAtual,
      telefoneNovo,
      clienteNome,
    })
    return { ok: true, valor: resultado }
  } catch (erro) {
    return {
      ok: false,
      mensagem: erro instanceof Error ? erro.message : 'Não foi possível atualizar o cadastro.',
    }
  }
}
