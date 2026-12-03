import { BARBEARIA_PADRAO, BARBEARIA_PADRAO_ID } from '@/constants/barbearia'
import type { Barbearia, BarbeariaPublica } from '@/models/tipos'

const REGEX_SLUG = /^[a-z0-9-]+$/

export function slugValido(slug: string): boolean {
  return REGEX_SLUG.test(slug)
}

export function normalizarSlug(slug?: string | null): string {
  const limpo = slug?.trim().toLowerCase() ?? ''
  return limpo || BARBEARIA_PADRAO_ID
}

export function paraBarbeariaPublica(barbearia: Barbearia): BarbeariaPublica {
  return {
    id: barbearia.id,
    slug: barbearia.slug,
    nome: barbearia.nome,
    subtitulo: barbearia.subtitulo,
    logoUrl: barbearia.logoUrl,
    ficticia: barbearia.ficticia,
  }
}

export const BARBEARIA_PADRAO_PUBLICA: BarbeariaPublica = paraBarbeariaPublica(BARBEARIA_PADRAO)

export interface RotasBarbearia {
  inicio: string
  agendar: string
  consultar: string
  admin: string
}

/**
 * Rota raiz (`/`) permanece dedicada à João Guilherme Barbearia.
 * Demais barbearias operam sob `/b/<slug>`.
 */
export function rotasDaBarbearia(slug?: string | null): RotasBarbearia {
  const normalizado = normalizarSlug(slug)
  if (normalizado === BARBEARIA_PADRAO_ID) {
    return {
      inicio: '/',
      agendar: '/agendar',
      consultar: '/consultar',
      admin: '/admin',
    }
  }
  const base = `/b/${normalizado}`
  return {
    inicio: base,
    agendar: `${base}/agendar`,
    consultar: `${base}/consultar`,
    admin: `${base}/admin`,
  }
}

/**
 * Isola chaves de localStorage por barbearia preservando as chaves legadas da João Guilherme.
 */
export function chaveStorageDaBarbearia(chaveBase: string, barbeariaId?: string | null): string {
  const id = normalizarSlug(barbeariaId)
  if (id === BARBEARIA_PADRAO_ID) return chaveBase
  return `${chaveBase}:${id}`
}
