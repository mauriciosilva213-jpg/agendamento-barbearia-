'use client'

import { Info } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'

import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { receitaProdutosNoPeriodo, vendasNoPeriodo } from '@/utils/estoque'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

type ContaLocal = {
  valor: number
  vencimento: string
  status: string
  escopo?: string
  categoria?: string
}

type FaixaDashboard = 'ultimos-6-meses' | 'este-ano' | 'este-mes'

type PontoMes = {
  chave: string
  rotulo: string
  receita: number
  receitaServicos: number
  receitaProdutos: number
  despesa: number
  resultado: number
  agendamentos: number
  agendamentosOnline: number
  atendimentos: number
  vendasProdutos: number
}

const FAIXAS: { id: FaixaDashboard; rotulo: string }[] = [
  { id: 'ultimos-6-meses', rotulo: 'Últimos 6 meses' },
  { id: 'este-ano', rotulo: 'Este ano' },
  { id: 'este-mes', rotulo: 'Este mês' },
]

function mesesDaFaixa(faixa: FaixaDashboard, hoje = dataLocal()): { inicio: string; fim: string; meses: { ano: number; mes: number }[] } {
  const data = dataParaDate(hoje)
  const fim = hoje
  if (faixa === 'este-mes') {
    const ano = data.getFullYear()
    const mes = data.getMonth()
    return {
      inicio: dataLocal(new Date(ano, mes, 1)),
      fim,
      meses: [{ ano, mes }],
    }
  }
  if (faixa === 'este-ano') {
    const ano = data.getFullYear()
    const meses = Array.from({ length: data.getMonth() + 1 }, (_, i) => ({ ano, mes: i }))
    return { inicio: `${ano}-01-01`, fim, meses }
  }
  const meses: { ano: number; mes: number }[] = []
  for (let i = 5; i >= 0; i -= 1) {
    const ref = new Date(data.getFullYear(), data.getMonth() - i, 1)
    meses.push({ ano: ref.getFullYear(), mes: ref.getMonth() })
  }
  const primeiro = meses[0]
  return {
    inicio: dataLocal(new Date(primeiro.ano, primeiro.mes, 1)),
    fim,
    meses,
  }
}

function rotuloMesCurto(ano: number, mes: number) {
  const texto = new Date(ano, mes, 1).toLocaleDateString('pt-BR', {
    month: 'short',
    year: '2-digit',
  })
  return texto.replace('.', '').replace(' de ', '/')
}

function formatarEixoMoeda(valor: number) {
  if (Math.abs(valor) >= 1000) {
    return `R$ ${(valor / 1000).toFixed(valor % 1000 === 0 ? 0 : 1).replace('.', ',')} mil`
  }
  return formatarPreco(valor)
}

function CartaoKpi({
  rotulo,
  valor,
  ajuda,
}: {
  rotulo: string
  valor: string
  ajuda: string
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {rotulo}
        </p>
        <span
          className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground"
          title={ajuda}
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">{ajuda}</span>
        </span>
      </div>
      <p className="mt-2 font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl">
        {valor}
      </p>
    </div>
  )
}

function GraficoLinhas({
  titulo,
  labels,
  series,
  formatoY = formatarEixoMoeda,
}: {
  titulo: string
  labels: string[]
  series: { id: string; rotulo: string; cor: string; valores: number[] }[]
  formatoY?: (valor: number) => string
}) {
  const gradienteId = useId().replace(/:/g, '')
  const largura = 640
  const altura = 240
  const margem = { top: 16, right: 16, bottom: 36, left: 64 }
  const plotW = largura - margem.left - margem.right
  const plotH = altura - margem.top - margem.bottom
  const todos = series.flatMap((s) => s.valores)
  const maxAbs = Math.max(1, ...todos.map((v) => Math.abs(v)))
  const maxY = maxAbs
  const minY = Math.min(0, ...todos)
  const amplitude = Math.max(maxY - minY, 1)
  const ticks = 5

  function xDe(i: number) {
    if (labels.length <= 1) return margem.left + plotW / 2
    return margem.left + (i / (labels.length - 1)) * plotW
  }

  function yDe(valor: number) {
    return margem.top + ((maxY - valor) / amplitude) * plotH
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold text-foreground">{titulo}</h3>
        {series.length > 1 ? (
          <ul className="flex flex-wrap items-center gap-3 text-[12px] text-muted-foreground">
            {series.map((s) => (
              <li key={s.id} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: s.cor }}
                />
                {s.rotulo}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="mt-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${largura} ${altura}`}
          role="img"
          aria-label={`Gráfico ${titulo}`}
          className="h-auto w-full min-w-[320px]"
        >
          {Array.from({ length: ticks + 1 }).map((_, i) => {
            const valor = maxY - (amplitude * i) / ticks
            const y = yDe(valor)
            return (
              <g key={`tick-${i}`}>
                <line
                  x1={margem.left}
                  x2={largura - margem.right}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-border"
                  strokeWidth={1}
                />
                <text
                  x={margem.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-muted-foreground"
                  fontSize={10}
                >
                  {formatoY(valor)}
                </text>
              </g>
            )
          })}

          {labels.map((label, i) => (
            <text
              key={`label-${label}-${i}`}
              x={xDe(i)}
              y={altura - 10}
              textAnchor="middle"
              className="fill-muted-foreground"
              fontSize={10}
            >
              {label}
            </text>
          ))}

          {series.map((s) => {
            const pontos = s.valores.map((valor, i) => `${xDe(i)},${yDe(valor)}`).join(' ')
            const area =
              s.valores.length > 0
                ? `${xDe(0)},${yDe(0)} ${pontos} ${xDe(s.valores.length - 1)},${yDe(0)}`
                : ''
            return (
              <g key={s.id}>
                {s.id === 'resultado' && area ? (
                  <>
                    <defs>
                      <linearGradient id={`${gradienteId}-${s.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={s.cor} stopOpacity={0.28} />
                        <stop offset="100%" stopColor={s.cor} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <polygon points={area} fill={`url(#${gradienteId}-${s.id})`} />
                  </>
                ) : null}
                <polyline
                  fill="none"
                  stroke={s.cor}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={pontos}
                />
                {s.valores.map((valor, i) => (
                  <circle
                    key={`${s.id}-${i}`}
                    cx={xDe(i)}
                    cy={yDe(valor)}
                    r={3.5}
                    fill={s.cor}
                    stroke="var(--card)"
                    strokeWidth={1.5}
                  >
                    <title>
                      {labels[i]} · {s.rotulo}: {formatoY(valor)}
                    </title>
                  </circle>
                ))}
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}

export function DashboardFinanceiro({
  agenda,
  contas,
  barbeariaId = '',
  nomeNegocio,
}: {
  agenda: AgendamentoDetalhado[]
  contas: ContaLocal[]
  barbeariaId?: string
  nomeNegocio?: string
}) {
  const [faixa, setFaixa] = useState<FaixaDashboard>('ultimos-6-meses')
  const [estoquePronto, setEstoquePronto] = useState(false)
  const janela = useMemo(() => mesesDaFaixa(faixa), [faixa])

  useEffect(() => {
    setEstoquePronto(true)
  }, [])

  const serieMensal = useMemo(() => {
    return janela.meses.map(({ ano, mes }) => {
      const inicio = dataLocal(new Date(ano, mes, 1))
      const fimMes = dataLocal(new Date(ano, mes + 1, 0))
      const fim = fimMes > janela.fim ? janela.fim : fimMes
      const noMes = agenda.filter((item) => item.data >= inicio && item.data <= fim)
      const concluidos = noMes.filter((item) => item.status === 'Concluído')
      const agendamentos = noMes.filter((item) => item.status !== 'Cancelado')
      const receitaServicos = concluidos.reduce(
        (soma, item) => soma + Number(item.preco || 0),
        0,
      )
      const receitaProdutos =
        estoquePronto && barbeariaId
          ? receitaProdutosNoPeriodo(barbeariaId, inicio, fim)
          : 0
      const vendasProdutos =
        estoquePronto && barbeariaId
          ? vendasNoPeriodo(barbeariaId, inicio, fim).length
          : 0
      const receita = receitaServicos + receitaProdutos
      const despesa = contas
        .filter(
          (conta) =>
            (conta.escopo ?? 'negocio') === 'negocio' &&
            conta.status === 'paga' &&
            conta.vencimento >= inicio &&
            conta.vencimento <= fim,
        )
        .reduce((soma, conta) => soma + Number(conta.valor || 0), 0)
      return {
        chave: `${ano}-${String(mes + 1).padStart(2, '0')}`,
        rotulo: rotuloMesCurto(ano, mes),
        receita,
        receitaServicos,
        receitaProdutos,
        despesa,
        resultado: receita - despesa,
        agendamentos: agendamentos.length,
        // Na V1, reservas da plataforma entram como online (sem canal presencial separado).
        agendamentosOnline: agendamentos.length,
        atendimentos: concluidos.length,
        vendasProdutos,
      } satisfies PontoMes
    })
  }, [agenda, contas, janela, barbeariaId, estoquePronto])

  const totais = useMemo(() => {
    return serieMensal.reduce(
      (acc, ponto) => ({
        resultado: acc.resultado + ponto.resultado,
        receita: acc.receita + ponto.receita,
        receitaServicos: acc.receitaServicos + ponto.receitaServicos,
        receitaProdutos: acc.receitaProdutos + ponto.receitaProdutos,
        despesa: acc.despesa + ponto.despesa,
        agendamentos: acc.agendamentos + ponto.agendamentos,
        agendamentosOnline: acc.agendamentosOnline + ponto.agendamentosOnline,
        atendimentos: acc.atendimentos + ponto.atendimentos,
        vendasProdutos: acc.vendasProdutos + ponto.vendasProdutos,
      }),
      {
        resultado: 0,
        receita: 0,
        receitaServicos: 0,
        receitaProdutos: 0,
        despesa: 0,
        agendamentos: 0,
        agendamentosOnline: 0,
        atendimentos: 0,
        vendasProdutos: 0,
      },
    )
  }, [serieMensal])

  const labels = serieMensal.map((p) => p.rotulo)
  const periodoTexto = `${dataParaDate(janela.inicio).toLocaleDateString('pt-BR')} - ${dataParaDate(janela.fim).toLocaleDateString('pt-BR')}`

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-heading inline-flex items-center rounded-full border border-brand-gold/35 bg-brand-gold/10 px-3 py-1.5 text-[12px] font-semibold text-brand-gold">
          {periodoTexto}
        </span>
        {nomeNegocio ? (
          <span className="font-heading inline-flex items-center rounded-full border border-border bg-surface-subtle px-3 py-1.5 text-[12px] font-semibold text-foreground">
            {nomeNegocio}
          </span>
        ) : null}
      </div>

      <div
        role="tablist"
        aria-label="Período do dashboard"
        className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-surface-subtle p-1"
      >
        {FAIXAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={faixa === item.id}
            onClick={() => setFaixa(item.id)}
            className={cn(
              'shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              faixa === item.id
                ? 'bg-card text-brand-gold shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      <section
        aria-label="Indicadores do período"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4"
      >
        <CartaoKpi
          rotulo="Resultado"
          valor={formatarPreco(totais.resultado)}
          ajuda="Receita de serviços + produtos menos despesas pagas no período"
        />
        <CartaoKpi
          rotulo="Receita total"
          valor={formatarPreco(totais.receita)}
          ajuda={`Serviços ${formatarPreco(totais.receitaServicos)} + produtos ${formatarPreco(totais.receitaProdutos)}`}
        />
        <CartaoKpi
          rotulo="Produtos"
          valor={formatarPreco(totais.receitaProdutos)}
          ajuda={`${totais.vendasProdutos} venda(s) de inventário no período`}
        />
        <CartaoKpi
          rotulo="Despesa"
          valor={formatarPreco(totais.despesa)}
          ajuda="Contas do negócio marcadas como pagas no período"
        />
        <CartaoKpi
          rotulo="Agendamentos"
          valor={String(totais.agendamentos)}
          ajuda="Reservas não canceladas no período"
        />
        <CartaoKpi
          rotulo="Agendamentos online"
          valor={String(totais.agendamentosOnline)}
          ajuda="Reservas registradas na plataforma BarberGold"
        />
        <CartaoKpi
          rotulo="Atendimentos"
          valor={String(totais.atendimentos)}
          ajuda="Agendamentos concluídos no período"
        />
        <CartaoKpi
          rotulo="Ticket médio"
          valor={formatarPreco(
            totais.atendimentos > 0 ? totais.receitaServicos / totais.atendimentos : 0,
          )}
          ajuda="Receita de serviços dividida pelos atendimentos concluídos"
        />
      </section>

      <GraficoLinhas
        titulo="Resultado"
        labels={labels}
        series={[
          {
            id: 'resultado',
            rotulo: 'Resultado',
            cor: 'var(--brand-gold-premium, #EBA33C)',
            valores: serieMensal.map((p) => p.resultado),
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <GraficoLinhas
          titulo="Receita e Despesa"
          labels={labels}
          series={[
            {
              id: 'receita',
              rotulo: 'Receita',
              cor: '#34d399',
              valores: serieMensal.map((p) => p.receita),
            },
            {
              id: 'despesa',
              rotulo: 'Despesa',
              cor: '#f472b6',
              valores: serieMensal.map((p) => p.despesa),
            },
          ]}
        />
        <GraficoLinhas
          titulo="Quantidade de Atendimentos"
          labels={labels}
          series={[
            {
              id: 'atendimentos',
              rotulo: 'Atendimentos',
              cor: 'var(--brand-gold-premium, #EBA33C)',
              valores: serieMensal.map((p) => p.atendimentos),
            },
          ]}
          formatoY={(valor) =>
            Number.isInteger(valor) ? String(valor) : valor.toFixed(1).replace('.', ',')
          }
        />
      </div>
    </div>
  )
}
