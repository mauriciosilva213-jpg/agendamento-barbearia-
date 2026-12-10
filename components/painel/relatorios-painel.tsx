'use client'

import { Download, FileDown, FileSpreadsheet, BarChart3 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, Profissional, Servico } from '@/models/tipos'
import { baixarPdfHtml, celulaPdf } from '@/utils/exportar-pdf'
import { rotuloFormaPagamentoTerminal } from '@/utils/pagamentos-terminal'
import {
  baixarCsv,
  csvAtendimentos,
  csvOperacao,
  csvProdutos,
  limitesRelatorio,
  montarRelatorioOperacao,
  resumoPagamentosPeriodo,
  type PeriodoRelatorio,
} from '@/utils/relatorios-negocio'
import { formatarPreco } from '@/utils/tempo'

type AbaRelatorio = 'operacao' | 'equipe' | 'produtos' | 'pagamentos'

const PERIODOS: { id: PeriodoRelatorio; rotulo: string }[] = [
  { id: 'hoje', rotulo: 'Hoje' },
  { id: 'semana', rotulo: 'Semana' },
  { id: 'mes', rotulo: 'Mês' },
  { id: 'ano', rotulo: 'Ano' },
]

const ABAS: { id: AbaRelatorio; rotulo: string }[] = [
  { id: 'operacao', rotulo: 'Operação' },
  { id: 'equipe', rotulo: 'Equipe' },
  { id: 'produtos', rotulo: 'Produtos' },
  { id: 'pagamentos', rotulo: 'Pagamentos' },
]

function Kpi({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {rotulo}
      </p>
      <p className="mt-2 font-heading text-xl font-bold text-foreground">{valor}</p>
      {detalhe ? <p className="mt-1 text-xs text-muted-foreground">{detalhe}</p> : null}
    </article>
  )
}

export function RelatoriosPainel({
  agenda,
  profissionais,
  servicos,
  barbeariaId,
  onAbrirFinanceiro,
}: {
  agenda: AgendamentoDetalhado[]
  profissionais: Profissional[]
  servicos: Servico[]
  barbeariaId: string
  onAbrirFinanceiro?: () => void
}) {
  const [periodo, setPeriodo] = useState<PeriodoRelatorio>('mes')
  const [aba, setAba] = useState<AbaRelatorio>('operacao')
  const [pronto, setPronto] = useState(false)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    setPronto(true)
  }, [])

  const faixa = useMemo(() => limitesRelatorio(periodo), [periodo])

  const relatorio = useMemo(() => {
    if (!pronto) {
      return montarRelatorioOperacao({
        agenda,
        profissionais,
        servicos,
        barbeariaId,
        inicio: faixa.inicio,
        fim: faixa.fim,
      })
    }
    return montarRelatorioOperacao({
      agenda,
      profissionais,
      servicos,
      barbeariaId,
      inicio: faixa.inicio,
      fim: faixa.fim,
    })
  }, [agenda, profissionais, servicos, barbeariaId, faixa, pronto])

  const pagamentos = useMemo(() => {
    if (!pronto) {
      return { quantidade: 0, totalCobrado: 0, totalDescontoVoucher: 0, porForma: [] as { forma: string; valor: number }[] }
    }
    return resumoPagamentosPeriodo(barbeariaId, faixa.inicio, faixa.fim)
  }, [barbeariaId, faixa, pronto])

  function exportarOperacao() {
    baixarCsv(
      csvOperacao(relatorio, faixa.inicio, faixa.fim),
      `relatorio-operacao-${faixa.inicio}-${faixa.fim}.csv`,
    )
    setAviso('Relatório operacional exportado.')
  }

  function exportarAtendimentos() {
    baixarCsv(
      csvAtendimentos(agenda, faixa.inicio, faixa.fim),
      `atendimentos-${faixa.inicio}-${faixa.fim}.csv`,
    )
    setAviso('Lista de atendimentos exportada.')
  }

  function exportarProdutos() {
    baixarCsv(
      csvProdutos(barbeariaId, faixa.inicio, faixa.fim),
      `produtos-${faixa.inicio}-${faixa.fim}.csv`,
    )
    setAviso('Vendas de produtos exportadas.')
  }

  function baixarPdfOperacao() {
    const linhasServico = relatorio.porServico
      .slice(0, 12)
      .map(
        (item) =>
          `<tr><td>${celulaPdf(item.nome)}</td><td class="num">${item.quantidade}</td><td class="num">${celulaPdf(formatarPreco(item.receita))}</td></tr>`,
      )
      .join('')
    const linhasEquipe = relatorio.porProfissional
      .slice(0, 12)
      .map(
        (item) =>
          `<tr><td>${celulaPdf(item.nome)}</td><td class="num">${item.atendimentos}</td><td class="num">${celulaPdf(formatarPreco(item.receita))}</td></tr>`,
      )
      .join('')

    const corpoHtml = `
      <p class="meta">Período: ${celulaPdf(faixa.rotulo)} (${faixa.inicio} a ${faixa.fim})</p>
      <div class="kpi">
        <article><p>Receita total</p><strong>${celulaPdf(formatarPreco(relatorio.receitaTotal))}</strong></article>
        <article><p>Atendimentos</p><strong>${relatorio.atendimentos}</strong></article>
        <article><p>Clientes únicos</p><strong>${relatorio.clientesUnicos}</strong></article>
        <article><p>Ticket médio</p><strong>${celulaPdf(formatarPreco(relatorio.ticketMedio))}</strong></article>
      </div>
      <h2>Serviços</h2>
      <table>
        <thead><tr><th>Serviço</th><th class="num">Qtd</th><th class="num">Receita</th></tr></thead>
        <tbody>${linhasServico || '<tr><td colspan="3">Sem dados</td></tr>'}</tbody>
      </table>
      <h2>Equipe</h2>
      <table>
        <thead><tr><th>Profissional</th><th class="num">Qtd</th><th class="num">Receita</th></tr></thead>
        <tbody>${linhasEquipe || '<tr><td colspan="3">Sem dados</td></tr>'}</tbody>
      </table>
    `
    const resultado = baixarPdfHtml({
      titulo: 'Relatório de operação',
      nomeArquivo: `relatorio-operacao-${faixa.inicio}-${faixa.fim}.pdf`,
      corpoHtml,
    })
    setAviso(
      resultado.ok
        ? 'Abra o diálogo de impressão e escolha Salvar como PDF.'
        : resultado.mensagem,
    )
  }

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Relatórios
          </p>
          <h2 className="mt-1 font-heading text-xl font-bold text-foreground">
            Visão do negócio
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Operação, equipe, produtos e pagamentos com CSV e PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onAbrirFinanceiro ? (
            <Button type="button" variant="outline" onClick={onAbrirFinanceiro}>
              Resultado do negócio
            </Button>
          ) : null}
          <Button type="button" variant="outline" onClick={baixarPdfOperacao}>
            <FileDown className="h-4 w-4" />
            Baixar PDF
          </Button>
          <Button type="button" variant="outline" onClick={exportarOperacao}>
            <Download className="h-4 w-4" />
            Exportar resumo
          </Button>
        </div>
      </header>

      <div
        role="radiogroup"
        aria-label="Período do relatório"
        className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-surface-subtle p-1"
      >
        {PERIODOS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={periodo === item.id}
            onClick={() => setPeriodo(item.id)}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm font-medium',
              periodo === item.id
                ? 'bg-card text-brand-gold shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        Período: <span className="font-medium text-foreground">{faixa.rotulo}</span>
      </p>

      {aviso ? (
        <p role="status" className="rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm">
          {aviso}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          rotulo="Receita total"
          valor={formatarPreco(relatorio.receitaTotal)}
          detalhe={`Serviços ${formatarPreco(relatorio.receitaServicos)}`}
        />
        <Kpi
          rotulo="Atendimentos"
          valor={String(relatorio.atendimentos)}
          detalhe={`${relatorio.agendamentos} agendados · ${relatorio.cancelados} cancelados`}
        />
        <Kpi
          rotulo="Clientes únicos"
          valor={String(relatorio.clientesUnicos)}
          detalhe={`Ticket médio ${formatarPreco(relatorio.ticketMedio)}`}
        />
        <Kpi
          rotulo="Produtos"
          valor={formatarPreco(relatorio.receitaProdutos)}
          detalhe="Vendas do inventário no período"
        />
      </div>

      <div
        role="tablist"
        aria-label="Tipos de relatório"
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {ABAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            onClick={() => setAba(item.id)}
            className={cn(
              'shrink-0 border-b-2 px-3 py-2 text-sm font-semibold',
              aba === item.id
                ? 'border-brand-gold text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      {aba === 'operacao' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-semibold">Serviços mais feitos</h3>
              <Button type="button" size="sm" variant="outline" onClick={exportarAtendimentos}>
                <FileSpreadsheet className="h-4 w-4" />
                CSV
              </Button>
            </div>
            {relatorio.porServico.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">Sem atendimentos no período.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {relatorio.porServico.slice(0, 8).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-foreground">
                      {item.nome}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {item.quantidade}×
                      </span>
                    </span>
                    <span className="font-semibold">{formatarPreco(item.receita)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold">Resumo rápido</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Taxa de cancelamento</dt>
                <dd className="font-medium">
                  {relatorio.agendamentos + relatorio.cancelados > 0
                    ? `${Math.round(
                        (relatorio.cancelados /
                          (relatorio.agendamentos + relatorio.cancelados)) *
                          100,
                      )}%`
                    : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Receita serviços</dt>
                <dd className="font-medium">{formatarPreco(relatorio.receitaServicos)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Receita produtos</dt>
                <dd className="font-medium">{formatarPreco(relatorio.receitaProdutos)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-border pt-2">
                <dt className="font-semibold">Total</dt>
                <dd className="font-heading text-base font-bold">
                  {formatarPreco(relatorio.receitaTotal)}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}

      {aba === 'equipe' ? (
        <section className="rounded-2xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Produção por profissional</h3>
          {relatorio.porProfissional.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Sem produção no período.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {relatorio.porProfissional.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground">{item.nome}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.atendimentos}{' '}
                      {item.atendimentos === 1 ? 'atendimento' : 'atendimentos'}
                    </p>
                  </div>
                  <p className="font-semibold text-foreground">{formatarPreco(item.receita)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {aba === 'produtos' ? (
        <section className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-sm font-semibold">Vendas de produtos</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Total no período: {formatarPreco(relatorio.receitaProdutos)}
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={exportarProdutos}>
              <Download className="h-4 w-4" />
              Exportar CSV
            </Button>
          </div>
          {relatorio.receitaProdutos <= 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Nenhuma venda de inventário neste período.
            </p>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Use o CSV para ver cada venda (produto, quantidade, profissional e valor).
            </p>
          )}
        </section>
      ) : null}

      {aba === 'pagamentos' ? (
        <section className="rounded-2xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Pagamentos no terminal</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Kpi rotulo="Fechamentos" valor={String(pagamentos.quantidade)} />
            <Kpi rotulo="Cobrado" valor={formatarPreco(pagamentos.totalCobrado)} />
            <Kpi
              rotulo="Desconto vale"
              valor={formatarPreco(pagamentos.totalDescontoVoucher)}
            />
          </div>
          {pagamentos.porForma.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Nenhum pagamento registrado no terminal neste período.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {pagamentos.porForma.map((item) => (
                <li
                  key={item.forma}
                  className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-sm"
                >
                  <span>
                    {rotuloFormaPagamentoTerminal(
                      item.forma as 'dinheiro' | 'pix' | 'debito' | 'credito' | 'vale',
                    )}
                  </span>
                  <span className="font-semibold">{formatarPreco(item.valor)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </section>
  )
}
