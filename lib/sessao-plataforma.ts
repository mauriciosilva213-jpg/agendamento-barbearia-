import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'

import { cookies } from 'next/headers'

/**
 * Sessão do administrador da plataforma BarberGold (gestão de barbearias).
 * Completamente isolada dos cookies de administração de cada barbearia (`barbearia_admin_<slug>`).
 * Fail-closed: se PLATFORM_ADMIN_SECRET estiver ausente ou curta (< 32 chars), bloqueia qualquer acesso.
 */

const NOME_COOKIE = 'barbergold_plataforma'
const DURACAO_SEGUNDOS = 60 * 60 * 4

export interface SessaoPlataforma {
  ator: string
}

function obterSegredoPlataforma(): string | null {
  const valor = process.env.PLATFORM_ADMIN_SECRET?.trim()
  if (!valor || valor.length < 32) return null
  return valor
}

function compararEmTempoConstante(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

function assinar(payload: string, segredo: string): string {
  return createHmac('sha256', segredo).update(payload).digest('hex')
}

export function validarChavePlataforma(chaveInformada: string): boolean {
  // Aceita somente o valor puro (sem o nome da variável e sem aspas), como ele aparece após o "=" no arquivo.
  const segredo = obterSegredoPlataforma()
  if (!segredo) return false
  const limpa = chaveInformada.trim()
  if (!limpa) return false
  return compararEmTempoConstante(limpa, segredo)
}

export function plataformaConfigurada(): boolean {
  return obterSegredoPlataforma() !== null
}

export async function abrirSessaoPlataforma(ator: string): Promise<void> {
  const segredo = obterSegredoPlataforma()
  if (!segredo) {
    throw new Error('PLATFORM_ADMIN_SECRET ausente ou curta demais (mínimo 32 caracteres).')
  }
  const atorLimpo = ator.trim().toLowerCase()
  if (!atorLimpo) {
    throw new Error('Identificação do administrador da plataforma é obrigatória.')
  }
  const atorCodificado = Buffer.from(atorLimpo, 'utf8').toString('base64url')
  const expiraEm = String(Math.floor(Date.now() / 1000) + DURACAO_SEGUNDOS)
  const payload = `plataforma.${atorCodificado}.${expiraEm}`
  const token = `${payload}.${assinar(payload, segredo)}`

  const jar = await cookies()
  jar.set(NOME_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACAO_SEGUNDOS,
  })
}

export async function encerrarSessaoPlataforma(): Promise<void> {
  const jar = await cookies()
  jar.delete(NOME_COOKIE)
}

export async function obterSessaoPlataforma(): Promise<SessaoPlataforma | null> {
  const segredo = obterSegredoPlataforma()
  if (!segredo) return null

  const jar = await cookies()
  const token = jar.get(NOME_COOKIE)?.value
  if (!token) return null

  const partes = token.split('.')
  if (partes.length !== 4) return null

  const [escopo, atorCodificado, expiraEmStr, assinatura] = partes
  if (escopo !== 'plataforma' || !atorCodificado || !expiraEmStr || !assinatura) return null

  const expiraEm = Number(expiraEmStr)
  if (!Number.isFinite(expiraEm) || expiraEm * 1000 < Date.now()) return null

  const payload = `${escopo}.${atorCodificado}.${expiraEmStr}`
  const esperada = Buffer.from(assinar(payload, segredo), 'hex')
  const recebida = Buffer.from(assinatura, 'hex')
  if (esperada.length !== recebida.length) return null
  if (!timingSafeEqual(esperada, recebida)) return null

  const ator = Buffer.from(atorCodificado, 'base64url').toString('utf8').trim()
  if (!ator) return null
  return { ator }
}

export async function sessaoPlataformaAtiva(): Promise<boolean> {
  return (await obterSessaoPlataforma()) !== null
}
