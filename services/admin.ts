import { ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import type { Configuracao, Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { minutosDoHorario } from '@/utils/tempo'

export async function obterConfiguracao(): Promise<Configuracao> {
  const repositorio = obterRepositorio()
  const [configuracao, expediente] = await Promise.all([
    repositorio.obterConfiguracao(),
    repositorio.listarExpediente(),
  ])
  return { ...configuracao, expediente }
}

export async function obterTelefoneContato(): Promise<string> {
  const { telefoneContato } = await obterRepositorio().obterConfiguracao()
  return telefoneContato
}

export async function salvarTelefoneContato(telefone: string): Promise<Resultado<string>> {
  const limpo = telefone.trim()
  if (!limpo) return { ok: false, mensagem: 'Informe o telefone de contato.' }
  await obterRepositorio().salvarTelefoneContato(limpo)
  return { ok: true, valor: limpo }
}

export async function senhaConfere(senha: string): Promise<boolean> {
  const { senhaAdmin } = await obterRepositorio().obterConfiguracao()
  return senha.trim() === senhaAdmin
}

export async function salvarExpediente(
  expediente: Configuracao['expediente'],
): Promise<Resultado<Configuracao>> {
  const normalizado = { ...expediente }

  for (const dia of ORDEM_DIAS) {
    const bloco = normalizado[dia]
    if (!bloco.aberto) {
      normalizado[dia] = { aberto: false, inicio: null, fim: null }
      continue
    }

    if (!bloco.inicio || !bloco.fim) {
      return { ok: false, mensagem: `Informe o início e o fim de ${ROTULO_DIA[dia]}.` }
    }
    if (minutosDoHorario(bloco.inicio) >= minutosDoHorario(bloco.fim)) {
      return { ok: false, mensagem: `O fim de ${ROTULO_DIA[dia]} precisa ser depois do início.` }
    }
  }

  const repositorio = obterRepositorio()
  await repositorio.salvarExpediente(normalizado)
  return { ok: true, valor: await obterConfiguracao() }
}
