import { chaveStorageDaBarbearia } from '@/lib/tenant'

export type TipoOfertaPacote = 'pacote' | 'combo'
export type FormaCobrancaPacote = 'online' | 'estabelecimento'
export type AbaPacotes = 'ofertas' | 'clientes' | 'receber'
export type FiltroOfertas = 'todos' | 'pacotes' | 'combos'
export type OrdenacaoOfertas = 'vendidos' | 'recentes' | 'nome'
export type VistaOfertas = 'grade' | 'lista'

export interface OfertaPacote {
  id: string
  tipo: TipoOfertaPacote
  nome: string
  descricao: string
  precoCentavos: number
  sessoes: number
  ativo: boolean
  criadoEm: string
  vendas: number
}

export interface ConfigPacotes {
  formaCobranca: FormaCobrancaPacote
  quemVendeuAtende: boolean
  ofertas: OfertaPacote[]
}

const CHAVE_PACOTES = 'barbergold-pacotes-ofertas'

export function configPacotesPadrao(): ConfigPacotes {
  return {
    formaCobranca: 'online',
    quemVendeuAtende: true,
    ofertas: [],
  }
}

export function lerConfigPacotes(barbeariaId?: string | null): ConfigPacotes {
  const padrao = configPacotesPadrao()
  if (typeof window === 'undefined') return padrao
  try {
    const bruto = window.localStorage.getItem(chaveStorageDaBarbearia(CHAVE_PACOTES, barbeariaId))
    if (!bruto) return padrao
    const parsed = JSON.parse(bruto) as Partial<ConfigPacotes>
    return {
      formaCobranca: parsed.formaCobranca === 'estabelecimento' ? 'estabelecimento' : 'online',
      quemVendeuAtende: parsed.quemVendeuAtende !== false,
      ofertas: Array.isArray(parsed.ofertas) ? parsed.ofertas : [],
    }
  } catch {
    return padrao
  }
}

export function salvarConfigPacotes(config: ConfigPacotes, barbeariaId?: string | null): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_PACOTES, barbeariaId),
    JSON.stringify(config),
  )
}

export function criarIdOferta(): string {
  return `oferta-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
