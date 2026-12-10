'use client'

import { ChevronLeft, ChevronRight, Info } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { FinanceiroAbasRapidas } from '@/components/painel/financeiro-abas-rapidas'
import type { AbaGestaoFinanceiro } from '@/components/painel/casca-admin'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { EVENTO_CAIXA_FLUXO, resumoFluxoCaixa } from '@/utils/caixa-fluxo'
import { receitaProdutosNoPeriodo } from '@/utils/estoque'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

function somarDias(dataIso: string, dias: number): string {
  const data = dataParaDate(dataIso)
  data.setDate(data.getDate() + dias)
  return dataLocal(data)
}

/** Segunda a domingo da semana da data. */
function inicioSemana(dataIso: string): string {
  const data = dataParaDate(dataIso)
  const diaSemana = data.getDay()
  const deslocamento = diaSemana === 0 ? -6 : 1 - diaSemana
  data.setDate(data.getDate() + deslocamento)
  return dataLocal(data)
}

function formatarMesLongo(dataIso: string): string {
  return dataParaDate(dataIso).toLocaleDateString('pt-BR', { month: 'long' })
}

function formatarMesCurto(dataIso: string): string {
  return dataParaDate(dataIso)
    .toLocaleDateString('pt-BR', { month: 'short' })
    .replace('.', '')
}

function formatarFaixaCabecalho(inicio: string, fim: string): string {
  const a = dataParaDate(inicio)
  const b = dataParaDate(fim)
  return `${a.getDate()} ${formatarMesCurto(inicio)}. ${a.getFullYear()} - ${b.getDate()} ${formatarMesCurto(fim)}. ${b.getFullYear()}`
}

function formatarFaixaNavegacao(inicio: string, fim: string): string {
  const a = dataParaDate(inicio)
  const b = dataParaDate(fim)
  const mesmoMes = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()
  if (mesmoMes) {
    return `${a.getDate()} a ${b.getDate()} de ${formatarMesLongo(inicio)}`
  }
  return `${a.getDate()} de ${formatarMesLongo(inicio)} a ${b.getDate()} de ${formatarMesLongo(fim)}`
}

function formatarFaixaResumo(inicio: string, fim: string): string {
  const a = dataParaDate(inicio)
  const b = dataParaDate(fim)
  return `${a.getDate()} de ${formatarMesCurto(inicio)}. a ${b.getDate()} de ${formatarMesCurto(fim)}.`
}

export function SemanaNegocio({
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
  const [inicio, setInicio] = useState(() => inicioSemana(hoje))
  const [mostrarSobrou, setMostrarSobrou] = useState(false)
  const [tickFluxo, setTickFluxo] = useState(0)

  const fim = useMemo(() => somarDias(inicio, 6), [inicio])
  const semanaAtualInicio = inicioSemana(hoje)
  const ehEstaSemana = inicio === semanaAtualInicio

  useEffect(() => {
    function sincronizar(event: Event) {
      const detalhe = (event as CustomEvent<{ barbeariaId?: string }>).detail
      if (detalhe?.barbeariaId && detalhe.barbeariaId !== barbeariaId) return
      setTickFluxo((n) => n + 1)
    }
    window.addEventListener(EVENTO_CAIXA_FLUXO, sincronizar)
    return () => window.removeEventListener(EVENTO_CAIXA_FLUXO, sincronizar)
  }, [barbeariaId])

  const itensNaSemana = useMemo(
    () =>
      agenda
        .filter((item) => item.data >= inicio && item.data <= fim && item.status !== 'Cancelado')
        .sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario)),
    [agenda, inicio, fim],
  )

  const concluidos = useMemo(
    () => itensNaSemana.filter((item) => item.status === 'Concluído'),
    [itensNaSemana],
  )

  const agendados = useMemo(
    () => itensNaSemana.filter((item) => item.status === 'Agendado'),
    [itensNaSemana],
  )

  const totalFeito = useMemo(
    () => concluidos.reduce((soma, item) => soma + Number(item.preco || 0), 0),
    [concluidos],
  )

  const aindaVem = useMemo(
    () => agendados.reduce((soma, item) => soma + Number(item.preco || 0), 0),
    [agendados],
  )

  const fluxo = useMemo(() => {
    void tickFluxo
    return resumoFluxoCaixa({
      barbeariaId,
      agenda,
      inicio,
      fim,
      receitaProdutos: receitaProdutosNoPeriodo(barbeariaId, inicio, fim),
    })
  }, [agenda, barbeariaId, fim, inicio, tickFluxo])

  const entrou = fluxo.entrouNoCaixa
  const aPagarEquipe = fluxo.aPagarEquipe
  const despesas = fluxo.despesas
  const sobrou = fluxo.sobrou

  function semanaAnterior() {
    setInicio((atual) => somarDias(atual, -7))
    setMostrarSobrou(false)
  }

  function semanaSeguinte() {
    setInicio((atual) => somarDias(atual, 7))
    setMostrarSobrou(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Semana
          </p>
          <p className="text-xs text-muted-foreground">{formatarFaixaCabecalho(inicio, fim)}</p>
        </div>

        <div className="mt-3 min-w-0">
          <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
            Semana do negócio
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            O que você fez na semana, o que entrou e o que ainda vem.
          </p>
        </div>

        <div className="mt-4">
          <FinanceiroAbasRapidas
            ativa="semana"
            onAba={onAba}
            gestaoEquipeComissao={gestaoEquipeComissao}
            onRecursoBloqueado={onRecursoBloqueado}
          />
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 sm:justify-start">
          <button
            type="button"
            onClick={semanaAnterior}
            aria-label="Semana anterior"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface-subtle text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="min-w-0 text-center text-sm font-medium text-foreground sm:text-left">
            {formatarFaixaNavegacao(inicio, fim)}
            <span className="text-muted-foreground">
              {' '}
              · {ehEstaSemana ? 'esta semana' : 'outra semana'}
            </span>
          </p>
          <button
            type="button"
            onClick={semanaSeguinte}
            aria-label="Próxima semana"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface-subtle text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <p className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {formatarPreco(totalFeito)}
        </p>

        {concluidos.length === 0 && agendados.length === 0 ? (
          <p className="mt-3 inline-flex max-w-xl items-start gap-1.5 text-sm text-muted-foreground">
            Nenhum atendimento nem entrada de {formatarFaixaResumo(inicio, fim)}
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </p>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            {concluidos.length}{' '}
            {concluidos.length === 1 ? 'atendimento concluído' : 'atendimentos concluídos'}
            {agendados.length > 0
              ? ` · ${agendados.length} ainda na agenda (${formatarPreco(aindaVem)})`
              : null}
            {' · '}
            {formatarFaixaResumo(inicio, fim)}
          </p>
        )}

        {(concluidos.length > 0 || agendados.length > 0) && (
          <ul className="mt-5 flex max-h-72 flex-col gap-2 overflow-y-auto">
            {itensNaSemana.map((item) => (
              <li
                key={item.id}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm',
                  item.status === 'Concluído'
                    ? 'border-border/70 bg-background/40'
                    : 'border-dashed border-border',
                )}
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {item.servicoNome} · {item.clienteNome}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {dataParaDate(item.data).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                    })}{' '}
                    · {item.horario} · {item.profissionalNome} ·{' '}
                    {item.status === 'Concluído' ? 'concluído' : 'na agenda'}
                  </p>
                </div>
                <p
                  className={cn(
                    'shrink-0 font-semibold',
                    item.status === 'Concluído' ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {formatarPreco(Number(item.preco || 0))}
                </p>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={() => setMostrarSobrou((atual) => !atual)}
          className="mt-5 text-sm font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {mostrarSobrou ? 'Ocultar o que sobrou na semana' : 'Ver o que sobrou na semana'}
        </button>

        {mostrarSobrou ? (
          <div className="mt-4 rounded-xl border border-border bg-surface-subtle p-4">
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Entrou na semana</dt>
                <dd className="font-semibold text-foreground">{formatarPreco(entrou)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">− A pagar à equipe</dt>
                <dd className="font-semibold text-foreground">{formatarPreco(aPagarEquipe)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">− Despesas e sangrias</dt>
                <dd className="font-semibold text-foreground">{formatarPreco(despesas)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <dt className="font-semibold text-foreground">Sobrou na semana</dt>
                <dd className="font-heading text-xl font-bold text-foreground">
                  {formatarPreco(sobrou)}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">antes das contas fixas do mês.</p>
          </div>
        ) : null}
      </section>
    </div>
  )
}
