import 'server-only'

import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'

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

/* ---------- Segunda etapa: código de 6 dígitos enviado por e-mail ---------- */

const NOME_COOKIE_DESAFIO = 'barbergold_plataforma_desafio'
const DURACAO_DESAFIO_SEGUNDOS = 60 * 10
const MAX_TENTATIVAS_CODIGO = 5

/** E-mail que recebe o código. Fail-closed: sem ele o login não avança. */
export function obterEmailAdminPlataforma(): string | null {
  const valor = process.env.PLATFORM_ADMIN_EMAIL?.trim().toLowerCase()
  if (!valor || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) return null
  return valor
}

function hashCodigo(codigo: string, expiraEm: string, segredo: string): string {
  return createHmac('sha256', segredo).update(`codigo.${expiraEm}.${codigo}`).digest('hex')
}

function assinarDesafio(payload: string, segredo: string): string {
  return `${payload}.${assinar(payload, segredo)}`
}

function opcoesCookieDesafio(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  }
}

/** Gera o código, grava o desafio assinado em cookie e devolve o código para envio. */
export async function iniciarDesafioPlataforma(ator: string): Promise<string> {
  const segredo = obterSegredoPlataforma()
  if (!segredo) {
    throw new Error('PLATFORM_ADMIN_SECRET ausente ou curta demais (mínimo 32 caracteres).')
  }
  const atorCodificado = Buffer.from(ator.trim().toLowerCase(), 'utf8').toString('base64url')
  const codigo = String(randomInt(0, 1_000_000)).padStart(6, '0')
  const expiraEm = String(Math.floor(Date.now() / 1000) + DURACAO_DESAFIO_SEGUNDOS)
  const payload = `desafio.${atorCodificado}.${expiraEm}.0.${hashCodigo(codigo, expiraEm, segredo)}`

  const jar = await cookies()
  jar.set(
    NOME_COOKIE_DESAFIO,
    assinarDesafio(payload, segredo),
    opcoesCookieDesafio(DURACAO_DESAFIO_SEGUNDOS),
  )
  return codigo
}

export type ResultadoDesafioPlataforma =
  | { ok: true; ator: string }
  | { ok: false; mensagem: string }

const MENSAGEM_DESAFIO_EXPIRADO = 'O código expirou. Entre novamente para receber um novo.'

/** Confere o código digitado contra o desafio do cookie. Limita tentativas e expira em 10 minutos. */
export async function confirmarDesafioPlataforma(
  codigoInformado: string,
): Promise<ResultadoDesafioPlataforma> {
  const segredo = obterSegredoPlataforma()
  if (!segredo) return { ok: false, mensagem: 'Área da plataforma desabilitada.' }

  const jar = await cookies()
  const token = jar.get(NOME_COOKIE_DESAFIO)?.value
  if (!token) return { ok: false, mensagem: MENSAGEM_DESAFIO_EXPIRADO }

  const partes = token.split('.')
  if (partes.length !== 6 || partes[0] !== 'desafio') {
    jar.delete(NOME_COOKIE_DESAFIO)
    return { ok: false, mensagem: MENSAGEM_DESAFIO_EXPIRADO }
  }
  const [, atorCodificado, expiraEmStr, tentativasStr, hash, assinatura] = partes
  const payload = partes.slice(0, 5).join('.')

  const esperadaAssinatura = Buffer.from(assinar(payload, segredo), 'hex')
  const recebidaAssinatura = Buffer.from(assinatura, 'hex')
  if (
    esperadaAssinatura.length !== recebidaAssinatura.length ||
    !timingSafeEqual(esperadaAssinatura, recebidaAssinatura)
  ) {
    jar.delete(NOME_COOKIE_DESAFIO)
    return { ok: false, mensagem: MENSAGEM_DESAFIO_EXPIRADO }
  }

  const expiraEm = Number(expiraEmStr)
  const restanteSegundos = Math.floor(expiraEm - Date.now() / 1000)
  if (!Number.isFinite(expiraEm) || restanteSegundos <= 0) {
    jar.delete(NOME_COOKIE_DESAFIO)
    return { ok: false, mensagem: MENSAGEM_DESAFIO_EXPIRADO }
  }

  const tentativas = Number(tentativasStr)
  if (!Number.isInteger(tentativas) || tentativas >= MAX_TENTATIVAS_CODIGO) {
    jar.delete(NOME_COOKIE_DESAFIO)
    return { ok: false, mensagem: 'Muitas tentativas. Entre novamente para receber outro código.' }
  }

  const codigoLimpo = codigoInformado.replace(/\D/g, '')
  const esperadoHash = Buffer.from(hashCodigo(codigoLimpo, expiraEmStr, segredo), 'hex')
  const recebidoHash = Buffer.from(hash, 'hex')
  const confere =
    codigoLimpo.length === 6 &&
    esperadoHash.length === recebidoHash.length &&
    timingSafeEqual(esperadoHash, recebidoHash)

  if (!confere) {
    const proximas = tentativas + 1
    if (proximas >= MAX_TENTATIVAS_CODIGO) {
      jar.delete(NOME_COOKIE_DESAFIO)
      return { ok: false, mensagem: 'Muitas tentativas. Entre novamente para receber outro código.' }
    }
    const novoPayload = `desafio.${atorCodificado}.${expiraEmStr}.${proximas}.${hash}`
    jar.set(
      NOME_COOKIE_DESAFIO,
      assinarDesafio(novoPayload, segredo),
      opcoesCookieDesafio(restanteSegundos),
    )
    return { ok: false, mensagem: 'Código incorreto. Confira o e-mail e tente de novo.' }
  }

  jar.delete(NOME_COOKIE_DESAFIO)
  const ator = Buffer.from(atorCodificado, 'base64url').toString('utf8').trim()
  if (!ator) return { ok: false, mensagem: MENSAGEM_DESAFIO_EXPIRADO }
  return { ok: true, ator }
}

export async function cancelarDesafioPlataforma(): Promise<void> {
  const jar = await cookies()
  jar.delete(NOME_COOKIE_DESAFIO)
}
