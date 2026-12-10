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
  tipo: TipoModeloVoucher
  servicoIds: string[]
  compradorNome: string
  deCartao: string
  paraCartao: string
  mensagem: string
  valorPagoCentavos: number
  formaPagamento: FormaPagamentoVoucher
  vendedorId: string
  vendedorNome: string
  valorCentavos: number
  saldoCentavos: number
  precoCentavos: number
  vendidoEm: string
  validoAte: string
  status: 'ativo' | 'usado' | 'expirado'
  usadoEm?: string
  agendamentoIds?: string[]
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

function normalizarVendido(bruto: Partial<VoucherVendido>): VoucherVendido | null {
  if (!bruto.id || !bruto.codigo) return null
  const valorCentavos = Number(bruto.valorCentavos) || 0
  const saldoInformado = Number(bruto.saldoCentavos)
  const status =
    bruto.status === 'usado' || bruto.status === 'expirado' ? bruto.status : 'ativo'
  return {
    id: bruto.id,
    modeloId: bruto.modeloId || '',
    modeloNome: bruto.modeloNome || 'Vale-presente',
    codigo: String(bruto.codigo).toUpperCase(),
    tipo: bruto.tipo === 'servicos' ? 'servicos' : 'valor',
    servicoIds: Array.isArray(bruto.servicoIds) ? bruto.servicoIds : [],
    compradorNome: bruto.compradorNome || '',
    deCartao: bruto.deCartao || '',
    paraCartao: bruto.paraCartao || '',
    mensagem: bruto.mensagem || '',
    valorPagoCentavos: Number(bruto.valorPagoCentavos) || 0,
    formaPagamento: bruto.formaPagamento || 'credito',
    vendedorId: bruto.vendedorId || 'voce',
    vendedorNome: bruto.vendedorNome || 'Você',
    valorCentavos,
    saldoCentavos: Number.isFinite(saldoInformado)
      ? Math.max(0, saldoInformado)
      : status === 'usado'
        ? 0
        : valorCentavos,
    precoCentavos: Number(bruto.precoCentavos) || 0,
    vendidoEm: bruto.vendidoEm || new Date().toISOString(),
    validoAte: bruto.validoAte || '',
    status,
    usadoEm: bruto.usadoEm,
    agendamentoIds: Array.isArray(bruto.agendamentoIds) ? bruto.agendamentoIds : undefined,
  }
}

function sincronizarStatusVoucher(item: VoucherVendido, hoje = new Date().toISOString().slice(0, 10)): VoucherVendido {
  if (item.status === 'usado') return item
  if (item.validoAte && item.validoAte < hoje) {
    return { ...item, status: 'expirado', saldoCentavos: 0 }
  }
  return item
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
      vendidos: Array.isArray(parsed.vendidos)
        ? parsed.vendidos
            .map(normalizarVendido)
            .filter((item): item is VoucherVendido => Boolean(item))
            .map((item) => sincronizarStatusVoucher(item))
        : [],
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

export function normalizarCodigoVoucher(codigo: string): string {
  return codigo.trim().toUpperCase().replace(/\s+/g, '')
}

export function buscarVoucherPorCodigo(
  barbeariaId: string,
  codigo: string,
): VoucherVendido | null {
  const alvo = normalizarCodigoVoucher(codigo)
  if (!alvo) return null
  return (
    lerConfigVouchers(barbeariaId).vendidos.find(
      (item) => normalizarCodigoVoucher(item.codigo) === alvo,
    ) ?? null
  )
}

export type ResultadoValidacaoVoucher =
  | {
      ok: true
      voucher: VoucherVendido
      descontoCentavos: number
      mensagem: string
    }
  | { ok: false; mensagem: string }

export function validarVoucherParaUso(
  barbeariaId: string,
  codigo: string,
  entrada: {
    totalCentavos: number
    servicoIds?: string[]
  },
): ResultadoValidacaoVoucher {
  const voucher = buscarVoucherPorCodigo(barbeariaId, codigo)
  if (!voucher) return { ok: false, mensagem: 'Código de vale-presente não encontrado.' }

  const hoje = new Date().toISOString().slice(0, 10)
  const atual = sincronizarStatusVoucher(voucher, hoje)
  if (atual.status === 'usado') {
    return { ok: false, mensagem: 'Este vale-presente já foi utilizado.' }
  }
  if (atual.status === 'expirado' || (atual.validoAte && atual.validoAte < hoje)) {
    return { ok: false, mensagem: 'Este vale-presente está vencido.' }
  }
  if (atual.saldoCentavos <= 0 && atual.tipo === 'valor') {
    return { ok: false, mensagem: 'Saldo do vale-presente esgotado.' }
  }

  const total = Math.max(0, Math.round(entrada.totalCentavos))
  if (total <= 0) {
    return { ok: false, mensagem: 'Não há valor a abater neste atendimento.' }
  }

  if (atual.tipo === 'servicos') {
    const cobertos = (entrada.servicoIds ?? []).filter((id) => atual.servicoIds.includes(id))
    if (atual.servicoIds.length > 0 && cobertos.length === 0) {
      return {
        ok: false,
        mensagem: 'Este vale cobre serviços específicos que não estão neste atendimento.',
      }
    }
    const desconto = Math.min(total, atual.valorCentavos || total)
    return {
      ok: true,
      voucher: atual,
      descontoCentavos: desconto,
      mensagem: `Vale de serviços: abate ${desconto / 100} no total.`,
    }
  }

  const desconto = Math.min(total, atual.saldoCentavos)
  return {
    ok: true,
    voucher: atual,
    descontoCentavos: desconto,
    mensagem: `Saldo disponível: R$ ${(atual.saldoCentavos / 100).toFixed(2).replace('.', ',')}.`,
  }
}

export function resgatarVoucher(
  barbeariaId: string,
  codigo: string,
  entrada: {
    descontoCentavos: number
    agendamentoIds?: string[]
  },
): { ok: true; voucher: VoucherVendido } | { ok: false; mensagem: string } {
  const config = lerConfigVouchers(barbeariaId)
  const alvo = normalizarCodigoVoucher(codigo)
  const indice = config.vendidos.findIndex(
    (item) => normalizarCodigoVoucher(item.codigo) === alvo,
  )
  if (indice < 0) return { ok: false, mensagem: 'Código de vale-presente não encontrado.' }

  const atual = sincronizarStatusVoucher(config.vendidos[indice])
  if (atual.status !== 'ativo') {
    return { ok: false, mensagem: `Vale-presente indisponível (${atual.status}).` }
  }

  const desconto = Math.max(0, Math.round(entrada.descontoCentavos))
  if (desconto <= 0) return { ok: false, mensagem: 'Informe o valor a resgatar.' }

  let saldo = atual.saldoCentavos
  let status: VoucherVendido['status'] = atual.status
  let usadoEm = atual.usadoEm

  if (atual.tipo === 'servicos') {
    saldo = 0
    status = 'usado'
    usadoEm = new Date().toISOString()
  } else {
    saldo = Math.max(0, atual.saldoCentavos - desconto)
    if (saldo <= 0) {
      saldo = 0
      status = 'usado'
      usadoEm = new Date().toISOString()
    }
  }

  const atualizado: VoucherVendido = {
    ...atual,
    saldoCentavos: saldo,
    status,
    usadoEm,
    agendamentoIds: [
      ...(atual.agendamentoIds ?? []),
      ...(entrada.agendamentoIds ?? []),
    ],
  }
  const vendidos = [...config.vendidos]
  vendidos[indice] = atualizado
  salvarConfigVouchers({ ...config, vendidos }, barbeariaId)
  return { ok: true, voucher: atualizado }
}
