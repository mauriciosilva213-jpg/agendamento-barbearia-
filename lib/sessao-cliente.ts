import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'

import { cookies } from 'next/headers'

import { slugValido } from '@/lib/tenant'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

/**
 * Sessão de titularidade do cliente para consulta e cancelamento público.
 * Vincula o navegador autenticado a `(barbeariaId, telefone)` via cookie httpOnly HMAC,
 * impedindo que terceiros cancelem agendamentos apenas conhecendo um UUID.
 */

const PREFIXO_COOKIE = 'barbearia_cliente_'
const DURACAO_SEGUNDOS = 60 * 60 * 2

function nomeCookie(barbeariaId: string): string {
  if (!slugValido(barbeariaId)) {
    throw new Error('Identificador de barbearia inválido para sessão de cliente.')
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

function criarToken(barbeariaId: string, telefone: string): string {
  const expiraEm = String(Math.floor(Date.now() / 1000) + DURACAO_SEGUNDOS)
  const payload = `cliente.${barbeariaId}.${telefone}.${expiraEm}`
  return `${payload}.${assinar(payload)}`
}

function lerTelefoneAutorizado(
  token: string | undefined,
  barbeariaEsperada: string,
): string | null {
  if (!token) return null
  const partes = token.split('.')
  if (partes.length !== 5) return null

  const [escopo, barbeariaId, telefone, expiraEmStr, assinatura] = partes
  if (escopo !== 'cliente' || !barbeariaId || !telefone || !expiraEmStr || !assinatura) {
    return null
  }
  if (barbeariaId !== barbeariaEsperada) return null
  if (!telefoneValido(telefone)) return null

  const expiraEm = Number(expiraEmStr)
  if (!Number.isFinite(expiraEm) || expiraEm * 1000 < Date.now()) return null

  const payload = `${escopo}.${barbeariaId}.${telefone}.${expiraEmStr}`
  const esperada = Buffer.from(assinar(payload), 'hex')
  const recebida = Buffer.from(assinatura, 'hex')
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) {
    return null
  }

  return telefone
}

export async function abrirSessaoCliente(barbeariaId: string, telefoneInformado: string): Promise<void> {
  const telefone = apenasDigitos(telefoneInformado)
  if (!slugValido(barbeariaId) || !telefoneValido(telefone)) return

  const jar = await cookies()
  jar.set(nomeCookie(barbeariaId), criarToken(barbeariaId, telefone), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACAO_SEGUNDOS,
  })
}

/** Retorna o telefone autorizado para esta barbearia na sessão atual, ou `null`. */
export async function obterTelefoneSessaoCliente(barbeariaId: string): Promise<string | null> {
  if (!slugValido(barbeariaId)) return null
  const jar = await cookies()
  return lerTelefoneAutorizado(jar.get(nomeCookie(barbeariaId))?.value, barbeariaId)
}
