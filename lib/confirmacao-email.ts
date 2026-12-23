import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'

import { obterUrlPublicaApp } from '@/lib/email/url-publica'

/** Link de confirmação de e-mail do cadastro: válido por 48 horas. */
const VALIDADE_SEGUNDOS = 60 * 60 * 48

export interface PayloadConfirmacaoEmail {
  solicitacaoId: string
  email: string
  exp: number
}

function obterSegredoConfirmacao(): string | null {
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

export function confirmacaoEmailConfigurada(): boolean {
  return obterSegredoConfirmacao() !== null
}

export function gerarTokenConfirmacaoEmail(solicitacaoId: string, email: string): string {
  const segredo = obterSegredoConfirmacao()
  if (!segredo) {
    throw new Error('Segredo de confirmação de e-mail ausente (EMAIL_CONFIRM_SECRET ou ADMIN_SESSION_SECRET).')
  }
  const emailLimpo = email.trim().toLowerCase()
  const exp = Math.floor(Date.now() / 1000) + VALIDADE_SEGUNDOS
  const idCod = Buffer.from(solicitacaoId, 'utf8').toString('base64url')
  const emailCod = Buffer.from(emailLimpo, 'utf8').toString('base64url')
  const corpo = `confirmacao.${idCod}.${emailCod}.${exp}`
  return `${corpo}.${assinar(corpo, segredo)}`
}

export function verificarTokenConfirmacaoEmail(token: string): PayloadConfirmacaoEmail | null {
  const segredo = obterSegredoConfirmacao()
  if (!segredo) return null

  const partes = token.trim().split('.')
  if (partes.length !== 5) return null
  const [prefixo, idCod, emailCod, expStr, assinatura] = partes
  if (prefixo !== 'confirmacao' || !idCod || !emailCod || !expStr || !assinatura) return null

  const corpo = `confirmacao.${idCod}.${emailCod}.${expStr}`
  const esperada = assinar(corpo, segredo)
  if (!compararEmTempoConstante(assinatura, esperada)) return null

  const exp = Number(expStr)
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return null

  let solicitacaoId: string
  let email: string
  try {
    solicitacaoId = Buffer.from(idCod, 'base64url').toString('utf8')
    email = Buffer.from(emailCod, 'base64url').toString('utf8').trim().toLowerCase()
  } catch {
    return null
  }
  if (!solicitacaoId || !email) return null
  return { solicitacaoId, email, exp }
}

export function montarUrlConfirmacaoEmail(token: string): string {
  return `${obterUrlPublicaApp()}/confirmar-email?token=${encodeURIComponent(token)}`
}

/** Token de descadastro de comunicados. Não expira: o link de saída precisa funcionar sempre. */
export function gerarTokenDescadastro(contato: string): string | null {
  const segredo = obterSegredoConfirmacao()
  if (!segredo) return null
  const contatoCod = Buffer.from(contato.trim().toLowerCase(), 'utf8').toString('base64url')
  const corpo = `descadastro.${contatoCod}`
  return `${corpo}.${assinar(corpo, segredo)}`
}

export function verificarTokenDescadastro(token: string): string | null {
  const segredo = obterSegredoConfirmacao()
  if (!segredo) return null
  const partes = token.trim().split('.')
  if (partes.length !== 3) return null
  const [prefixo, contatoCod, assinatura] = partes
  if (prefixo !== 'descadastro' || !contatoCod || !assinatura) return null
  const corpo = `descadastro.${contatoCod}`
  if (!compararEmTempoConstante(assinatura, assinar(corpo, segredo))) return null
  const contato = Buffer.from(contatoCod, 'base64url').toString('utf8').trim().toLowerCase()
  return contato || null
}

export function montarUrlDescadastro(token: string): string {
  return `${obterUrlPublicaApp()}/descadastro?token=${encodeURIComponent(token)}`
}
