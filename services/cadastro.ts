import { ACESSO_LIVRE_SEM_COBRANCA } from '@/constants/acesso-livre'
import { BARBEARIA_PADRAO_ID } from '@/constants/barbearia'
import { gerarHashSenha } from '@/lib/senha'
import { slugValido } from '@/lib/tenant'
import type { Resultado, SolicitacaoCadastro, SolicitacaoCadastroInput } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { type CampoDuplicidadeCadastro, ErroSolicitacaoDuplicada } from '@/storage/repositorio'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'
import { dispararConfirmacaoAposCadastro } from '@/services/email-confirmacao'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const SLUGS_RESERVADOS = new Set([
  BARBEARIA_PADRAO_ID,
  'romulo-barber',
  'admin',
  'agendar',
  'consultar',
  'api',
  'b',
  'plataforma',
  'login',
  'entrar',
  'cadastro',
  'para-barbearias',
  'novo',
  'demo',
])

/**
 * Termos de Uso e Política de Privacidade publicados em /termos e /privacidade.
 * Com true, o cadastro marca o aceite como concluído (sem flag de documentos pendentes).
 */
export const DOCUMENTOS_LEGAIS_PUBLICADOS = true

export function gerarSlugDoNegocio(nomeNegocio: string): string {
  return nomeNegocio
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

function mensagemDuplicidade(campo?: CampoDuplicidadeCadastro): string {
  switch (campo) {
    case 'email':
      return 'Já existe uma conta ou solicitação de cadastro com este e-mail.'
    case 'telefone':
      return 'Já existe uma barbearia ou solicitação de cadastro com este celular.'
    case 'nome_negocio':
      return 'Já existe um negócio ou solicitação de cadastro com este nome.'
    case 'slug':
      return 'Já existe uma barbearia ou solicitação com endereço (slug) semelhante. Tente especificar melhor o nome do negócio.'
    default:
      return 'Já existe uma barbearia ou solicitação de cadastro com estes dados.'
  }
}

function normalizarCpfCnpj(valor: string): string {
  return apenasDigitos(valor ?? '')
}

export async function criarSolicitacaoCadastroServico(
  entrada: SolicitacaoCadastroInput,
): Promise<Resultado<SolicitacaoCadastro>> {
  const nomeResponsavel = entrada.nomeResponsavel?.trim() ?? ''
  if (nomeResponsavel.length < 3 || nomeResponsavel.length > 120) {
    return {
      ok: false,
      mensagem: 'Informe o nome completo do responsável (entre 3 e 120 caracteres).',
    }
  }

  const telefoneDigitos = apenasDigitos(entrada.telefone ?? '')
  if (!telefoneValido(telefoneDigitos)) {
    return {
      ok: false,
      mensagem: 'Informe um celular válido com DDD (10 ou 11 dígitos).',
    }
  }

  const cpfCnpj = normalizarCpfCnpj(entrada.cpfCnpj ?? '')
  if (cpfCnpj.length !== 11 && cpfCnpj.length !== 14) {
    return { ok: false, mensagem: 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.' }
  }

  const email = entrada.email?.trim().toLowerCase() ?? ''
  if (!REGEX_EMAIL.test(email) || email.length > 160) {
    return { ok: false, mensagem: 'Informe um e-mail válido.' }
  }

  const senha = entrada.senha ?? ''
  const temNumero = /\d/.test(senha)
  const temSimbolo = /[^A-Za-z0-9]/.test(senha)
  if (senha.length < 8 || !temNumero || !temSimbolo) {
    return {
      ok: false,
      mensagem: 'A senha deve ter 8 ou mais caracteres, 1 número e 1 símbolo.',
    }
  }

  const nomeNegocio = entrada.nomeNegocio?.trim() ?? ''
  if (nomeNegocio.length < 3 || nomeNegocio.length > 120) {
    return {
      ok: false,
      mensagem: 'Informe o nome do negócio (entre 3 e 120 caracteres).',
    }
  }

  const slugSugerido = gerarSlugDoNegocio(nomeNegocio)
  if (!slugValido(slugSugerido) || slugSugerido.length < 3 || slugSugerido.length > 60) {
    return {
      ok: false,
      mensagem:
        'O nome do negócio precisa gerar um identificador válido (mínimo 3 letras ou números).',
    }
  }

  if (SLUGS_RESERVADOS.has(slugSugerido)) {
    return {
      ok: false,
      mensagem: 'Este nome de negócio utiliza um identificador reservado pela plataforma.',
    }
  }

  if (!entrada.cienciaTermos) {
    return {
      ok: false,
      mensagem:
        'Marque a caixa de ciência sobre os Termos de Uso e a Política de Privacidade para enviar a solicitação.',
    }
  }

  // Cupom é apenas registrado para análise posterior; nunca aplica desconto automático sem regra de planos/cupom.
  const cupomBruto = entrada.cupomInformado?.trim() ?? ''
  if (cupomBruto.length > 40) {
    return { ok: false, mensagem: 'O código de cupom deve ter no máximo 40 caracteres.' }
  }
  const cupomInformado = cupomBruto ? cupomBruto.toUpperCase() : null

  const PLANOS_VALIDOS = new Set([
    'Gold Start',
    'Gold Pro',
    'Gold Premium',
    'Empresarial',
    // Legado (ainda aceito em solicitações antigas)
    'Gold Starter',
    'Starter',
    'Básico',
    'Essencial',
    'Profissional',
  ])
  const planoBruto = entrada.planoInteresse?.trim() ?? ''
  const planoInteresse = PLANOS_VALIDOS.has(planoBruto) ? planoBruto : null

  const repositorio = obterRepositorio()

  try {
    const campoDuplicado = await repositorio.verificarDuplicidadeCadastro({
      email,
      telefone: telefoneDigitos,
      nomeNegocio,
      slugSugerido,
    })
    if (campoDuplicado) {
      return { ok: false, mensagem: mensagemDuplicidade(campoDuplicado) }
    }

    const solicitacao = await repositorio.criarSolicitacaoCadastro({
      status: 'pendente_aprovacao',
      pagamentoConfirmado: ACESSO_LIVRE_SEM_COBRANCA,
      nomeResponsavel,
      telefone: telefoneDigitos,
      cpfCnpj,
      email,
      nomeNegocio,
      slugSugerido,
      planoInteresse,
      cupomInformado,
      termosAceitos: DOCUMENTOS_LEGAIS_PUBLICADOS,
      termosPendentesPublicacao: !DOCUMENTOS_LEGAIS_PUBLICADOS,
      emailConfirmado: false,
      emailConfirmadoEm: null,
      barbeariaId: null,
      senhaHash: gerarHashSenha(senha),
    })

    await dispararConfirmacaoAposCadastro(solicitacao)

    return { ok: true, valor: solicitacao }
  } catch (erro) {
    if (erro instanceof ErroSolicitacaoDuplicada) {
      return { ok: false, mensagem: mensagemDuplicidade(erro.campo) }
    }
    const mensagemErro = erro instanceof Error ? erro.message : String(erro)
    console.error('[cadastro] Falha ao registrar solicitação:', mensagemErro)
    if (
      mensagemErro.toLowerCase().includes('solicitacoes_cadastro') ||
      mensagemErro.toLowerCase().includes('schema cache')
    ) {
      return {
        ok: false,
        mensagem:
          'A tabela solicitacoes_cadastro ainda não está disponível no banco. Aplique a migration e recarregue o schema do Supabase.',
      }
    }
    return {
      ok: false,
      mensagem: 'Não foi possível registrar sua solicitação agora. Tente novamente em instantes.',
    }
  }
}

export async function listarSolicitacoesCadastroPlataforma(
  limite = 50,
): Promise<SolicitacaoCadastro[]> {
  try {
    return await obterRepositorio().listarSolicitacoesCadastro(limite)
  } catch {
    return []
  }
}

export async function confirmarPagamentoSolicitacaoServico(
  id: string,
  ator: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  const repositorio = obterRepositorio()
  const atual = await repositorio.obterSolicitacaoCadastroPorId(id)
  if (!atual) {
    return { ok: false, mensagem: 'Solicitação de cadastro não encontrada.' }
  }
  if (atual.status !== 'pendente_aprovacao') {
    return { ok: false, mensagem: 'Somente solicitações pendentes podem ter pagamento confirmado.' }
  }
  if (atual.pagamentoConfirmado) {
    return { ok: true, valor: atual }
  }
  const atualizada = await repositorio.confirmarPagamentoSolicitacaoCadastro(id, ator)
  return { ok: true, valor: atualizada }
}

export async function marcarSolicitacaoAprovadaServico(
  id: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  const repositorio = obterRepositorio()
  const atual = await repositorio.obterSolicitacaoCadastroPorId(id)
  if (!atual) {
    return { ok: false, mensagem: 'Solicitação de cadastro não encontrada.' }
  }
  if (!atual.pagamentoConfirmado && !ACESSO_LIVRE_SEM_COBRANCA) {
    return {
      ok: false,
      mensagem:
        'O pagamento precisa ser confirmado pelo administrador da plataforma antes da aprovação.',
    }
  }
  if (atual.status === 'aprovada') {
    return { ok: true, valor: atual }
  }
  const atualizada = await repositorio.atualizarStatusSolicitacaoCadastro(id, 'aprovada')
  return { ok: true, valor: atualizada }
}

export async function rejeitarSolicitacaoCadastroServico(
  id: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  const repositorio = obterRepositorio()
  const atual = await repositorio.obterSolicitacaoCadastroPorId(id)
  if (!atual) {
    return { ok: false, mensagem: 'Solicitação de cadastro não encontrada.' }
  }
  if (atual.status !== 'pendente_aprovacao') {
    return { ok: false, mensagem: 'Somente solicitações pendentes podem ser rejeitadas.' }
  }
  const atualizada = await repositorio.atualizarStatusSolicitacaoCadastro(id, 'rejeitada')
  return { ok: true, valor: atualizada }
}

export type VerificacaoNomeNegocio = {
  disponivel: boolean
  motivo?: 'invalido' | 'reservado' | 'em_uso'
}

export async function verificarNomeNegocioDisponivelServico(
  nomeNegocioBruto: string,
): Promise<VerificacaoNomeNegocio> {
  const nomeNegocio = nomeNegocioBruto.trim()
  const slugSugerido = gerarSlugDoNegocio(nomeNegocio)
  if (nomeNegocio.length < 3 || !slugValido(slugSugerido) || slugSugerido.length < 3) {
    return { disponivel: false, motivo: 'invalido' }
  }
  if (SLUGS_RESERVADOS.has(slugSugerido)) {
    return { disponivel: false, motivo: 'reservado' }
  }

  const repositorio = obterRepositorio()
  const campoEmUso = await repositorio.verificarNomeNegocioEmUso({ nomeNegocio, slugSugerido })

  if (campoEmUso) {
    return { disponivel: false, motivo: 'em_uso' }
  }
  return { disponivel: true }
}
