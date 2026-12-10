import type { AgendamentoDetalhado } from '@/models/tipos'
import { lerContasNegocio } from '@/utils/contas-negocio'
import { receitaProdutosNoPeriodo, vendasNoPeriodo } from '@/utils/estoque'
import { dataLocal, dataParaDate } from '@/utils/tempo'

export type MetricasPeriodo = {
  inicio: string
  fim: string
  receitaServicos: number
  receitaProdutos: number
  receitaTotal: number
  despesas: number
  resultado: number
  agendamentos: number
  atendimentos: number
  clientesUnicos: number
  vendasProdutosQtd: number
  vendasProdutosCount: number
  ticketMedio: number
}

export function faixaMesAtual(hoje = dataLocal()) {
  const data = dataParaDate(hoje)
  return {
    inicio: dataLocal(new Date(data.getFullYear(), data.getMonth(), 1)),
    fim: hoje,
  }
}

export function calcularMetricasPeriodo(params: {
  agenda: AgendamentoDetalhado[]
  barbeariaId: string
  inicio: string
  fim: string
}): MetricasPeriodo {
  const { agenda, barbeariaId, inicio, fim } = params
  const noPeriodo = agenda.filter((item) => item.data >= inicio && item.data <= fim)
  const concluidos = noPeriodo.filter((item) => item.status === 'Concluído')
  const agendamentos = noPeriodo.filter((item) => item.status !== 'Cancelado')
  const receitaServicos = concluidos.reduce((soma, item) => soma + Number(item.preco || 0), 0)
  const receitaProdutos = receitaProdutosNoPeriodo(barbeariaId, inicio, fim)
  const vendas = vendasNoPeriodo(barbeariaId, inicio, fim)
  const despesas = lerContasNegocio(barbeariaId)
    .filter(
      (conta) =>
        (conta.escopo ?? 'negocio') === 'negocio' &&
        conta.status === 'paga' &&
        conta.vencimento >= inicio &&
        conta.vencimento <= fim,
    )
    .reduce((soma, conta) => soma + Number(conta.valor || 0), 0)

  const clientesUnicos = new Set(concluidos.map((item) => item.telefone)).size
  const receitaTotal = receitaServicos + receitaProdutos
  const atendimentos = concluidos.length

  return {
    inicio,
    fim,
    receitaServicos,
    receitaProdutos,
    receitaTotal,
    despesas,
    resultado: receitaTotal - despesas,
    agendamentos: agendamentos.length,
    atendimentos,
    clientesUnicos,
    vendasProdutosQtd: vendas.reduce((soma, item) => soma + item.quantidade, 0),
    vendasProdutosCount: vendas.length,
    ticketMedio: atendimentos > 0 ? receitaServicos / atendimentos : 0,
  }
}
