import { chaveStorageDaBarbearia } from '@/lib/tenant'
import type { AgendamentoDetalhado } from '@/models/tipos'
import {
  gravarContasNegocio,
  lerContasNegocio,
  type ContaNegocio,
  criarContaNegocio,
} from '@/utils/contas-negocio'
import { dataLocal } from '@/utils/tempo'

export type TipoMovimentoCaixa = 'suprimento' | 'sangria' | 'ajuste'

export type MovimentoCaixa = {
  id: string
  data: string
  tipo: TipoMovimentoCaixa
  valor: number
  descricao: string
  ficticio?: boolean
  criadoEm: string
}

export type RegrasComissaoCaixa = {
  padrao: number | null
  porServico: Record<string, number | null>
  porProfissional: Record<string, number | null>
}

export const CHAVE_MOVIMENTOS_CAIXA = 'barbergold-caixa-movimentos'
export const CHAVE_REGRAS_COMISSAO = 'barbergold-regras-comissao'
export const CHAVE_COMISSAO_ACERTO = 'barbergold-comissao-percentual'
export const EVENTO_CAIXA_FLUXO = 'barbergold-caixa-fluxo'

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

function gravarJson(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // ignora
  }
}

function dispararFluxo(barbeariaId: string, dataIso?: string) {
  try {
    window.dispatchEvent(
      new CustomEvent(EVENTO_CAIXA_FLUXO, {
        detail: { barbeariaId, dataIso },
      }),
    )
  } catch {
    // ignora
  }
}

export function rotuloTipoMovimento(tipo: TipoMovimentoCaixa): string {
  if (tipo === 'suprimento') return 'Suprimento'
  if (tipo === 'sangria') return 'Sangria'
  return 'Ajuste'
}

export function lerMovimentosCaixa(barbeariaId: string): MovimentoCaixa[] {
  if (typeof window === 'undefined') return []
  const chave = chaveStorageDaBarbearia(CHAVE_MOVIMENTOS_CAIXA, barbeariaId)
  const lista = lerJson<MovimentoCaixa[]>(chave, [])
  return lista
    .filter((item) => item && typeof item.id === 'string' && Number(item.valor) > 0)
    .map((item) => ({
      ...item,
      valor: Math.abs(Number(item.valor) || 0),
      descricao: String(item.descricao || '').trim() || rotuloTipoMovimento(item.tipo),
    }))
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
}

export function gravarMovimentosCaixa(barbeariaId: string, movimentos: MovimentoCaixa[]) {
  const chave = chaveStorageDaBarbearia(CHAVE_MOVIMENTOS_CAIXA, barbeariaId)
  gravarJson(chave, movimentos)
  dispararFluxo(barbeariaId)
}

export function movimentosNoDia(
  barbeariaId: string,
  dataIso: string,
): MovimentoCaixa[] {
  return lerMovimentosCaixa(barbeariaId).filter((item) => item.data === dataIso)
}

export function movimentosNoPeriodo(
  barbeariaId: string,
  inicio: string,
  fim: string,
): MovimentoCaixa[] {
  return lerMovimentosCaixa(barbeariaId).filter(
    (item) => item.data >= inicio && item.data <= fim,
  )
}

export function criarMovimentoCaixa(
  barbeariaId: string,
  entrada: {
    data: string
    tipo: TipoMovimentoCaixa
    valor: number
    descricao?: string
    ficticio?: boolean
  },
): MovimentoCaixa {
  const movimento: MovimentoCaixa = {
    id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    data: entrada.data,
    tipo: entrada.tipo,
    valor: Math.abs(Number(entrada.valor) || 0),
    descricao:
      entrada.descricao?.trim() ||
      (entrada.ficticio
        ? `${rotuloTipoMovimento(entrada.tipo)} fictício`
        : rotuloTipoMovimento(entrada.tipo)),
    ficticio: Boolean(entrada.ficticio),
    criadoEm: new Date().toISOString(),
  }
  const atual = lerMovimentosCaixa(barbeariaId)
  gravarMovimentosCaixa(barbeariaId, [movimento, ...atual])
  dispararFluxo(barbeariaId, entrada.data)
  return movimento
}

export function removerMovimentoCaixa(barbeariaId: string, id: string) {
  const atual = lerMovimentosCaixa(barbeariaId).filter((item) => item.id !== id)
  gravarMovimentosCaixa(barbeariaId, atual)
}

/** Efeito líquido dos movimentos no caixa: suprimento +, sangria −, ajuste conforme sinal implícito positivo de entrada. */
export function efeitoLiquidoMovimentos(movimentos: MovimentoCaixa[]): number {
  return movimentos.reduce((soma, item) => {
    if (item.tipo === 'sangria') return soma - item.valor
    return soma + item.valor
  }, 0)
}

export function lerRegrasComissaoCaixa(barbeariaId: string): RegrasComissaoCaixa {
  if (typeof window === 'undefined') {
    return { padrao: null, porServico: {}, porProfissional: {} }
  }
  const chave = chaveStorageDaBarbearia(CHAVE_REGRAS_COMISSAO, barbeariaId)
  const salvas = lerJson<Partial<RegrasComissaoCaixa>>(chave, {})
  if (
    typeof salvas.padrao === 'number' ||
    Object.keys(salvas.porServico ?? {}).length > 0 ||
    Object.keys(salvas.porProfissional ?? {}).length > 0
  ) {
    return {
      padrao: typeof salvas.padrao === 'number' ? salvas.padrao : null,
      porServico: salvas.porServico ?? {},
      porProfissional: salvas.porProfissional ?? {},
    }
  }

  const acerto = Number(
    window.localStorage.getItem(chaveStorageDaBarbearia(CHAVE_COMISSAO_ACERTO, barbeariaId)),
  )
  return {
    padrao: Number.isFinite(acerto) && acerto > 0 ? acerto : 50,
    porServico: {},
    porProfissional: {},
  }
}

/**
 * Única fonte para acerto, caixa e semana.
 * Prioridade: profissional → serviço → padrão.
 */
export function percentualComissaoAtendimento(
  regras: RegrasComissaoCaixa,
  servicoId: string,
  profissionalId: string,
): number {
  const porPro = regras.porProfissional[profissionalId]
  if (typeof porPro === 'number') return Math.max(0, Math.min(100, porPro))
  if (Object.prototype.hasOwnProperty.call(regras.porServico, servicoId)) {
    const porServico = regras.porServico[servicoId]
    if (porServico === null) return 0
    if (typeof porServico === 'number') return Math.max(0, Math.min(100, porServico))
  }
  if (regras.padrao === null) return 0
  return Math.max(0, Math.min(100, regras.padrao))
}

export function calcularComissaoEquipe(
  agenda: AgendamentoDetalhado[],
  barbeariaId: string,
  inicio: string,
  fim: string,
): number {
  const regras = lerRegrasComissaoCaixa(barbeariaId)
  return agenda
    .filter(
      (item) =>
        item.status === 'Concluído' && item.data >= inicio && item.data <= fim,
    )
    .reduce((soma, item) => {
      const pct = percentualComissaoAtendimento(regras, item.servicoId, item.profissionalId)
      return soma + Number(item.preco || 0) * (pct / 100)
    }, 0)
}

export function despesasPagasNoPeriodo(
  barbeariaId: string,
  inicio: string,
  fim: string,
): number {
  return lerContasNegocio(barbeariaId)
    .filter(
      (conta) =>
        conta.tipo === 'pagar' &&
        conta.status === 'paga' &&
        conta.vencimento >= inicio &&
        conta.vencimento <= fim,
    )
    .reduce((soma, conta) => soma + Number(conta.valor || 0), 0)
}

export function resumoFluxoCaixa(entrada: {
  barbeariaId: string
  agenda: AgendamentoDetalhado[]
  inicio: string
  fim: string
  receitaProdutos?: number
}): {
  totalServicos: number
  totalProdutos: number
  suprimentos: number
  sangrias: number
  entrouNoCaixa: number
  aPagarEquipe: number
  despesas: number
  sobrou: number
  movimentos: MovimentoCaixa[]
} {
  const totalServicos = entrada.agenda
    .filter(
      (item) =>
        item.status === 'Concluído' &&
        item.data >= entrada.inicio &&
        item.data <= entrada.fim,
    )
    .reduce((soma, item) => soma + Number(item.preco || 0), 0)
  const totalProdutos = Number(entrada.receitaProdutos || 0)
  const movimentos = movimentosNoPeriodo(entrada.barbeariaId, entrada.inicio, entrada.fim)
  const suprimentos = movimentos
    .filter((item) => item.tipo === 'suprimento' || item.tipo === 'ajuste')
    .reduce((soma, item) => soma + item.valor, 0)
  const sangrias = movimentos
    .filter((item) => item.tipo === 'sangria')
    .reduce((soma, item) => soma + item.valor, 0)
  const aPagarEquipe = calcularComissaoEquipe(
    entrada.agenda,
    entrada.barbeariaId,
    entrada.inicio,
    entrada.fim,
  )
  const despesasContas = despesasPagasNoPeriodo(
    entrada.barbeariaId,
    entrada.inicio,
    entrada.fim,
  )
  const despesas = despesasContas + sangrias
  const entrouNoCaixa = totalServicos + totalProdutos + suprimentos
  const sobrou = entrouNoCaixa - aPagarEquipe - despesas

  return {
    totalServicos,
    totalProdutos,
    suprimentos,
    sangrias,
    entrouNoCaixa,
    aPagarEquipe,
    despesas,
    sobrou,
    movimentos,
  }
}

/**
 * Gera um pacote fictício do dia para simular o fluxo automatizado:
 * suprimento, sangria, despesa paga e (se preciso) regra de comissão padrão.
 */
export function simularValoresFicticiosCaixa(
  barbeariaId: string,
  dataIso = dataLocal(),
): {
  movimentos: MovimentoCaixa[]
  despesa: ContaNegocio
  comissaoPadrao: number
} {
  const movimentos = [
    criarMovimentoCaixa(barbeariaId, {
      data: dataIso,
      tipo: 'suprimento',
      valor: 150,
      descricao: 'Troco inicial (simulação)',
      ficticio: true,
    }),
    criarMovimentoCaixa(barbeariaId, {
      data: dataIso,
      tipo: 'sangria',
      valor: 80,
      descricao: 'Retirada para cofre (simulação)',
      ficticio: true,
    }),
  ]

  const despesa = criarContaNegocio({
    titulo: 'Material de limpeza (simulação)',
    valor: 45.9,
    vencimento: dataIso,
    tipo: 'pagar',
    categoria: 'Utilidades',
    escopo: 'negocio',
    fixa: false,
    parcelamento: false,
    status: 'paga',
  })
  const contas = lerContasNegocio(barbeariaId)
  gravarContasNegocio(barbeariaId, [despesa, ...contas])

  const chaveRegras = chaveStorageDaBarbearia(CHAVE_REGRAS_COMISSAO, barbeariaId)
  const regras = lerRegrasComissaoCaixa(barbeariaId)
  const comissaoPadrao = typeof regras.padrao === 'number' ? regras.padrao : 50
  gravarJson(chaveRegras, { ...regras, padrao: comissaoPadrao })
  gravarJson(
    chaveStorageDaBarbearia(CHAVE_COMISSAO_ACERTO, barbeariaId),
    String(comissaoPadrao),
  )

  dispararFluxo(barbeariaId, dataIso)
  return { movimentos, despesa, comissaoPadrao }
}
