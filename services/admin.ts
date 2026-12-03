import { ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import { verificarSenha } from '@/lib/senha'
import type { Configuracao, Resultado, UsuarioAdminPublico } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { minutosDoHorario } from '@/utils/tempo'

export async function obterConfiguracao(barbeariaId: string): Promise<Configuracao> {
  const repositorio = obterRepositorio()
  const [configuracao, expediente] = await Promise.all([
    repositorio.obterConfiguracao(barbeariaId),
    repositorio.listarExpediente(barbeariaId),
  ])
  return { ...configuracao, expediente }
}

export async function obterTelefoneContato(barbeariaId: string): Promise<string> {
  const { telefoneContato } = await obterRepositorio().obterConfiguracao(barbeariaId)
  return telefoneContato
}

export async function salvarTelefoneContato(
  barbeariaId: string,
  telefone: string,
): Promise<Resultado<string>> {
  const limpo = telefone.trim()
  if (!limpo) return { ok: false, mensagem: 'Informe o telefone de contato.' }
  await obterRepositorio().salvarTelefoneContato(barbeariaId, limpo)
  return { ok: true, valor: limpo }
}

export async function obterEndereco(barbeariaId: string): Promise<string> {
  const { endereco } = await obterRepositorio().obterConfiguracao(barbeariaId)
  return endereco
}

export async function salvarEndereco(
  barbeariaId: string,
  endereco: string,
): Promise<Resultado<string>> {
  const limpo = endereco.trim()
  if (!limpo) return { ok: false, mensagem: 'Informe o endereço da barbearia.' }
  await obterRepositorio().salvarEndereco(barbeariaId, limpo)
  return { ok: true, valor: limpo }
}

/**
 * Autentica um administrador individual vinculado exatamente à barbearia informada.
 * Não utiliza senha compartilhada em texto simples.
 */
export async function autenticarAdmin(
  barbeariaId: string,
  emailInformado: string,
  senhaInformada: string,
): Promise<Resultado<UsuarioAdminPublico>> {
  const email = emailInformado.trim().toLowerCase()
  const senha = senhaInformada

  if (!email || !senha) {
    return { ok: false, mensagem: 'Informe e-mail e senha.' }
  }

  const usuario = await obterRepositorio().obterUsuarioAdminPorEmail(barbeariaId, email)
  if (!usuario || !usuario.ativo || usuario.barbeariaId !== barbeariaId) {
    return { ok: false, mensagem: 'E-mail ou senha inválidos.' }
  }

  if (!verificarSenha(senha, usuario.senhaHash)) {
    return { ok: false, mensagem: 'E-mail ou senha inválidos.' }
  }

  return {
    ok: true,
    valor: {
      id: usuario.id,
      barbeariaId: usuario.barbeariaId,
      email: usuario.email,
      nome: usuario.nome,
      papel: usuario.papel,
    },
  }
}

export async function salvarExpediente(
  barbeariaId: string,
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
  await repositorio.salvarExpediente(barbeariaId, normalizado)
  return { ok: true, valor: await obterConfiguracao(barbeariaId) }
}
