import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

/** Link de redefinição de senha: válido por 1 hora. */
export const VALIDADE_REDEFINICAO_SEGUNDOS = 60 * 60

export interface PayloadRedefinicaoSenha {
  email: string
  impressao: string
  exp: number
}

export interface ContaParaImpressaoSenha {
  barbeariaId: string
  id: string
  senhaHash: string
  ativo: boolean
}

function obterSegredo(): string | null {
  const dedicado = process.env.EMAIL_CONFIRM_SECRET?.trim()
  if (dedicado && dedicado.length >= 32) return dedicado
  const admin = process.env.ADMIN_SESSION_SECRET?.trim()
  if (admin && admin.length >= 32) return admin
  const plataforma = process.env.PLATFORM_ADMIN_SECRET?.trim()
  if (plataforma && plataforma.length >= 32) return plataforma
  return null
}

function assinar(payload: string, segredo: string): string {
  return createHmac('sha256', segredo).update(payload).digest('hex')
}

function compararEmTempoConstante(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

export function redefinicaoSenhaConfigurada(): boolean {
  return obterSegredo() !== null
}

/** Muda quando qualquer senha ativa daquele e-mail muda, invalidando links antigos. */
export function impressaoSenhasAtivas(contas: ContaParaImpressaoSenha[]): string {
  const base = contas
    .filter((conta) => conta.ativo)
    .map((conta) => `${conta.barbeariaId}:${conta.id}:${conta.senhaHash}`)
    .sort()
    .join('|')
  return createHash('sha256').update(base).digest('hex').slice(0, 16)
}

export function gerarTokenRedefinicaoSenha(email: string, impressao: string): string {
  const segredo = obterSegredo()
  if (!segredo) {
    throw new Error(
      'Segredo de redefinição de senha ausente (EMAIL_CONFIRM_SECRET ou ADMIN_SESSION_SECRET).',
    )
  }
  const emailLimpo = email.trim().toLowerCase()
  const exp = Math.floor(Date.now() / 1000) + VALIDADE_REDEFINICAO_SEGUNDOS
  const emailCod = Buffer.from(emailLimpo, 'utf8').toString('base64url')
  const corpo = `redefinir.${emailCod}.${impressao}.${exp}`
  return `${corpo}.${assinar(corpo, segredo)}`
}

export function verificarTokenRedefinicaoSenha(token: string): PayloadRedefinicaoSenha | null {
  const segredo = obterSegredo()
  if (!segredo) return null

  const partes = token.trim().split('.')
  if (partes.length !== 5) return null
  const [prefixo, emailCod, impressao, expStr, assinatura] = partes
  if (prefixo !== 'redefinir' || !emailCod || !impressao || !expStr || !assinatura) return null

  const corpo = `redefinir.${emailCod}.${impressao}.${expStr}`
  const esperada = assinar(corpo, segredo)
  if (!compararEmTempoConstante(assinatura, esperada)) return null

  const exp = Number(expStr)
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return null

  let email: string
  try {
    email = Buffer.from(emailCod, 'base64url').toString('utf8').trim().toLowerCase()
  } catch {
    return null
  }
  if (!email || !/^[a-f0-9]{16}$/.test(impressao)) return null
  return { email, impressao, exp }
}

