import { chaveStorageDaBarbearia } from '@/lib/tenant'

export type AbaVouchers = 'vouchers' | 'modelos'
export type TipoModeloVoucher = 'valor' | 'servicos'
export type ComissaoVendaVoucher = 'sem' | 'percentual'
export type TemaCartaoVoucher = 'marfim' | 'noir'

export interface ModeloVoucher {
  id: string
  nome: string
  tipo: TipoModeloVoucher
  tituloCartao: string
  linhaCartao: string
  temaCartao: TemaCartaoVoucher
  disponivelVenda: boolean
  servicoIds: string[]
  valorCentavos: number
  precoCentavos: number
  validadeDias: number
  comissaoTipo: ComissaoVendaVoucher
  comissaoPercentual: number
  origemSugestao?: string
  criadoEm: string
}

export type FormaPagamentoVoucher = 'dinheiro' | 'pix' | 'debito' | 'credito'

export interface VoucherVendido {
  id: string
  modeloId: string
  modeloNome: string
  codigo: string
  compradorNome: string
  deCartao: string
  paraCartao: string
  mensagem: string
  valorPagoCentavos: number
  formaPagamento: FormaPagamentoVoucher
  vendedorId: string
  vendedorNome: string
  valorCentavos: number
  precoCentavos: number
  vendidoEm: string
  validoAte: string
  status: 'ativo' | 'usado' | 'expirado'
}

export interface ConfigVouchers {
  modelos: ModeloVoucher[]
  vendidos: VoucherVendido[]
}

export interface PrefillModeloVoucher {
  nome?: string
  tituloCartao?: string
  linhaCartao?: string
  valor?: number
  preco?: number
  validadeDias?: number
  servicoIds?: string[]
  tipo?: TipoModeloVoucher
  origemSugestao?: string
  poucoHistorico?: boolean
}

const CHAVE_VOUCHERS = 'barbergold-vouchers'

export function configVouchersPadrao(): ConfigVouchers {
  return { modelos: [], vendidos: [] }
}

function normalizarModelo(bruto: Partial<ModeloVoucher>): ModeloVoucher | null {
  if (!bruto.id || !bruto.nome) return null
  return {
    id: bruto.id,
    nome: bruto.nome,
    tipo: bruto.tipo === 'servicos' ? 'servicos' : 'valor',
    tituloCartao: bruto.tituloCartao?.trim() || 'Vale-presente',
    linhaCartao: bruto.linhaCartao?.trim() || '',
    temaCartao: bruto.temaCartao === 'marfim' ? 'marfim' : 'noir',
    disponivelVenda: bruto.disponivelVenda !== false,
    servicoIds: Array.isArray(bruto.servicoIds) ? bruto.servicoIds : [],
    valorCentavos: Number(bruto.valorCentavos) || 0,
    precoCentavos: Number(bruto.precoCentavos) || 0,
    validadeDias: Math.max(1, Number(bruto.validadeDias) || 60),
    comissaoTipo: bruto.comissaoTipo === 'percentual' ? 'percentual' : 'sem',
    comissaoPercentual: Math.max(0, Number(bruto.comissaoPercentual) || 0),
    origemSugestao: bruto.origemSugestao,
    criadoEm: bruto.criadoEm || new Date().toISOString(),
  }
}

export function lerConfigVouchers(barbeariaId?: string | null): ConfigVouchers {
  const padrao = configVouchersPadrao()
  if (typeof window === 'undefined') return padrao
  try {
    const bruto = window.localStorage.getItem(chaveStorageDaBarbearia(CHAVE_VOUCHERS, barbeariaId))
    if (!bruto) return padrao
    const parsed = JSON.parse(bruto) as Partial<ConfigVouchers>
    return {
      modelos: Array.isArray(parsed.modelos)
        ? parsed.modelos.map(normalizarModelo).filter((item): item is ModeloVoucher => Boolean(item))
        : [],
      vendidos: Array.isArray(parsed.vendidos) ? parsed.vendidos : [],
    }
  } catch {
    return padrao
  }
}

export function salvarConfigVouchers(
  config: ConfigVouchers,
  barbeariaId?: string | null,
): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_VOUCHERS, barbeariaId),
    JSON.stringify(config),
  )
}

export function criarIdVoucher(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function gerarCodigoVoucher(): string {
  const bloco = () => Math.random().toString(36).slice(2, 6).toUpperCase()
  return `${bloco()}-${bloco()}`
}

export function somarDiasIso(dias: number, base = new Date()): string {
  const data = new Date(base)
  data.setDate(data.getDate() + Math.max(1, Math.round(dias)))
  return data.toISOString().slice(0, 10)
}

export function linhaCartaoPadrao(nome: string): string {
  const limpo = nome.trim()
  if (!limpo) return 'Um presente com estilo.'
  if (/barba/i.test(limpo) && /corte/i.test(limpo)) return 'O corte e a barba, sem pressa.'
  if (/barba/i.test(limpo)) return 'Barba bem feita, no seu tempo.'
  if (/corte/i.test(limpo)) return 'Corte no ponto, do seu jeito.'
  return `${limpo}, do seu jeito.`
}

export function iniciaisNegocio(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return 'BG'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
}
