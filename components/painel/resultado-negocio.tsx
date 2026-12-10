'use client'

import { Download, FileSpreadsheet, FileText, Info, Mail, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { DashboardFinanceiro } from '@/components/painel/dashboard-financeiro'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { receitaProdutosNoPeriodo } from '@/utils/estoque'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

type AbaResultado = 'visao-geral' | 'dre' | 'retiradas' | 'imposto-renda'
type PeriodoFiltro = 'este-mes' | 'mes-passado' | 'este-ano'

type ContaLocal = {
  valor: number
  vencimento: string
  status: string
  escopo?: string
  tipo?: string
  categoria?: string
}

type RetiradaSocio = {
  id: string
  data: string
  valor: number
  descricao: string
  socio: string
}

const CHAVE_CONTAS = 'barbergold-contas-negocio'
const CHAVE_COMISSAO = 'barbergold-comissao-percentual'
const CHAVE_ALIQUOTA = 'barbershop_aliquota_imposto'
const CHAVE_RETIRADAS = 'barbergold-retiradas-socio'
const CHAVE_EMAIL_CONTADOR = 'barbergold-email-contador'

function baixarArquivo(conteudo: BlobPart, nome: string, tipo: string) {
  const blob = new Blob([conteudo], { type: tipo })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const ABAS: { id: AbaResultado; rotulo: string }[] = [
  { id: 'visao-geral', rotulo: 'Visão Geral' },
  { id: 'dre', rotulo: 'DRE Simplificada' },
  { id: 'retiradas', rotulo: 'Retiradas do Sócio' },
  { id: 'imposto-renda', rotulo: 'Imposto de Renda' },
]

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

function faixaPeriodo(periodo: PeriodoFiltro, hoje = dataLocal()) {
  const data = dataParaDate(hoje)
  if (periodo === 'este-ano') {
    return {
      inicio: `${data.getFullYear()}-01-01`,
      fim: hoje,
      rotulo: `ano ${data.getFullYear()}`,
      fimLabel: `31/12/${data.getFullYear()}`,
      ano: data.getFullYear(),
    }
  }
  if (periodo === 'mes-passado') {
    const ref = new Date(data.getFullYear(), data.getMonth() - 1, 1)
    const fim = dataLocal(new Date(ref.getFullYear(), ref.getMonth() + 1, 0))
    return {
      inicio: dataLocal(ref),
      fim,
      rotulo: ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
      fimLabel: dataParaDate(fim).toLocaleDateString('pt-BR'),
      ano: ref.getFullYear(),
    }
  }
  const inicio = dataLocal(new Date(data.getFullYear(), data.getMonth(), 1))
  const fimMes = dataLocal(new Date(data.getFullYear(), data.getMonth() + 1, 0))
  return {
    inicio,
    fim: hoje,
    rotulo: data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
    fimLabel: dataParaDate(fimMes).toLocaleDateString('pt-BR'),
    ano: data.getFullYear(),
  }
}

function Linha({
  rotulo,
  valor,
  receita,
  destaque = false,
  ajuda,
  negativo = false,
}: {
  rotulo: string
  valor: number
  receita: number
  destaque?: boolean
  ajuda?: string
  negativo?: boolean
}) {
  const pct = receita > 0 ? (valor / receita) * 100 : 0
  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.7fr)] items-center gap-2 border-b border-border/60 px-3 py-2.5 text-sm last:border-b-0',
        destaque && 'bg-surface-subtle font-semibold',
      )}
    >
      <p className="inline-flex items-center gap-1.5 text-foreground">
        {rotulo}
        {ajuda ? <Info className="h-3.5 w-3.5 text-muted-foreground" aria-label={ajuda} /> : null}
      </p>
      <p className={cn('text-right', negativo ? 'text-red-400' : 'text-foreground')}>
        {formatarPreco(valor)}
      </p>
      <p className="text-right text-muted-foreground">
        {receita > 0 ? `${pct.toFixed(1).replace('.', ',')}%` : '—'}
      </p>
    </div>
  )
}

function CartaoResumo({
  rotulo,
  valor,
  apoio,
}: {
  rotulo: string
  valor: string
  apoio?: string
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{rotulo}</p>
      <p className="mt-2 font-heading text-xl font-bold tracking-tight text-foreground">{valor}</p>
      {apoio ? <p className="mt-1 text-sm text-muted-foreground">{apoio}</p> : null}
    </div>
  )
}

export function ResultadoNegocio({
  agenda,
  barbeariaId,
  nomeNegocio,
}: {
  agenda: AgendamentoDetalhado[]
  barbeariaId: string
  nomeNegocio?: string
}) {
  const [aba, setAba] = useState<AbaResultado>('visao-geral')
  const [periodo, setPeriodo] = useState<PeriodoFiltro>('este-mes')
  const [contas, setContas] = useState<ContaLocal[]>([])
  const [retiradas, setRetiradas] = useState<RetiradaSocio[]>([])
  const [comissao, setComissao] = useState(50)
  const [aliquota, setAliquota] = useState(6)
  const [aviso, setAviso] = useState('')
  const [novaRetirada, setNovaRetirada] = useState({
    data: dataLocal(),
    valor: '',
    descricao: '',
    socio: '',
  })
  const [anoIr, setAnoIr] = useState(() => new Date().getFullYear())
  const [emailContador, setEmailContador] = useState('')
  const [estoquePronto, setEstoquePronto] = useState(false)

  const chaveContas = chaveStorageDaBarbearia(CHAVE_CONTAS, barbeariaId)
  const chaveComissao = chaveStorageDaBarbearia(CHAVE_COMISSAO, barbeariaId)
  const chaveAliquota = chaveStorageDaBarbearia(CHAVE_ALIQUOTA, barbeariaId)
  const chaveRetiradas = chaveStorageDaBarbearia(CHAVE_RETIRADAS, barbeariaId)
  const chaveEmailContador = chaveStorageDaBarbearia(CHAVE_EMAIL_CONTADOR, barbeariaId)

  useEffect(() => {
    setEstoquePronto(true)
    setContas(lerJson<ContaLocal[]>(chaveContas, []))
    setRetiradas(lerJson<RetiradaSocio[]>(chaveRetiradas, []))
    try {
      const c = window.localStorage.getItem(chaveComissao)
      const a = window.localStorage.getItem(chaveAliquota)
      const email = window.localStorage.getItem(chaveEmailContador)
      if (c !== null && Number.isFinite(Number(c))) setComissao(Number(c))
      if (a !== null && Number.isFinite(Number(a.replace(',', '.')))) {
        setAliquota(Number(a.replace(',', '.')))
      }
      if (email) setEmailContador(email)
    } catch {
      // ignora
    }
  }, [chaveContas, chaveComissao, chaveAliquota, chaveRetiradas, chaveEmailContador])

  useEffect(() => {
    if (aba === 'imposto-renda') setPeriodo('este-ano')
  }, [aba])

  const faixa = useMemo(() => {
    if (aba === 'imposto-renda') {
      const hoje = dataLocal()
      const anoAtual = dataParaDate(hoje).getFullYear()
      const fim = anoIr === anoAtual ? hoje : `${anoIr}-12-31`
      return {
        inicio: `${anoIr}-01-01`,
        fim,
        rotulo: `ano ${anoIr}`,
        fimLabel: `31/12/${anoIr}`,
        ano: anoIr,
      }
    }
    return faixaPeriodo(periodo)
  }, [aba, periodo, anoIr])

  const numeros = useMemo(() => {
    const concluidos = agenda.filter(
      (item) =>
        item.status === 'Concluído' && item.data >= faixa.inicio && item.data <= faixa.fim,
    )
    const receitaServicos = concluidos.reduce(
      (soma, item) => soma + Number(item.preco || 0),
      0,
    )
    const receitaProdutos = estoquePronto
      ? receitaProdutosNoPeriodo(barbeariaId, faixa.inicio, faixa.fim)
      : 0
    const receitaBruta = receitaServicos + receitaProdutos
    const impostos = receitaBruta * (aliquota / 100)
    const receitaLiquida = receitaBruta - impostos
    const contasPagas = contas.filter(
      (conta) =>
        (conta.escopo ?? 'negocio') === 'negocio' &&
        conta.status === 'paga' &&
        conta.vencimento >= faixa.inicio &&
        conta.vencimento <= faixa.fim,
    )
    const custoOperacao = contasPagas
      .filter((c) => !/salár|pessoal|folha|retirada/i.test(c.categoria ?? ''))
      .reduce((soma, c) => soma + Number(c.valor || 0), 0)
    const pessoalContas = contasPagas
      .filter((c) => /salár|pessoal|folha/i.test(c.categoria ?? ''))
      .reduce((soma, c) => soma + Number(c.valor || 0), 0)
    const pessoal = pessoalContas + receitaBruta * (comissao / 100)
    const retiradasPeriodo = retiradas.filter(
      (item) => item.data >= faixa.inicio && item.data <= faixa.fim,
    )
    const totalRetiradas = retiradasPeriodo.reduce((soma, item) => soma + Number(item.valor || 0), 0)
    const despesasDedutiveis = contasPagas
      .filter((c) => !/retirada|pró-labore|pro-labore|prolabore/i.test(c.categoria ?? ''))
      .reduce((soma, c) => soma + Number(c.valor || 0), 0)
    const lucroBruto = receitaLiquida - custoOperacao
    const comercial = contasPagas
      .filter((c) => /marketing|publicidade|anúncio|anuncio|comercial/i.test(c.categoria ?? ''))
      .reduce((soma, c) => soma + Number(c.valor || 0), 0)
    const administrativo = contasPagas
      .filter((c) => /utilidad|aluguel|administrativ|escritório|escritorio/i.test(c.categoria ?? ''))
      .reduce((soma, c) => soma + Number(c.valor || 0), 0)
    const resultadoOperacional = lucroBruto - pessoal - comercial - administrativo
    const juros = 0
    const resultado = resultadoOperacional - juros - totalRetiradas
    const lucroEstimado = receitaBruta - despesasDedutiveis
    const baseEstimadaIr = Math.max(0, lucroEstimado - impostos)
    return {
      receitaBruta,
      impostos,
      receitaLiquida,
      custoOperacao,
      lucroBruto,
      pessoal,
      comercial,
      administrativo,
      resultadoOperacional,
      juros,
      totalRetiradas,
      resultado,
      despesasDedutiveis,
      lucroEstimado,
      baseEstimadaIr,
      retiradasPeriodo,
      clientes: new Set(concluidos.map((c) => c.telefone)).size,
      atendimentos: concluidos.length,
    }
  }, [agenda, contas, faixa, aliquota, comissao, retiradas, barbeariaId, estoquePronto])

  function textoResumoIr() {
    return [
      `Relatório Imposto de Renda — BarberGold`,
      `Ano-calendário: ${faixa.ano}`,
      ``,
      `Cards principais`,
      `Faturamento no ano: ${formatarPreco(numeros.receitaBruta)}`,
      `Despesas no ano: ${formatarPreco(numeros.despesasDedutiveis)}`,
      `Lucro acumulado: ${formatarPreco(numeros.lucroEstimado)}`,
      `Retiradas do sócio: ${formatarPreco(numeros.totalRetiradas)}`,
      ``,
      `Resumo para declaração`,
      `Receita bruta anual: ${formatarPreco(numeros.receitaBruta)}`,
      `Despesas dedutíveis registradas: ${formatarPreco(numeros.despesasDedutiveis)}`,
      `Lucro estimado: ${formatarPreco(numeros.lucroEstimado)}`,
      `Valores retirados pelo proprietário: ${formatarPreco(numeros.totalRetiradas)}`,
      ``,
      `Estimativa operacional — não substitui declaração oficial nem orientação contábil.`,
    ].join('\n')
  }

  function adicionarRetirada() {
    const valor = Number(novaRetirada.valor.replace(',', '.'))
    if (!novaRetirada.data || !Number.isFinite(valor) || valor <= 0) {
      setAviso('Informe data e um valor válido para a retirada.')
      return
    }
    const item: RetiradaSocio = {
      id: `ret-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      data: novaRetirada.data,
      valor,
      descricao: novaRetirada.descricao.trim() || 'Retirada do sócio',
      socio: novaRetirada.socio.trim() || 'Sócio',
    }
    const proxima = [item, ...retiradas]
    setRetiradas(proxima)
    gravarJson(chaveRetiradas, proxima)
    setNovaRetirada({ data: dataLocal(), valor: '', descricao: '', socio: novaRetirada.socio })
    setAviso('Retirada registrada.')
  }

  function removerRetirada(id: string) {
    const proxima = retiradas.filter((item) => item.id !== id)
    setRetiradas(proxima)
    gravarJson(chaveRetiradas, proxima)
    setAviso('Retirada removida.')
  }

  function exportarCsv() {
    const linhas = [
      ['Linha', 'Valor', '% receita'].join(';'),
      ['Receita bruta', numeros.receitaBruta.toFixed(2).replace('.', ','), '100'].join(';'),
      [
        'Impostos e deduções',
        numeros.impostos.toFixed(2).replace('.', ','),
        numeros.receitaBruta ? ((numeros.impostos / numeros.receitaBruta) * 100).toFixed(1) : '0',
      ].join(';'),
      [
        'Retiradas do sócio',
        numeros.totalRetiradas.toFixed(2).replace('.', ','),
        numeros.receitaBruta
          ? ((numeros.totalRetiradas / numeros.receitaBruta) * 100).toFixed(1)
          : '0',
      ].join(';'),
      [
        'Resultado do negócio',
        numeros.resultado.toFixed(2).replace('.', ','),
        numeros.receitaBruta ? ((numeros.resultado / numeros.receitaBruta) * 100).toFixed(1) : '0',
      ].join(';'),
    ]
    baixarArquivo(
      `\uFEFF${linhas.join('\r\n')}`,
      `resultado-negocio-${faixa.inicio}-${faixa.fim}.csv`,
      'text/csv;charset=utf-8;',
    )
    setAviso('Resultado exportado em CSV.')
  }

  function baixarPdfIr() {
    const linhas = [
      ['Faturamento no ano', formatarPreco(numeros.receitaBruta)],
      ['Despesas no ano', formatarPreco(numeros.despesasDedutiveis)],
      ['Lucro acumulado', formatarPreco(numeros.lucroEstimado)],
      ['Retiradas do sócio', formatarPreco(numeros.totalRetiradas)],
      ['Receita bruta anual', formatarPreco(numeros.receitaBruta)],
      ['Despesas dedutíveis registradas', formatarPreco(numeros.despesasDedutiveis)],
      ['Lucro estimado', formatarPreco(numeros.lucroEstimado)],
      ['Valores retirados pelo proprietário', formatarPreco(numeros.totalRetiradas)],
    ]
    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Imposto de Renda ${faixa.ano} — BarberGold</title>
  <style>
    body { font-family: Georgia, serif; color: #111; margin: 40px; }
    h1 { font-size: 22px; margin: 0 0 8px; }
    p { margin: 0 0 16px; color: #444; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border-bottom: 1px solid #ddd; padding: 10px 4px; text-align: left; font-size: 14px; }
    td:last-child, th:last-child { text-align: right; }
    h2 { font-size: 15px; margin: 28px 0 8px; }
    .aviso { margin-top: 28px; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <h1>Imposto de Renda — Resultado do Negócio</h1>
  <p>Ano-calendário ${faixa.ano} · BarberGold · gerado em ${new Date().toLocaleString('pt-BR')}</p>
  <h2>Cards principais</h2>
  <table>
    <thead><tr><th>Indicador</th><th>Valor</th></tr></thead>
    <tbody>
      ${linhas
        .slice(0, 4)
        .map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`)
        .join('')}
    </tbody>
  </table>
  <h2>Resumo para declaração</h2>
  <table>
    <thead><tr><th>Linha</th><th>Valor</th></tr></thead>
    <tbody>
      ${linhas
        .slice(4)
        .map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`)
        .join('')}
    </tbody>
  </table>
  <p class="aviso">Estimativa operacional — não substitui declaração oficial nem orientação contábil.</p>
  <script>window.onload = function () { window.print(); }</script>
</body>
</html>`
    const janela = window.open('', '_blank', 'noopener,noreferrer,width=900,height=1000')
    if (!janela) {
      setAviso('Permita pop-ups para baixar o PDF (Salvar como PDF na impressão).')
      return
    }
    janela.document.write(html)
    janela.document.close()
    setAviso('Abra o diálogo de impressão e escolha Salvar como PDF.')
  }

  function exportarExcelIr() {
    const linhas = [
      ['Seção', 'Linha', 'Valor'],
      ['Cards principais', 'Faturamento no ano', numeros.receitaBruta.toFixed(2).replace('.', ',')],
      ['Cards principais', 'Despesas no ano', numeros.despesasDedutiveis.toFixed(2).replace('.', ',')],
      ['Cards principais', 'Lucro acumulado', numeros.lucroEstimado.toFixed(2).replace('.', ',')],
      ['Cards principais', 'Retiradas do sócio', numeros.totalRetiradas.toFixed(2).replace('.', ',')],
      [
        'Resumo para declaração',
        'Receita bruta anual',
        numeros.receitaBruta.toFixed(2).replace('.', ','),
      ],
      [
        'Resumo para declaração',
        'Despesas dedutíveis registradas',
        numeros.despesasDedutiveis.toFixed(2).replace('.', ','),
      ],
      ['Resumo para declaração', 'Lucro estimado', numeros.lucroEstimado.toFixed(2).replace('.', ',')],
      [
        'Resumo para declaração',
        'Valores retirados pelo proprietário',
        numeros.totalRetiradas.toFixed(2).replace('.', ','),
      ],
    ]
    const tabela = `
      <table>
        <thead><tr><th>Seção</th><th>Linha</th><th>Valor</th></tr></thead>
        <tbody>
          ${linhas
            .slice(1)
            .map(
              ([secao, linha, valor]) =>
                `<tr><td>${secao}</td><td>${linha}</td><td>${valor}</td></tr>`,
            )
            .join('')}
        </tbody>
      </table>`
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8" /></head><body><h3>Imposto de Renda ${faixa.ano} — BarberGold</h3>${tabela}</body></html>`
    baixarArquivo(
      `\uFEFF${html}`,
      `imposto-renda-${faixa.ano}.xls`,
      'application/vnd.ms-excel;charset=utf-8;',
    )
    setAviso('Planilha Excel exportada.')
  }

  function enviarRelatorioContador() {
    const email = emailContador.trim()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAviso('Informe um e-mail válido do contador.')
      return
    }
    try {
      window.localStorage.setItem(chaveEmailContador, email)
    } catch {
      // ignora
    }
    const assunto = encodeURIComponent(`Relatório Imposto de Renda ${faixa.ano} — BarberGold`)
    const corpo = encodeURIComponent(
      `${textoResumoIr()}\n\n(Você pode anexar o PDF ou a planilha exportados no painel.)`,
    )
    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${assunto}&body=${corpo}`
    setAviso('Abrindo o e-mail para enviar o relatório ao contador.')
  }

  const anosIr = useMemo(() => {
    const atual = new Date().getFullYear()
    return [atual, atual - 1, atual - 2]
  }, [])

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Resultado do negócio
        </p>
        <h2 className="mt-3 font-heading text-lg font-bold tracking-tight text-foreground">
          Resultado do negócio
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Visão geral, DRE, retiradas do sócio e base para declaração de imposto de renda.
        </p>

        <div
          role="tablist"
          aria-label="Seções do resultado do negócio"
          className="mt-4 flex gap-1 overflow-x-auto border-b border-border"
        >
          {ABAS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aba === item.id}
              onClick={() => {
                setAviso('')
                setAba(item.id)
              }}
              className={cn(
                'shrink-0 border-b-2 px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                aba === item.id
                  ? 'border-brand-gold text-brand-gold'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        {aba !== 'visao-geral' ? (
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            {aba === 'imposto-renda' ? (
              <label className="flex flex-col gap-1 text-sm">
                Ano-calendário
                <select
                  value={anoIr}
                  onChange={(event) => setAnoIr(Number(event.target.value))}
                  className={classeCampo}
                >
                  {anosIr.map((ano) => (
                    <option key={ano} value={ano}>
                      {ano}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="flex flex-col gap-1 text-sm">
                Período
                <select
                  value={periodo}
                  onChange={(event) => setPeriodo(event.target.value as PeriodoFiltro)}
                  className={classeCampo}
                >
                  <option value="este-mes">Este mês</option>
                  <option value="mes-passado">Mês passado</option>
                  <option value="este-ano">Este ano</option>
                </select>
              </label>
            )}
            {aba !== 'imposto-renda' ? (
              <Button type="button" variant="outline" size="sm" onClick={exportarCsv}>
                <Download className="h-4 w-4" />
                Exportar CSV
              </Button>
            ) : null}
          </div>
        ) : null}

        {aba !== 'visao-geral' ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Contas pelo regime de competência. O período de {faixa.rotulo} ainda pode mudar até{' '}
            {faixa.fimLabel}.
          </p>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Dashboard do relatório financeiro com indicadores e evolução mensal do negócio.
          </p>
        )}

        {aviso ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm"
          >
            {aviso}
          </p>
        ) : null}
      </header>

      {aba === 'visao-geral' ? (
        <DashboardFinanceiro
          agenda={agenda}
          contas={contas}
          barbeariaId={barbeariaId}
          nomeNegocio={nomeNegocio}
        />
      ) : null}

      {aba === 'dre' ? (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.7fr)] gap-2 border-b border-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-muted-foreground">
            <span>Linha</span>
            <span className="text-right">Valor</span>
            <span className="text-right">% da receita</span>
          </div>
          <Linha
            rotulo="Receita bruta"
            valor={numeros.receitaBruta}
            receita={numeros.receitaBruta}
            ajuda="Serviços concluídos + vendas de produtos"
          />
          <Linha
            rotulo="Impostos e deduções"
            valor={numeros.impostos}
            receita={numeros.receitaBruta}
            negativo
          />
          <Linha
            rotulo="Receita líquida"
            valor={numeros.receitaLiquida}
            receita={numeros.receitaBruta}
            destaque
            ajuda="Após impostos"
          />
          <Linha
            rotulo="Custo da operação"
            valor={numeros.custoOperacao}
            receita={numeros.receitaBruta}
            negativo
          />
          <Linha
            rotulo="Lucro bruto"
            valor={numeros.lucroBruto}
            receita={numeros.receitaBruta}
            destaque
          />
          <Linha rotulo="Pessoal" valor={numeros.pessoal} receita={numeros.receitaBruta} negativo />
          <Linha
            rotulo="Comercial e marketing"
            valor={numeros.comercial}
            receita={numeros.receitaBruta}
            negativo
          />
          <Linha
            rotulo="Administrativo"
            valor={numeros.administrativo}
            receita={numeros.receitaBruta}
            negativo
          />
          <Linha
            rotulo="Resultado operacional"
            valor={numeros.resultadoOperacional}
            receita={numeros.receitaBruta}
            destaque
          />
          <Linha
            rotulo="Juros e tarifas"
            valor={numeros.juros}
            receita={numeros.receitaBruta}
            negativo
          />
          <Linha
            rotulo="Retiradas do sócio"
            valor={numeros.totalRetiradas}
            receita={numeros.receitaBruta}
            negativo
          />
          <Linha
            rotulo="Resultado do negócio"
            valor={numeros.resultado}
            receita={numeros.receitaBruta}
            destaque
            ajuda="Resultado final"
          />
        </section>
      ) : null}

      {aba === 'retiradas' ? (
        <>
          <section className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-heading text-sm font-semibold">Nova retirada</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Lance pró-labore ou distribuição de lucros fora da folha operacional.
                </p>
              </div>
              <p className="text-sm font-medium text-foreground">
                Total no período: {formatarPreco(numeros.totalRetiradas)}
              </p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex flex-col gap-1 text-sm">
                Data
                <input
                  type="date"
                  value={novaRetirada.data}
                  onChange={(event) =>
                    setNovaRetirada((atual) => ({ ...atual, data: event.target.value }))
                  }
                  className={classeCampo}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Valor
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={novaRetirada.valor}
                  onChange={(event) =>
                    setNovaRetirada((atual) => ({ ...atual, valor: event.target.value }))
                  }
                  className={classeCampo}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Sócio
                <input
                  type="text"
                  placeholder="Nome do sócio"
                  value={novaRetirada.socio}
                  onChange={(event) =>
                    setNovaRetirada((atual) => ({ ...atual, socio: event.target.value }))
                  }
                  className={classeCampo}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Descrição
                <input
                  type="text"
                  placeholder="Ex.: pró-labore mensal"
                  value={novaRetirada.descricao}
                  onChange={(event) =>
                    setNovaRetirada((atual) => ({ ...atual, descricao: event.target.value }))
                  }
                  className={classeCampo}
                />
              </label>
            </div>

            <div className="mt-4">
              <Button type="button" size="sm" onClick={adicionarRetirada}>
                <Plus className="h-4 w-4" />
                Registrar retirada
              </Button>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-border bg-card">
            {numeros.retiradasPeriodo.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                Nenhuma retirada lançada neste período.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {numeros.retiradasPeriodo.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">
                        {item.socio} · {formatarPreco(item.valor)}
                      </p>
                      <p className="text-muted-foreground">
                        {dataParaDate(item.data).toLocaleDateString('pt-BR')} — {item.descricao}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removerRetirada(item.id)}
                      aria-label={`Remover retirada de ${item.socio}`}
                    >
                      <Trash2 className="h-4 w-4" />
                      Remover
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}

      {aba === 'imposto-renda' ? (
        <>
          <section className="rounded-xl border border-brand-gold/25 bg-brand-gold/5 p-4 text-sm text-muted-foreground">
            Estimativa operacional para apoiar a conversa com o contador. Não substitui declaração
            oficial, cálculo do regime tributário nem orientação fiscal.
          </section>

          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <CartaoResumo
              rotulo="Faturamento no ano"
              valor={formatarPreco(numeros.receitaBruta)}
              apoio={`${numeros.atendimentos} atendimento(s) concluído(s)`}
            />
            <CartaoResumo
              rotulo="Despesas no ano"
              valor={formatarPreco(numeros.despesasDedutiveis)}
              apoio="Contas pagas do negócio"
            />
            <CartaoResumo
              rotulo="Lucro acumulado"
              valor={formatarPreco(numeros.lucroEstimado)}
              apoio="Faturamento − despesas"
            />
            <CartaoResumo
              rotulo="Retiradas do sócio"
              valor={formatarPreco(numeros.totalRetiradas)}
              apoio={`${numeros.retiradasPeriodo.length} lançamento(s)`}
            />
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold">Resumo para declaração</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Base anual para o contador no ano-calendário {faixa.ano}.
            </p>
            <div className="mt-4 overflow-hidden rounded-lg border border-border">
              <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)] gap-2 border-b border-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-muted-foreground">
                <span>Linha</span>
                <span className="text-right">Valor</span>
              </div>
              {[
                { rotulo: 'Receita bruta anual', valor: numeros.receitaBruta },
                { rotulo: 'Despesas dedutíveis registradas', valor: numeros.despesasDedutiveis },
                { rotulo: 'Lucro estimado', valor: numeros.lucroEstimado },
                {
                  rotulo: 'Valores retirados pelo proprietário',
                  valor: numeros.totalRetiradas,
                },
              ].map((item) => (
                <div
                  key={item.rotulo}
                  className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)] items-center gap-2 border-b border-border/60 px-3 py-2.5 text-sm last:border-b-0"
                >
                  <p className="text-foreground">{item.rotulo}</p>
                  <p className="text-right font-medium text-foreground">{formatarPreco(item.valor)}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold">Ações</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Baixe o relatório ou envie o resumo direto ao contador.
            </p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button type="button" variant="outline" size="sm" onClick={baixarPdfIr}>
                <FileText className="h-4 w-4" />
                Baixar PDF
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={exportarExcelIr}>
                <FileSpreadsheet className="h-4 w-4" />
                Exportar Excel
              </Button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <label className="flex flex-col gap-1 text-sm">
                E-mail do contador
                <input
                  type="email"
                  placeholder="contador@email.com"
                  value={emailContador}
                  onChange={(event) => setEmailContador(event.target.value)}
                  className={classeCampo}
                />
              </label>
              <Button type="button" size="sm" onClick={enviarRelatorioContador}>
                <Mail className="h-4 w-4" />
                Enviar relatório ao contador
              </Button>
            </div>
          </section>
        </>
      ) : null}
    </div>
  )
}
