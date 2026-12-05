'use client'

import { CalendarDays, ChevronLeft, ChevronRight, ChevronRight as Chevron, Download, FileText } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import type { AbaGestaoFinanceiro } from '@/components/painel/casca-admin'
import { FinanceiroAbasRapidas } from '@/components/painel/financeiro-abas-rapidas'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

type AbaFechamento = 'sobrou-semanal' | 'resumo' | 'relatorio' | 'equipe'

type FechamentoSalvo = {
  id: string
  ano: number
  mes: number
  entrou: number
  despesas: number
  equipe: number
  resultado: number
  atendimentos: number
  geradoEm: string
}

const CHAVE_FECHAMENTOS = 'barbergold-fechamentos-mes'
const CHAVE_COMISSAO = 'barbergold-comissao-percentual'
const CHAVE_CONTAS = 'barbergold-contas-negocio'

const ABAS: { id: AbaFechamento; rotulo: string }[] = [
  { id: 'sobrou-semanal', rotulo: 'Sobrou semanal' },
  { id: 'resumo', rotulo: 'Resumo do mês' },
  { id: 'relatorio', rotulo: 'Relatório' },
  { id: 'equipe', rotulo: 'Equipe' },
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

function rotuloMes(ano: number, mes: number): string {
  const nome = new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long' })
  return `${nome} de ${ano}`
}

function inicioMes(ano: number, mes: number): string {
  return dataLocal(new Date(ano, mes, 1))
}

function fimMes(ano: number, mes: number): string {
  return dataLocal(new Date(ano, mes + 1, 0))
}

function inicioSemana(dataIso: string): string {
  const data = dataParaDate(dataIso)
  const dia = data.getDay()
  const deslocamento = dia === 0 ? -6 : 1 - dia
  data.setDate(data.getDate() + deslocamento)
  return dataLocal(data)
}

function somarDias(dataIso: string, dias: number): string {
  const data = dataParaDate(dataIso)
  data.setDate(data.getDate() + dias)
  return dataLocal(data)
}

type ContaLocal = { valor: number; vencimento: string; status: string; escopo?: string; tipo?: string }

function metricasPeriodo(
  agenda: AgendamentoDetalhado[],
  contas: ContaLocal[],
  inicio: string,
  fim: string,
  percentualComissao: number,
) {
  const concluidos = agenda.filter(
    (item) => item.status === 'Concluído' && item.data >= inicio && item.data <= fim,
  )
  const entrou = concluidos.reduce((soma, item) => soma + Number(item.preco || 0), 0)
  const despesas = contas
    .filter(
      (conta) =>
        (conta.escopo ?? 'negocio') === 'negocio' &&
        conta.status === 'paga' &&
        conta.vencimento >= inicio &&
        conta.vencimento <= fim,
    )
    .reduce((soma, conta) => soma + Number(conta.valor || 0), 0)
  const equipe = entrou * (percentualComissao / 100)
  return {
    entrou,
    despesas,
    equipe,
    resultado: entrou - despesas - equipe,
    atendimentos: concluidos.length,
    ticket: concluidos.length > 0 ? entrou / concluidos.length : 0,
  }
}

export function FechamentoMes({
  agenda,
  barbeariaId,
  onAba,
  gestaoEquipeComissao = true,
  onRecursoBloqueado,
}: {
  agenda: AgendamentoDetalhado[]
  barbeariaId: string
  onAba?: (aba: AbaGestaoFinanceiro) => void
  gestaoEquipeComissao?: boolean
  onRecursoBloqueado?: () => void
}) {
  const hoje = dataLocal()
  const agora = dataParaDate(hoje)
  const chaveFechamentos = chaveStorageDaBarbearia(CHAVE_FECHAMENTOS, barbeariaId)
  const chaveComissao = chaveStorageDaBarbearia(CHAVE_COMISSAO, barbeariaId)
  const chaveContas = chaveStorageDaBarbearia(CHAVE_CONTAS, barbeariaId)

  const [aba, setAba] = useState<AbaFechamento>('resumo')
  const [ano, setAno] = useState(agora.getFullYear())
  const [mes, setMes] = useState(agora.getMonth())
  const [fechamentos, setFechamentos] = useState<FechamentoSalvo[]>([])
  const [percentual, setPercentual] = useState(50)
  const [contas, setContas] = useState<ContaLocal[]>([])
  const [aviso, setAviso] = useState('')
  const [anoHistorico, setAnoHistorico] = useState(agora.getFullYear())

  useEffect(() => {
    setFechamentos(lerJson<FechamentoSalvo[]>(chaveFechamentos, []))
    setContas(lerJson<ContaLocal[]>(chaveContas, []))
    try {
      const salvo = window.localStorage.getItem(chaveComissao)
      if (salvo !== null) {
        const n = Number(salvo)
        if (Number.isFinite(n)) setPercentual(n)
      }
    } catch {
      // ignora
    }
  }, [chaveFechamentos, chaveContas, chaveComissao])

  const inicio = inicioMes(ano, mes)
  const fim = fimMes(ano, mes)
  const fimComparativo = hoje < fim ? hoje : fim
  const diaCorte = dataParaDate(fimComparativo).getDate()
  const mesAnteriorData = new Date(ano, mes - 1, 1)
  const inicioAnt = inicioMes(mesAnteriorData.getFullYear(), mesAnteriorData.getMonth())
  const fimAntCorte = dataLocal(
    new Date(mesAnteriorData.getFullYear(), mesAnteriorData.getMonth(), diaCorte),
  )

  const atual = useMemo(
    () => metricasPeriodo(agenda, contas, inicio, fimComparativo, percentual),
    [agenda, contas, inicio, fimComparativo, percentual],
  )
  const anterior = useMemo(
    () => metricasPeriodo(agenda, contas, inicioAnt, fimAntCorte, percentual),
    [agenda, contas, inicioAnt, fimAntCorte, percentual],
  )

  const semanaInicio = inicioSemana(hoje)
  const semanaFim = somarDias(semanaInicio, 6)
  const semana = useMemo(
    () => metricasPeriodo(agenda, contas, semanaInicio, semanaFim, percentual),
    [agenda, contas, semanaInicio, semanaFim, percentual],
  )

  const fechamentoAtual = fechamentos.find((item) => item.ano === ano && item.mes === mes) ?? null
  const historicoAno = fechamentos
    .filter((item) => item.ano === anoHistorico)
    .sort((a, b) => b.mes - a.mes)

  function gerarFechamento() {
    const metricas = metricasPeriodo(agenda, contas, inicio, fim, percentual)
    const novo: FechamentoSalvo = {
      id: `fech-${ano}-${mes}`,
      ano,
      mes,
      entrou: metricas.entrou,
      despesas: metricas.despesas,
      equipe: metricas.equipe,
      resultado: metricas.resultado,
      atendimentos: metricas.atendimentos,
      geradoEm: new Date().toISOString(),
    }
    const proximos = [...fechamentos.filter((item) => !(item.ano === ano && item.mes === mes)), novo]
    setFechamentos(proximos)
    gravarJson(chaveFechamentos, proximos)
    setAviso(`Fechamento de ${rotuloMes(ano, mes)} gerado.`)
  }

  function exportarContador() {
    const linhas = [
      ['Mes', 'Entrou', 'Despesas', 'Equipe', 'Resultado', 'Atendimentos'].join(';'),
      [
        rotuloMes(ano, mes),
        atual.entrou.toFixed(2).replace('.', ','),
        atual.despesas.toFixed(2).replace('.', ','),
        atual.equipe.toFixed(2).replace('.', ','),
        atual.resultado.toFixed(2).replace('.', ','),
        String(atual.atendimentos),
      ].join(';'),
    ]
    const blob = new Blob([`\uFEFF${linhas.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `fechamento-${ano}-${String(mes + 1).padStart(2, '0')}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAviso('Arquivo para o contador exportado.')
  }

  const comparativos = [
    { rotulo: 'Entrou no caixa', atual: atual.entrou, anterior: anterior.entrou, tipo: 'moeda' as const },
    { rotulo: 'Despesas', atual: atual.despesas, anterior: anterior.despesas, tipo: 'moeda' as const },
    { rotulo: 'Da equipe', atual: atual.equipe, anterior: anterior.equipe, tipo: 'moeda' as const },
    { rotulo: 'Resultado do mês', atual: atual.resultado, anterior: anterior.resultado, tipo: 'moeda' as const },
    { rotulo: 'Ticket médio', atual: atual.ticket, anterior: anterior.ticket, tipo: 'moeda' as const },
    {
      rotulo: 'Atendimentos concluídos',
      atual: atual.atendimentos,
      anterior: anterior.atendimentos,
      tipo: 'numero' as const,
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Fechamento do mês
        </p>
        <div className="mt-3 min-w-0">
          <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
            Fechamento financeiro
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Quanto sobrou na semana e no mês, com o relatório e os números da equipe.
          </p>
        </div>
        <div className="mt-4">
          <FinanceiroAbasRapidas
            ativa="fechamento-mes"
            onAba={onAba}
            gestaoEquipeComissao={gestaoEquipeComissao}
            onRecursoBloqueado={onRecursoBloqueado}
          />
        </div>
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
      </header>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Mês anterior"
            onClick={() => {
              const d = new Date(ano, mes - 1, 1)
              setAno(d.getFullYear())
              setMes(d.getMonth())
            }}
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border hover:bg-muted"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm font-medium">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
            {rotuloMes(ano, mes)}
          </span>
          <button
            type="button"
            aria-label="Próximo mês"
            onClick={() => {
              const d = new Date(ano, mes + 1, 1)
              setAno(d.getFullYear())
              setMes(d.getMonth())
            }}
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border hover:bg-muted"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs text-muted-foreground">Exportar para o contador</p>
          <Button type="button" variant="outline" size="sm" className="mt-1" onClick={exportarContador}>
            <Download className="h-4 w-4" />
            {rotuloMes(ano, mes)}
          </Button>
        </div>
      </div>

      {aviso ? (
        <p role="status" className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm">
          {aviso}
        </p>
      ) : null}

      {aba === 'resumo' || aba === 'relatorio' ? (
        <>
          <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Fechamento de {rotuloMes(ano, mes)}.{' '}
              {fechamentoAtual
                ? `Gerado em ${dataParaDate(fechamentoAtual.geradoEm.slice(0, 10)).toLocaleDateString('pt-BR')}.`
                : 'Ainda não gerado. Gere para guardar os números do mês e depois fechar.'}
            </p>
            <Button type="button" onClick={gerarFechamento}>
              {fechamentoAtual ? 'Gerar de novo' : 'Gerar agora'}
            </Button>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div>
                <p className="text-sm text-muted-foreground">Resultado de {rotuloMes(ano, mes)}</p>
                <p className="mt-2 font-heading text-3xl font-bold text-foreground">
                  {formatarPreco(atual.resultado)}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Entrou no caixa menos despesas e o acerto da equipe no período.
                </p>
              </div>
              <dl className="flex flex-col gap-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Entrou no caixa
                    <span className="mt-0.5 block text-xs">Com as vendas concluídas no mês</span>
                  </dt>
                  <dd className="font-semibold">{formatarPreco(atual.entrou)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Despesas
                    <span className="mt-0.5 block text-xs">Contas pagas, sem o acerto da equipe</span>
                  </dt>
                  <dd className="font-semibold">{formatarPreco(atual.despesas)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Da equipe
                    <span className="mt-0.5 block text-xs">
                      Comissões {formatarPreco(atual.equipe)} ({percentual}%)
                    </span>
                  </dt>
                  <dd className="font-semibold">{formatarPreco(atual.equipe)}</dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-border pt-3">
                  <dt className="font-semibold">Resultado de {rotuloMes(ano, mes)}</dt>
                  <dd className="font-heading text-lg font-bold">{formatarPreco(atual.resultado)}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              De 1 a {diaCorte} de {new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long' })} de{' '}
              {ano}, comparado com o mesmo trecho de{' '}
              {mesAnteriorData.toLocaleDateString('pt-BR', { month: 'long' })} de{' '}
              {mesAnteriorData.getFullYear()}.
            </h3>
            <ul className="mt-4 flex flex-col gap-3">
              {comparativos.map((item) => {
                const max = Math.max(item.atual, item.anterior, 1)
                const fmt = (v: number) =>
                  item.tipo === 'moeda' ? formatarPreco(v) : String(Math.round(v))
                return (
                  <li key={item.rotulo} className="rounded-lg border border-border/70 bg-background/40 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <p className="font-medium text-foreground">{item.rotulo}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.atual === 0 && item.anterior === 0
                          ? 'Sem movimento nos dois períodos'
                          : 'Comparativo do período'}
                      </p>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 h-2 rounded-full bg-muted">
                          <div
                            className="h-2 rounded-full bg-muted-foreground/50"
                            style={{ width: `${(item.anterior / max) * 100}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          1-{diaCorte} {mesAnteriorData.toLocaleDateString('pt-BR', { month: 'short' })} ·{' '}
                          {fmt(item.anterior)}
                        </p>
                      </div>
                      <div>
                        <div className="mb-1 h-2 rounded-full bg-muted">
                          <div
                            className="h-2 rounded-full bg-brand-gold"
                            style={{ width: `${(item.atual / max) * 100}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          1-{diaCorte} {new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'short' })} ·{' '}
                          {fmt(item.atual)}
                        </p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        </>
      ) : null}

      {aba === 'sobrou-semanal' ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Sobrou nesta semana</h3>
          <p className="mt-2 font-heading text-3xl font-bold">{formatarPreco(semana.resultado)}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Entrou {formatarPreco(semana.entrou)} · despesas {formatarPreco(semana.despesas)} · equipe{' '}
            {formatarPreco(semana.equipe)}
          </p>
        </section>
      ) : null}

      {aba === 'equipe' ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Números da equipe no mês</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Comissão estimada com {percentual}% sobre o que entrou no caixa.
          </p>
          <p className="mt-4 font-heading text-2xl font-bold">{formatarPreco(atual.equipe)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {atual.atendimentos} atendimentos concluídos · ticket médio {formatarPreco(atual.ticket)}
          </p>
        </section>
      ) : null}

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-sm font-semibold">Histórico de fechamentos</h3>
            <p className="mt-1 text-sm text-muted-foreground">Fechamentos gerados e guardados nesta conta.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={anoHistorico}
              onChange={(event) => setAnoHistorico(Number(event.target.value))}
              className={cn(classeCampo, 'w-28')}
            >
              {[ano, ano - 1, ano - 2].map((valor) => (
                <option key={valor} value={valor}>
                  {valor}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={gerarFechamento}
              className="text-sm font-semibold text-brand-gold hover:text-brand-gold-metallic"
            >
              Gerar fechamento
            </button>
          </div>
        </div>
        {historicoAno.length === 0 ? (
          <p className="mt-6 py-6 text-center text-sm text-muted-foreground">
            Nenhum fechamento gerado em {anoHistorico}
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {historicoAno.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2 text-sm"
              >
                <span className="font-medium">{rotuloMes(item.ano, item.mes)}</span>
                <span className="font-semibold">{formatarPreco(item.resultado)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <FileText className="h-4 w-4" />
          Conferência: sem pendências
        </span>
        <button
          type="button"
          onClick={() => setAviso(`Resultado atual: ${formatarPreco(atual.resultado)}.`)}
          className="inline-flex items-center gap-1 font-semibold text-brand-gold"
        >
          Abrir
          <Chevron className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
