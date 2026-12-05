'use client'

import { Download, Info } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

type AbaResultado = 'periodo' | 'comparativo' | 'projecao' | 'plano'
type PeriodoFiltro = 'este-mes' | 'mes-passado' | 'este-ano'

type ContaLocal = {
  valor: number
  vencimento: string
  status: string
  escopo?: string
  tipo?: string
  categoria?: string
}

const CHAVE_CONTAS = 'barbergold-contas-negocio'
const CHAVE_COMISSAO = 'barbergold-comissao-percentual'
const CHAVE_ALIQUOTA = 'barbershop_aliquota_imposto'

const ABAS: { id: AbaResultado; rotulo: string }[] = [
  { id: 'periodo', rotulo: 'Período' },
  { id: 'comparativo', rotulo: 'Comparativo' },
  { id: 'projecao', rotulo: 'Projeção' },
  { id: 'plano', rotulo: 'Plano de contas' },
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

function faixaPeriodo(periodo: PeriodoFiltro, hoje = dataLocal()) {
  const data = dataParaDate(hoje)
  if (periodo === 'este-ano') {
    return {
      inicio: `${data.getFullYear()}-01-01`,
      fim: hoje,
      rotulo: `ano ${data.getFullYear()}`,
      fimLabel: `31/12/${data.getFullYear()}`,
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
    }
  }
  const inicio = dataLocal(new Date(data.getFullYear(), data.getMonth(), 1))
  const fimMes = dataLocal(new Date(data.getFullYear(), data.getMonth() + 1, 0))
  return {
    inicio,
    fim: hoje,
    rotulo: data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
    fimLabel: dataParaDate(fimMes).toLocaleDateString('pt-BR'),
  }
}

function Linha({
  rotulo,
  valor,
  receita,
  destaque = false,
  ajuda,
}: {
  rotulo: string
  valor: number
  receita: number
  destaque?: boolean
  ajuda?: string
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
      <p className="text-right text-foreground">{formatarPreco(valor)}</p>
      <p className="text-right text-muted-foreground">
        {receita > 0 ? `${pct.toFixed(1).replace('.', ',')}%` : '—'}
      </p>
    </div>
  )
}

export function ResultadoNegocio({
  agenda,
  barbeariaId,
}: {
  agenda: AgendamentoDetalhado[]
  barbeariaId: string
}) {
  const [aba, setAba] = useState<AbaResultado>('periodo')
  const [periodo, setPeriodo] = useState<PeriodoFiltro>('este-mes')
  const [contas, setContas] = useState<ContaLocal[]>([])
  const [comissao, setComissao] = useState(50)
  const [aliquota, setAliquota] = useState(6)
  const [aviso, setAviso] = useState('')

  const chaveContas = chaveStorageDaBarbearia(CHAVE_CONTAS, barbeariaId)
  const chaveComissao = chaveStorageDaBarbearia(CHAVE_COMISSAO, barbeariaId)
  const chaveAliquota = chaveStorageDaBarbearia(CHAVE_ALIQUOTA, barbeariaId)

  useEffect(() => {
    setContas(lerJson<ContaLocal[]>(chaveContas, []))
    try {
      const c = window.localStorage.getItem(chaveComissao)
      const a = window.localStorage.getItem(chaveAliquota)
      if (c !== null && Number.isFinite(Number(c))) setComissao(Number(c))
      if (a !== null && Number.isFinite(Number(a.replace(',', '.')))) {
        setAliquota(Number(a.replace(',', '.')))
      }
    } catch {
      // ignora
    }
  }, [chaveContas, chaveComissao, chaveAliquota])

  const faixa = useMemo(() => faixaPeriodo(periodo), [periodo])

  const numeros = useMemo(() => {
    const concluidos = agenda.filter(
      (item) =>
        item.status === 'Concluído' && item.data >= faixa.inicio && item.data <= faixa.fim,
    )
    const receitaBruta = concluidos.reduce((soma, item) => soma + Number(item.preco || 0), 0)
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
      .filter((c) => !/salár|pessoal|folha/i.test(c.categoria ?? ''))
      .reduce((soma, c) => soma + Number(c.valor || 0), 0)
    const pessoalContas = contasPagas
      .filter((c) => /salár|pessoal|folha/i.test(c.categoria ?? ''))
      .reduce((soma, c) => soma + Number(c.valor || 0), 0)
    const pessoal = pessoalContas + receitaBruta * (comissao / 100)
    const lucroBruto = receitaLiquida - custoOperacao
    const comercial = 0
    const administrativo = 0
    const resultadoOperacional = lucroBruto - pessoal - comercial - administrativo
    const juros = 0
    const investimentos = 0
    const resultado = resultadoOperacional - juros - investimentos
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
      investimentos,
      resultado,
      clientes: new Set(concluidos.map((c) => c.telefone)).size,
      atendimentos: concluidos.length,
    }
  }, [agenda, contas, faixa, aliquota, comissao])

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
        'Resultado do negócio',
        numeros.resultado.toFixed(2).replace('.', ','),
        numeros.receitaBruta ? ((numeros.resultado / numeros.receitaBruta) * 100).toFixed(1) : '0',
      ].join(';'),
    ]
    const blob = new Blob([`\uFEFF${linhas.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'resultado-negocio.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAviso('Resultado exportado em CSV.')
  }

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
          Receitas e despesas por competência, no plano de contas do salão.
        </p>

        <div role="tablist" className="mt-4 flex gap-1 overflow-x-auto border-b border-border">
          {ABAS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aba === item.id}
              onClick={() => setAba(item.id)}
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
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
          <Button type="button" variant="outline" size="sm" onClick={exportarCsv}>
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
        </div>

        <p className="mt-3 text-sm text-muted-foreground">
          Contas pelo regime de competência. O período de {faixa.rotulo} ainda está em aberto — os
          números podem mudar até {faixa.fimLabel}.
        </p>

        {aviso ? (
          <p role="status" className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm">
            {aviso}
          </p>
        ) : null}
      </header>

      {aba === 'periodo' || aba === 'comparativo' ? (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.7fr)] gap-2 border-b border-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-muted-foreground">
            <span>Linha</span>
            <span className="text-right">Valor</span>
            <span className="text-right">% da receita</span>
          </div>
          <Linha rotulo="Receita bruta" valor={numeros.receitaBruta} receita={numeros.receitaBruta} ajuda="Serviços concluídos" />
          <Linha rotulo="Impostos e deduções" valor={numeros.impostos} receita={numeros.receitaBruta} />
          <Linha rotulo="Receita líquida" valor={numeros.receitaLiquida} receita={numeros.receitaBruta} destaque ajuda="Após impostos" />
          <Linha rotulo="Custo da operação" valor={numeros.custoOperacao} receita={numeros.receitaBruta} />
          <Linha rotulo="Lucro bruto" valor={numeros.lucroBruto} receita={numeros.receitaBruta} destaque />
          <Linha rotulo="Pessoal" valor={numeros.pessoal} receita={numeros.receitaBruta} />
          <Linha rotulo="Comercial e marketing" valor={numeros.comercial} receita={numeros.receitaBruta} />
          <Linha rotulo="Administrativo" valor={numeros.administrativo} receita={numeros.receitaBruta} />
          <Linha rotulo="Resultado operacional" valor={numeros.resultadoOperacional} receita={numeros.receitaBruta} destaque />
          <Linha rotulo="Juros e tarifas" valor={numeros.juros} receita={numeros.receitaBruta} />
          <Linha rotulo="Investimentos e retiradas" valor={numeros.investimentos} receita={numeros.receitaBruta} />
          <Linha rotulo="Resultado do negócio" valor={numeros.resultado} receita={numeros.receitaBruta} destaque ajuda="Resultado final" />
        </section>
      ) : null}

      {aba === 'projecao' ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Projeção</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Com o ritmo atual ({numeros.atendimentos} atendimentos no período), a projeção linear do
            mês aponta cerca de {formatarPreco(numeros.receitaBruta)}.
          </p>
        </section>
      ) : null}

      {aba === 'plano' ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Plano de contas</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Estrutura usada neste resultado: receita de serviços, impostos, custos operacionais,
            pessoal (comissões), comercial, administrativo e resultado.
          </p>
        </section>
      ) : null}

      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-heading text-sm font-semibold">Fora do resultado</h3>
        <p className="mt-2 text-sm text-muted-foreground">{formatarPreco(0)}</p>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-heading text-sm font-semibold">Por cliente</h3>
        <div className="mt-3 rounded-lg border border-border/70 bg-background/40 p-3 text-sm">
          <p className="text-muted-foreground">Ponto de equilíbrio</p>
          <p className="mt-1 font-medium text-foreground">
            {numeros.custoOperacao + numeros.pessoal === 0
              ? 'sem custo lançado'
              : formatarPreco(numeros.custoOperacao + numeros.pessoal)}
          </p>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {numeros.clientes === 0
            ? 'Como ninguém foi atendido no período, os números por cliente não aparecem.'
            : `${numeros.clientes} cliente(s) atendido(s) no período.`}
        </p>
      </section>
    </div>
  )
}
