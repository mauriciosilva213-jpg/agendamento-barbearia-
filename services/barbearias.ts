import { BARBEARIA_PADRAO, BARBEARIA_PADRAO_ID } from '@/constants/barbearia'
import { normalizarSlug, paraBarbeariaPublica, slugValido } from '@/lib/tenant'
import type { Barbearia, BarbeariaPublica } from '@/models/tipos'
import { obterRepositorio } from '@/storage'

/**
 * Resolve uma barbearia ativa pelo slug.
 * Nunca confia em slug arbitrário: valida formato e confirma existência/status ativo no repositório.
 */
export async function resolverBarbeariaAtiva(slug?: string | null): Promise<Barbearia | null> {
  const normalizado = normalizarSlug(slug)
  if (!slugValido(normalizado)) return null

  const barbearia = await obterRepositorio().obterBarbeariaPorSlug(normalizado)
  if (!barbearia || !barbearia.ativa) return null
  return barbearia
}

/**
 * Resolve metadados públicos de uma barbearia para renderização de páginas.
 * Para a rota padrão (`joao-guilherme`), mantém fallback seguro caso o banco ainda não esteja acessível no build estático.
 */
export async function obterBarbeariaPublicaPorSlug(
  slug?: string | null,
): Promise<BarbeariaPublica | null> {
  const normalizado = normalizarSlug(slug)
  if (!slugValido(normalizado)) return null

  try {
    const barbearia = await resolverBarbeariaAtiva(normalizado)
    if (barbearia) return paraBarbeariaPublica(barbearia)
    return null
  } catch {
    if (normalizado === BARBEARIA_PADRAO_ID) {
      return paraBarbeariaPublica(BARBEARIA_PADRAO)
    }
    return null
  }
}
