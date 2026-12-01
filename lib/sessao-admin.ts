import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'

import { cookies } from 'next/headers'

/**
 * Sessão do administrador: um cookie httpOnly assinado com HMAC.
 * Não usa Supabase Auth. A senha é conferida no banco, e este cookie
 * só prova que a senha foi digitada recentemente.
 */

const NOME_COOKIE = 'barbearia_admin'
const DURACAO_SEGUNDOS = 60 * 60 * 8

function segredo(): string {
  const valor = process.env.ADMIN_SESSION_SECRET
  if (!valor || valor.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET ausente ou curto demais (mínimo 32 caracteres).')
  }
  return valor
}

function assinar(expiraEm: string): string {
  return createHmac('sha256', segredo()).update(expiraEm).digest('hex')
}

function criarToken(): string {
  const expiraEm = String(Math.floor(Date.now() / 1000) + DURACAO_SEGUNDOS)
  return `${expiraEm}.${assinar(expiraEm)}`
}

function tokenValido(token: string | undefined): boolean {
  if (!token) return false
  const [expiraEm, assinatura] = token.split('.')
  if (!expiraEm || !assinatura) return false
  if (Number(expiraEm) * 1000 < Date.now()) return false

  const esperada = Buffer.from(assinar(expiraEm), 'hex')
  const recebida = Buffer.from(assinatura, 'hex')
  return esperada.length === recebida.length && timingSafeEqual(esperada, recebida)
}

export async function abrirSessaoAdmin(): Promise<void> {
  const jar = await cookies()
  jar.set(NOME_COOKIE, criarToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACAO_SEGUNDOS,
  })
}

export async function encerrarSessaoAdmin(): Promise<void> {
  const jar = await cookies()
  jar.delete(NOME_COOKIE)
}

export async function sessaoAdminAtiva(): Promise<boolean> {
  const jar = await cookies()
  return tokenValido(jar.get(NOME_COOKIE)?.value)
}
