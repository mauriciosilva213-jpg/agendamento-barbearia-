import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'

import { cookies } from 'next/headers'

import { slugValido } from '@/lib/tenant'
import type { UsuarioAdminPublico } from '@/models/tipos'
import { obterRepositorio } from '@/storage'

/**
 * Sessão administrativa individual por barbearia e usuário.
 * Cookie httpOnly assinado com HMAC-SHA256 vinculado a `(barbeariaId, usuarioId)`.
 */

const PREFIXO_COOKIE = 'barbearia_admin_'
const DURACAO_SEGUNDOS = 60 * 60 * 8

function nomeCookie(barbeariaId: string): string {
  if (!slugValido(barbeariaId)) {
    throw new Error('Identificador de barbearia inválido para sessão.')
  }
  return `${PREFIXO_COOKIE}${barbeariaId}`
}

function segredo(): string {
  const valor = process.env.ADMIN_SESSION_SECRET
  if (!valor || valor.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET ausente ou curto demais (mínimo 32 caracteres).')
  }
  return valor
}

function assinar(payload: string): string {
  return createHmac('sha256', segredo()).update(payload).digest('hex')
}

function criarToken(barbeariaId: string, usuarioId: string): string {
  const expiraEm = String(Math.floor(Date.now() / 1000) + DURACAO_SEGUNDOS)
  const payload = `admin.${barbeariaId}.${usuarioId}.${expiraEm}`
  return `${payload}.${assinar(payload)}`
}

interface PayloadSessaoAdmin {
  barbeariaId: string
  usuarioId: string
  expiraEm: number
}

function lerTokenValido(token: string | undefined, barbeariaEsperada: string): PayloadSessaoAdmin | null {
  if (!token) return null
  const partes = token.split('.')
  if (partes.length !== 5) return null

  const [escopo, barbeariaId, usuarioId, expiraEmStr, assinatura] = partes
  if (escopo !== 'admin' || !barbeariaId || !usuarioId || !expiraEmStr || !assinatura) {
    return null
  }
  if (barbeariaId !== barbeariaEsperada) return null

  const expiraEm = Number(expiraEmStr)
  if (!Number.isFinite(expiraEm) || expiraEm * 1000 < Date.now()) return null

  const payload = `${escopo}.${barbeariaId}.${usuarioId}.${expiraEmStr}`
  const esperada = Buffer.from(assinar(payload), 'hex')
  const recebida = Buffer.from(assinatura, 'hex')
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) {
    return null
  }

  return { barbeariaId, usuarioId, expiraEm }
}

export async function abrirSessaoAdmin(barbeariaId: string, usuarioId: string): Promise<void> {
  const jar = await cookies()
  jar.set(nomeCookie(barbeariaId), criarToken(barbeariaId, usuarioId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACAO_SEGUNDOS,
  })
}

export async function encerrarSessaoAdmin(barbeariaId: string): Promise<void> {
  const jar = await cookies()
  jar.delete(nomeCookie(barbeariaId))
}

/**
 * Valida o cookie assinado e confirma no repositório que o usuário continua ativo
 * e vinculado exatamente à barbearia solicitada.
 */
export async function obterSessaoAdmin(barbeariaId: string): Promise<UsuarioAdminPublico | null> {
  if (!slugValido(barbeariaId)) return null
  const jar = await cookies()
  const dados = lerTokenValido(jar.get(nomeCookie(barbeariaId))?.value, barbeariaId)
  if (!dados) return null

  const usuario = await obterRepositorio().obterUsuarioAdminPorId(barbeariaId, dados.usuarioId)
  if (!usuario || !usuario.ativo || usuario.barbeariaId !== barbeariaId) {
    return null
  }

  return {
    id: usuario.id,
    barbeariaId: usuario.barbeariaId,
    email: usuario.email,
    nome: usuario.nome,
    papel: usuario.papel,
    profissionalId: usuario.profissionalId ?? null,
  }
}

export async function sessaoAdminAtiva(barbeariaId: string): Promise<boolean> {
  return (await obterSessaoAdmin(barbeariaId)) !== null
}
