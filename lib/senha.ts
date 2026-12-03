import 'server-only'

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const ALGORITMO = 'scrypt'
const CUSTO_N = 16384
const BLOCO_R = 8
const PARALELO_P = 1
const TAMANHO_CHAVE = 64

/**
 * Gera hash seguro com salt aleatório individual por usuário.
 * Formato: scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>
 */
export function gerarHashSenha(senha: string): string {
  const salt = randomBytes(16)
  const derivada = scryptSync(senha, salt, TAMANHO_CHAVE, {
    N: CUSTO_N,
    r: BLOCO_R,
    p: PARALELO_P,
  })
  return `${ALGORITMO}$${CUSTO_N}$${BLOCO_R}$${PARALELO_P}$${salt.toString('hex')}$${derivada.toString('hex')}`
}

/** Verifica senha em tempo constante contra um hash gerado por `gerarHashSenha`. */
export function verificarSenha(senha: string, hashArmazenado: string): boolean {
  if (!senha || !hashArmazenado) return false

  const partes = hashArmazenado.split('$')
  if (partes.length !== 6) return false

  const [algoritmo, nStr, rStr, pStr, saltHex, hashHex] = partes
  if (algoritmo !== ALGORITMO) return false

  const N = Number(nStr)
  const r = Number(rStr)
  const p = Number(pStr)
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p)) return false
  if (N < 1024 || r < 1 || p < 1) return false

  try {
    const salt = Buffer.from(saltHex, 'hex')
    const esperado = Buffer.from(hashHex, 'hex')
    if (salt.length < 8 || esperado.length < 16) return false

    const calculado = scryptSync(senha, salt, esperado.length, { N, r, p })
    return calculado.length === esperado.length && timingSafeEqual(calculado, esperado)
  } catch {
    return false
  }
}
