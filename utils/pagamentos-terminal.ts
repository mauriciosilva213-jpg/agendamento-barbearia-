import { chaveStorageDaBarbearia } from '@/lib/tenant'

export type FormaPagamentoTerminal = 'dinheiro' | 'pix' | 'debito' | 'credito' | 'vale'

export type PagamentoTerminal = {
  id: string
  data: string
  clienteNome: string
  agendamentoIds: string[]
  formaPagamento: FormaPagamentoTerminal
  valorServicos: number
  valorProdutos: number
  descontoVoucher: number
  valorCobrado: number
  voucherCodigo?: string
  itensResumo: string
  criadoEm: string
}

const CHAVE = 'barbergold-pagamentos-terminal'

function lerJson<T>(chave: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

export function lerPagamentosTerminal(barbeariaId: string): PagamentoTerminal[] {
  const lista = lerJson<unknown[]>(chaveStorageDaBarbearia(CHAVE, barbeariaId), [])
  if (!Array.isArray(lista)) return []
  return lista.filter((item): item is PagamentoTerminal => {
    if (!item || typeof item !== 'object') return false
    const p = item as Partial<PagamentoTerminal>
    return typeof p.id === 'string' && typeof p.data === 'string'
  })
}

export function gravarPagamentoTerminal(
  barbeariaId: string,
  pagamento: Omit<PagamentoTerminal, 'id' | 'criadoEm'> & { id?: string },
): PagamentoTerminal {
  const registro: PagamentoTerminal = {
    ...pagamento,
    id: pagamento.id ?? `pag-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    criadoEm: new Date().toISOString(),
  }
  const proximos = [registro, ...lerPagamentosTerminal(barbeariaId)].slice(0, 400)
  try {
    window.localStorage.setItem(
      chaveStorageDaBarbearia(CHAVE, barbeariaId),
      JSON.stringify(proximos),
    )
  } catch {
    // ignora
  }
  return registro
}

export function pagamentosNoDia(barbeariaId: string, dataIso: string): PagamentoTerminal[] {
  return lerPagamentosTerminal(barbeariaId).filter((item) => item.data === dataIso)
}

export function rotuloFormaPagamentoTerminal(forma: FormaPagamentoTerminal): string {
  if (forma === 'dinheiro') return 'Dinheiro'
  if (forma === 'pix') return 'Pix'
  if (forma === 'debito') return 'Débito'
  if (forma === 'credito') return 'Crédito'
  return 'Vale-presente'
}
