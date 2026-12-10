import { chaveStorageDaBarbearia } from '@/lib/tenant'

export type RedeSocialTipo = 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'whatsapp' | 'site'

export type RedeSocialNegocio = {
  id: string
  tipo: RedeSocialTipo
  valor: string
  rotulo: string
}

export type EnderecoLocalNegocio = {
  cep: string
  rua: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  uf: string
  linkMaps: string
  linkGoogle: string
}

export type FilaWhatsappNegocio = {
  ativa: boolean
  remotosMaximos: number
  /** Dias com atendimento por ordem de chegada (libera o toggle da fila). */
  diasOrdemChegada: string[]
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
  local: EnderecoLocalNegocio
  filaWhatsapp: FilaWhatsappNegocio
}

export function filaWhatsappVazia(): FilaWhatsappNegocio {
  return {
    ativa: false,
    remotosMaximos: 2,
    diasOrdemChegada: [],
  }
}

export function enderecoLocalVazio(): EnderecoLocalNegocio {
  return {
    cep: '',
    rua: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    uf: '',
    linkMaps: '',
    linkGoogle: '',
  }
}

export function montarEnderecoCompleto(local: EnderecoLocalNegocio): string {
  const linha1 = [local.rua.trim(), local.numero.trim()].filter(Boolean).join(', ')
  const complemento = local.complemento.trim()
  const bairro = local.bairro.trim()
  const cidadeUf = [local.cidade.trim(), local.uf.trim().toUpperCase()].filter(Boolean).join(' - ')
  const cep = local.cep.trim()
  return [linha1, complemento, bairro, cidadeUf, cep ? `CEP ${cep}` : '']
    .filter(Boolean)
    .join(', ')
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
    local: enderecoLocalVazio(),
    filaWhatsapp: filaWhatsappVazia(),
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
  const localSalvo = (salvo as { local?: Partial<EnderecoLocalNegocio> }).local
  const filaSalva = (salvo as { filaWhatsapp?: Partial<FilaWhatsappNegocio> }).filaWhatsapp
  return {
    ...base,
    ...salvo,
    nome: (salvo.nome ?? nomePadrao).trim() || nomePadrao,
    redes: Array.isArray(salvo.redes) ? salvo.redes : [],
    fotos: Array.isArray(salvo.fotos) ? salvo.fotos : [],
    comodidades: Array.isArray(salvo.comodidades) ? salvo.comodidades : [],
    corPrincipal: salvo.corPrincipal?.trim() || CORES_MARCA[0],
    local: { ...enderecoLocalVazio(), ...(localSalvo ?? {}) },
    filaWhatsapp: {
      ...filaWhatsappVazia(),
      ...(filaSalva ?? {}),
      diasOrdemChegada: Array.isArray(filaSalva?.diasOrdemChegada)
        ? filaSalva.diasOrdemChegada
        : [],
      remotosMaximos: Math.min(
        20,
        Math.max(1, Number(filaSalva?.remotosMaximos) || 2),
      ),
    },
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
