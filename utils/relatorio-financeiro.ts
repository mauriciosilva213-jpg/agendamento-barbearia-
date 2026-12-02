import type { AgendamentoDetalhado } from '@/models/tipos'
import { formatarTelefone } from '@/utils/telefone'
import { formatarDataCurta } from '@/utils/tempo'

export interface ResumoFinanceiro {
  quantidadeConcluidos: number
  totalBruto: number
  aliquotaImposto: number
  valorImposto: number
  totalLiquido: number
  itens: AgendamentoDetalhado[]
}

export function calcularResumoConcluidos(
  agenda: AgendamentoDetalhado[],
  aliquotaImposto: number,
): ResumoFinanceiro {
  const taxa = Number.isFinite(aliquotaImposto) ? Math.max(0, Math.min(100, aliquotaImposto)) : 0
  const itens = agenda.filter((item) => item.status === 'Concluído')
  const totalBruto = itens.reduce((soma, item) => soma + Number(item.preco || 0), 0)
  const valorImposto = totalBruto * (taxa / 100)
  const totalLiquido = totalBruto - valorImposto

  return {
    quantidadeConcluidos: itens.length,
    totalBruto,
    aliquotaImposto: taxa,
    valorImposto,
    totalLiquido,
    itens,
  }
}

function escaparCsv(valor: string): string {
  if (/[;"\n\r]/.test(valor)) {
    return `"${valor.replace(/"/g, '""')}"`
  }
  return valor
}

function numeroBr(valor: number): string {
  return valor.toFixed(2).replace('.', ',')
}

/**
 * Gera conteúdo CSV compatível com Excel em português (UTF-8 com BOM e separador ';')
 * contendo os serviços concluídos, o imposto calculado por item e o resumo total.
 */
export function gerarPlanilhaCsv(
  agenda: AgendamentoDetalhado[],
  aliquotaImposto: number,
): string {
  const resumo = calcularResumoConcluidos(agenda, aliquotaImposto)
  const taxaTexto = numeroBr(resumo.aliquotaImposto)

  const cabecalho = [
    'Data',
    'Horário',
    'Cliente',
    'Telefone',
    'Serviço',
    'Profissional',
    'Valor Bruto (R$)',
    'Alíquota Imposto (%)',
    'Imposto (R$)',
    'Valor Líquido (R$)',
  ]

  const linhas = resumo.itens.map((item) => {
    const bruto = Number(item.preco || 0)
    const imposto = bruto * (resumo.aliquotaImposto / 100)
    const liquido = bruto - imposto
    return [
      formatarDataCurta(item.data),
      item.horario,
      item.clienteNome,
      formatarTelefone(item.telefone),
      item.servicoNome,
      item.profissionalNome,
      numeroBr(bruto),
      taxaTexto,
      numeroBr(imposto),
      numeroBr(liquido),
    ].map(escaparCsv)
  })

  const rodape = [
    [],
    ['RESUMO DOS SERVIÇOS CONCLUÍDOS'],
    ['Total de serviços concluídos', String(resumo.quantidadeConcluidos)],
    ['Valor total bruto (R$)', numeroBr(resumo.totalBruto)],
    ['Alíquota de imposto (%)', taxaTexto],
    ['Imposto total sobre rendimentos (R$)', numeroBr(resumo.valorImposto)],
    ['Rendimento líquido (R$)', numeroBr(resumo.totalLiquido)],
  ]

  const conteudo = [
    cabecalho.map(escaparCsv).join(';'),
    ...linhas.map((colunas) => colunas.join(';')),
    ...rodape.map((colunas) => colunas.map(escaparCsv).join(';')),
  ].join('\r\n')

  return `\uFEFF${conteudo}`
}
