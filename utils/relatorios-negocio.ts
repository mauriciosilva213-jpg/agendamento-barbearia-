import type { AgendamentoDetalhado, Profissional, Servico } from '@/models/tipos'
import { receitaProdutosNoPeriodo, vendasNoPeriodo } from '@/utils/estoque'
import { pagamentosNoDia, lerPagamentosTerminal } from '@/utils/pagamentos-terminal'
import { dataLocal, dataParaDate, formatarDataCurta } from '@/utils/tempo'

export type PeriodoRelatorio = 'hoje' | 'semana' | 'mes' | 'ano'

export function limitesRelatorio(
  periodo: PeriodoRelatorio,
  agora = new Date(),
): { inicio: string; fim: string; rotulo: string } {
  const fim = dataLocal(agora)
  if (periodo === 'hoje') {
    return { inicio: fim, fim, rotulo: 'Hoje' }
  }
  if (periodo === 'semana') {
    const dia = agora.getDay()
    const ateSegunda = dia === 0 ? 6 : dia - 1
    const inicio = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - ateSegunda)
    return { inicio: dataLocal(inicio), fim, rotulo: 'Esta semana' }
  }
  if (periodo === 'ano') {
    return { inicio: `${agora.getFullYear()}-01-01`, fim, rotulo: `Ano ${agora.getFullYear()}` }
  }
  const inicio = new Date(agora.getFullYear(), agora.getMonth(), 1)
  return {
    inicio: dataLocal(inicio),
    fim,
    rotulo: inicio.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
  }
}

function escaparCsv(valor: string): string {
  if (/[;"\n\r]/.test(valor)) return `"${valor.replace(/"/g, '""')}"`
  return valor
}

function numeroBr(valor: number): string {
  return valor.toFixed(2).replace('.', ',')
}

export type RelatorioOperacao = {
  atendimentos: number
  agendamentos: number
  cancelados: number
  clientesUnicos: number
  ticketMedio: number
  receitaServicos: number
  receitaProdutos: number
  receitaTotal: number
  porProfissional: {
    id: string
    nome: string
    atendimentos: number
    receita: number
  }[]
  porServico: {
    id: string
    nome: string
    quantidade: number
    receita: number
  }[]
}

export function montarRelatorioOperacao(params: {
  agenda: AgendamentoDetalhado[]
  profissionais: Profissional[]
  servicos: Servico[]
  barbeariaId: string
  inicio: string
  fim: string
}): RelatorioOperacao {
  const { agenda, profissionais, servicos, barbeariaId, inicio, fim } = params
  const noPeriodo = agenda.filter((item) => item.data >= inicio && item.data <= fim)
  const concluidos = noPeriodo.filter((item) => item.status === 'Concluído')
  const agendamentos = noPeriodo.filter((item) => item.status !== 'Cancelado')
  const cancelados = noPeriodo.filter((item) => item.status === 'Cancelado')
  const receitaServicos = concluidos.reduce((soma, item) => soma + Number(item.preco || 0), 0)
  const receitaProdutos = receitaProdutosNoPeriodo(barbeariaId, inicio, fim)

  const mapaPro = new Map<string, { id: string; nome: string; atendimentos: number; receita: number }>()
  for (const pro of profissionais) {
    mapaPro.set(pro.id, { id: pro.id, nome: pro.nome, atendimentos: 0, receita: 0 })
  }
  for (const item of concluidos) {
    const atual =
      mapaPro.get(item.profissionalId) ??
      ({
        id: item.profissionalId,
        nome: item.profissionalNome || 'Profissional',
        atendimentos: 0,
        receita: 0,
      } as const)
    const next = {
      id: atual.id,
      nome: atual.nome,
      atendimentos: atual.atendimentos + 1,
      receita: atual.receita + Number(item.preco || 0),
    }
    mapaPro.set(item.profissionalId, next)
  }

  const mapaServico = new Map<string, { id: string; nome: string; quantidade: number; receita: number }>()
  for (const servico of servicos) {
    mapaServico.set(servico.id, {
      id: servico.id,
      nome: servico.nome,
      quantidade: 0,
      receita: 0,
    })
  }
  for (const item of concluidos) {
    const atual =
      mapaServico.get(item.servicoId) ??
      ({
        id: item.servicoId,
        nome: item.servicoNome || 'Serviço',
        quantidade: 0,
        receita: 0,
      } as const)
    mapaServico.set(item.servicoId, {
      id: atual.id,
      nome: atual.nome,
      quantidade: atual.quantidade + 1,
      receita: atual.receita + Number(item.preco || 0),
    })
  }

  return {
    atendimentos: concluidos.length,
    agendamentos: agendamentos.length,
    cancelados: cancelados.length,
    clientesUnicos: new Set(concluidos.map((item) => item.telefone)).size,
    ticketMedio: concluidos.length > 0 ? receitaServicos / concluidos.length : 0,
    receitaServicos,
    receitaProdutos,
    receitaTotal: receitaServicos + receitaProdutos,
    porProfissional: Array.from(mapaPro.values())
      .filter((item) => item.atendimentos > 0)
      .sort((a, b) => b.receita - a.receita),
    porServico: Array.from(mapaServico.values())
      .filter((item) => item.quantidade > 0)
      .sort((a, b) => b.quantidade - a.quantidade),
  }
}

export function csvOperacao(
  relatorio: RelatorioOperacao,
  inicio: string,
  fim: string,
): string {
  const linhas = [
    ['Relatório operacional', `${formatarDataCurta(inicio)} a ${formatarDataCurta(fim)}`],
    [],
    ['Indicador', 'Valor'],
    ['Atendimentos', String(relatorio.atendimentos)],
    ['Agendamentos', String(relatorio.agendamentos)],
    ['Cancelados', String(relatorio.cancelados)],
    ['Clientes únicos', String(relatorio.clientesUnicos)],
    ['Receita serviços (R$)', numeroBr(relatorio.receitaServicos)],
    ['Receita produtos (R$)', numeroBr(relatorio.receitaProdutos)],
    ['Receita total (R$)', numeroBr(relatorio.receitaTotal)],
    ['Ticket médio (R$)', numeroBr(relatorio.ticketMedio)],
    [],
    ['Profissional', 'Atendimentos', 'Receita (R$)'],
    ...relatorio.porProfissional.map((item) => [
      item.nome,
      String(item.atendimentos),
      numeroBr(item.receita),
    ]),
    [],
    ['Serviço', 'Quantidade', 'Receita (R$)'],
    ...relatorio.porServico.map((item) => [
      item.nome,
      String(item.quantidade),
      numeroBr(item.receita),
    ]),
  ]
  return `\uFEFF${linhas.map((cols) => cols.map(escaparCsv).join(';')).join('\r\n')}`
}

export function csvAtendimentos(
  agenda: AgendamentoDetalhado[],
  inicio: string,
  fim: string,
): string {
  const itens = agenda
    .filter(
      (item) =>
        item.data >= inicio &&
        item.data <= fim &&
        item.status === 'Concluído',
    )
    .sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario))

  const cabecalho = [
    'Data',
    'Horário',
    'Cliente',
    'Telefone',
    'Serviço',
    'Profissional',
    'Valor (R$)',
    'Status',
  ]
  const linhas = itens.map((item) =>
    [
      formatarDataCurta(item.data),
      item.horario,
      item.clienteNome,
      item.telefone,
      item.servicoNome,
      item.profissionalNome,
      numeroBr(Number(item.preco || 0)),
      item.status,
    ].map(escaparCsv),
  )
  return `\uFEFF${[cabecalho.map(escaparCsv).join(';'), ...linhas.map((l) => l.join(';'))].join('\r\n')}`
}

export function csvProdutos(barbeariaId: string, inicio: string, fim: string): string {
  const vendas = vendasNoPeriodo(barbeariaId, inicio, fim)
  const cabecalho = [
    'Data',
    'Produto',
    'Quantidade',
    'Unitário (R$)',
    'Total (R$)',
    'Profissional',
  ]
  const linhas = vendas.map((item) =>
    [
      formatarDataCurta(item.data),
      item.produtoNome,
      String(item.quantidade),
      numeroBr(item.valorUnitario),
      numeroBr(item.valorTotal),
      item.profissionalNome || 'Balcão',
    ].map(escaparCsv),
  )
  return `\uFEFF${[cabecalho.map(escaparCsv).join(';'), ...linhas.map((l) => l.join(';'))].join('\r\n')}`
}

export function resumoPagamentosPeriodo(
  barbeariaId: string,
  inicio: string,
  fim: string,
) {
  const lista = lerPagamentosTerminal(barbeariaId).filter(
    (item) => item.data >= inicio && item.data <= fim,
  )
  const porForma = new Map<string, number>()
  for (const item of lista) {
    porForma.set(
      item.formaPagamento,
      (porForma.get(item.formaPagamento) || 0) + Number(item.valorCobrado || 0),
    )
  }
  return {
    quantidade: lista.length,
    totalCobrado: lista.reduce((soma, item) => soma + Number(item.valorCobrado || 0), 0),
    totalDescontoVoucher: lista.reduce(
      (soma, item) => soma + Number(item.descontoVoucher || 0),
      0,
    ),
    porForma: Array.from(porForma.entries()).map(([forma, valor]) => ({ forma, valor })),
  }
}

export function baixarCsv(conteudo: string, nome: string) {
  const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function rotuloPeriodoCurto(inicio: string, fim: string) {
  if (inicio === fim) return formatarDataCurta(inicio)
  return `${formatarDataCurta(inicio)} – ${formatarDataCurta(fim)}`
}

export function diasEntre(inicio: string, fim: string): string[] {
  const lista: string[] = []
  const cursor = dataParaDate(inicio)
  const limite = dataParaDate(fim)
  while (cursor <= limite) {
    lista.push(dataLocal(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return lista
}

export function receitaDiariaCaixa(barbeariaId: string, dataIso: string) {
  return pagamentosNoDia(barbeariaId, dataIso)
}
