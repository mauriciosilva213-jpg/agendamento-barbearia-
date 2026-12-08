import { chaveStorageDaBarbearia } from '@/lib/tenant'

export type RedeSocialTipo = 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'whatsapp' | 'site'

export type RedeSocialNegocio = {
  id: string
  tipo: RedeSocialTipo
  valor: string
  rotulo: string
}

export type PerfilPublicoNegocio = {
  nome: string
  emailPublico: string
  publicoAlvo: string
  descricao: string
  logoDataUrl: string | null
  corPrincipal: string
  redes: RedeSocialNegocio[]
  fotos: string[]
  comodidades: string[]
}

export const CHAVE_MEU_NEGOCIO = 'barbergold-meu-negocio'

/** Paleta alinhada ao designer BarberGold (`app/globals.css`). */
export const CORES_MARCA = [
  '#EBA33C', // brand-gold-premium
  '#C58A2B', // brand-gold-metallic
  '#A8792A', // ouro profundo
  '#C8C1B7', // taupe / muted
  '#3A3634', // brand-charcoal
  '#302D2B', // brand-dark-graphite
] as const

export const REDES_SOCIAIS: { id: RedeSocialTipo; rotulo: string }[] = [
  { id: 'instagram', rotulo: 'Instagram' },
  { id: 'facebook', rotulo: 'Facebook' },
  { id: 'tiktok', rotulo: 'TikTok' },
  { id: 'youtube', rotulo: 'YouTube' },
  { id: 'whatsapp', rotulo: 'WhatsApp' },
  { id: 'site', rotulo: 'Site' },
]

export const COMODIDADES_SUGERIDAS = [
  'Wi-Fi',
  'Estacionamento',
  'Acessível',
  'Ar-condicionado',
  'Cartão',
  'Pix',
  'TV',
  'Café',
] as const

function perfilVazio(nome = ''): PerfilPublicoNegocio {
  return {
    nome,
    emailPublico: '',
    publicoAlvo: '',
    descricao: '',
    logoDataUrl: null,
    corPrincipal: CORES_MARCA[0],
    redes: [],
    fotos: [],
    comodidades: [],
  }
}

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

export function lerPerfilMeuNegocio(barbeariaId: string, nomePadrao = ''): PerfilPublicoNegocio {
  const chave = chaveStorageDaBarbearia(CHAVE_MEU_NEGOCIO, barbeariaId)
  const salvo = lerJson<Partial<PerfilPublicoNegocio> | null>(chave, null)
  const base = perfilVazio(nomePadrao)
  if (!salvo) return base
  return {
    ...base,
    ...salvo,
    nome: (salvo.nome ?? nomePadrao).trim() || nomePadrao,
    redes: Array.isArray(salvo.redes) ? salvo.redes : [],
    fotos: Array.isArray(salvo.fotos) ? salvo.fotos : [],
    comodidades: Array.isArray(salvo.comodidades) ? salvo.comodidades : [],
    corPrincipal: salvo.corPrincipal?.trim() || CORES_MARCA[0],
  }
}

export function gravarPerfilMeuNegocio(barbeariaId: string, perfil: PerfilPublicoNegocio) {
  const chave = chaveStorageDaBarbearia(CHAVE_MEU_NEGOCIO, barbeariaId)
  try {
    window.localStorage.setItem(chave, JSON.stringify(perfil))
  } catch {
    // ignora
  }
}
