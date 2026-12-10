'use client'

import {
  CalendarDays,
  ChevronDown,
  Download,
  FileText,
  History,
  Info,
  Lock,
  LockOpen,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { VendaProdutoDialog } from '@/components/painel/venda-produto-dialog'
import { Button } from '@/components/ui/button'
import type { AbaGestaoFinanceiro } from '@/components/painel/casca-admin'
import { FinanceiroAbasRapidas } from '@/components/painel/financeiro-abas-rapidas'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, Profissional } from '@/models/tipos'
import {
  EVENTO_CAIXA_ALTERADO,
  gravarCaixaAberto,
  lerCaixaAberto,
} from '@/utils/caixa-dia'
import {
  EVENTO_CAIXA_FLUXO,
  criarMovimentoCaixa,
  removerMovimentoCaixa,
  resumoFluxoCaixa,
  rotuloTipoMovimento,
  simularValoresFicticiosCaixa,
  type MovimentoCaixa,
  type TipoMovimentoCaixa,
} from '@/utils/caixa-fluxo'
import { vendasNoPeriodo, type VendaProduto } from '@/utils/estoque'
import {
  pagamentosNoDia,
  rotuloFormaPagamentoTerminal,
  type PagamentoTerminal,
} from '@/utils/pagamentos-terminal'
import { gerarPlanilhaCsv } from '@/utils/relatorio-financeiro'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

function formatarDataBotao(dataIso: string): string {
  const data = dataParaDate(dataIso)
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
  const semana = data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
  return `${dia} de ${mes}, ${semana}.`
}

function formatarDataFaixa(dataIso: string): string {
  const data = dataParaDate(dataIso)
  const dia = data.getDate()
  const mes = data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
  const ano = data.getFullYear()
  return `${dia} ${mes} ${ano}`
}

function formatarDataLonga(dataIso: string): string {
  return formatarDataBotao(dataIso).replace(/\.$/, '')
}

export function CaixaDoDia({
  agenda,
  barbeariaId,
  profissionais = [],
  onAba,
  gestaoEquipeComissao = true,
  onRecursoBloqueado,
}: {
  agenda: AgendamentoDetalhado[]
  barbeariaId: string
  profissionais?: Profissional[]
  onAba?: (aba: AbaGestaoFinanceiro) => void
  gestaoEquipeComissao?: boolean
  onRecursoBloqueado?: () => void
}) {
  const hoje = dataLocal()
  const [diaSelecionado, setDiaSelecionado] = useState(hoje)
  const [caixaAberto, setCaixaAberto] = useState(false)
  const [avisoAcao, setAvisoAcao] = useState('')
  const [vendaAberta, setVendaAberta] = useState(false)
  const [painelMovimento, setPainelMovimento] = useState(false)
  const [tipoMovimento, setTipoMovimento] = useState<TipoMovimentoCaixa>('suprimento')
  const [valorMovimento, setValorMovimento] = useState('50')
  const [descricaoMovimento, setDescricaoMovimento] = useState('')
  const [vendasDia, setVendasDia] = useState<VendaProduto[]>([])
  const [pagamentosDia, setPagamentosDia] = useState<PagamentoTerminal[]>([])
  const [movimentosDia, setMovimentosDia] = useState<MovimentoCaixa[]>([])
  const [tickFluxo, setTickFluxo] = useState(0)
  const inputDataRef = useRef<HTMLInputElement>(null)

  function recarregarDia(dataIso = diaSelecionado) {
    setVendasDia(vendasNoPeriodo(barbeariaId, dataIso, dataIso))
    setPagamentosDia(pagamentosNoDia(barbeariaId, dataIso))
    setTickFluxo((n) => n + 1)
  }

  useEffect(() => {
    recarregarDia(diaSelecionado)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recarrega só quando muda dia/tenant
  }, [barbeariaId, diaSelecionado])

  useEffect(() => {
    setCaixaAberto(lerCaixaAberto(barbeariaId, diaSelecionado))
  }, [barbeariaId, diaSelecionado])

  useEffect(() => {
    function sincronizar(event: Event) {
      const detalhe = (event as CustomEvent<{ barbeariaId?: string; dataIso?: string }>).detail
      if (detalhe?.barbeariaId && detalhe.barbeariaId !== barbeariaId) return
      if (detalhe?.dataIso && detalhe.dataIso !== diaSelecionado) return
      setCaixaAberto(lerCaixaAberto(barbeariaId, diaSelecionado))
      recarregarDia(diaSelecionado)
    }
    window.addEventListener(EVENTO_CAIXA_ALTERADO, sincronizar)
    window.addEventListener(EVENTO_CAIXA_FLUXO, sincronizar)
    return () => {
      window.removeEventListener(EVENTO_CAIXA_ALTERADO, sincronizar)
      window.removeEventListener(EVENTO_CAIXA_FLUXO, sincronizar)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barbeariaId, diaSelecionado])

  const concluidosNoDia = useMemo(
    () =>
      agenda
        .filter((item) => item.status === 'Concluído' && item.data === diaSelecionado)
        .sort((a, b) => a.horario.localeCompare(b.horario)),
    [agenda, diaSelecionado],
  )

  const agendadosNoDia = useMemo(
    () =>
      agenda
        .filter((item) => item.status === 'Agendado' && item.data === diaSelecionado)
        .sort((a, b) => a.horario.localeCompare(b.horario)),
    [agenda, diaSelecionado],
  )

  const totalProdutos = useMemo(
    () => vendasDia.reduce((soma, item) => soma + Number(item.valorTotal || 0), 0),
    [vendasDia],
  )

  const fluxo = useMemo(
    () =>
      resumoFluxoCaixa({
        barbeariaId,
        agenda,
        inicio: diaSelecionado,
        fim: diaSelecionado,
        receitaProdutos: totalProdutos,
      }),
    [agenda, barbeariaId, diaSelecionado, totalProdutos, tickFluxo],
  )

  useEffect(() => {
    setMovimentosDia(fluxo.movimentos)
  }, [fluxo.movimentos])

  const totalServicos = fluxo.totalServicos
  const totalFeito = totalServicos + totalProdutos
  const entrouNoCaixa = fluxo.entrouNoCaixa
  const aPagarEquipe = fluxo.aPagarEquipe
  const despesas = fluxo.despesas
  const sobrou = fluxo.sobrou

  function registrarMovimento() {
    const valor = Number(String(valorMovimento).replace(',', '.'))
    if (!Number.isFinite(valor) || valor <= 0) {
      setAvisoAcao('Informe um valor válido para a movimentação.')
      return
    }
    criarMovimentoCaixa(barbeariaId, {
      data: diaSelecionado,
      tipo: tipoMovimento,
      valor,
      descricao: descricaoMovimento,
    })
    setDescricaoMovimento('')
    setPainelMovimento(false)
    setAvisoAcao(`${rotuloTipoMovimento(tipoMovimento)} de ${formatarPreco(valor)} registrado.`)
    recarregarDia(diaSelecionado)
  }

  function simularFicticios() {
    const pacote = simularValoresFicticiosCaixa(barbeariaId, diaSelecionado)
    gravarCaixaAberto(barbeariaId, true, diaSelecionado)
    setCaixaAberto(true)
    setAvisoAcao(
      `Simulação pronta: troco R$ 150, sangria R$ 80, despesa R$ 45,90 e comissão ${pacote.comissaoPadrao}%.`,
    )
    recarregarDia(diaSelecionado)
  }

  function apagarMovimento(id: string) {
    removerMovimentoCaixa(barbeariaId, id)
    setAvisoAcao('Movimentação removida.')
    recarregarDia(diaSelecionado)
  }

  const faixaDatas = useMemo(() => {
    const datas = agenda
      .filter((item) => item.status === 'Concluído')
      .map((item) => item.data)
      .sort()
    if (datas.length === 0) return `${formatarDataFaixa(hoje)} - ${formatarDataFaixa(hoje)}`
    return `${formatarDataFaixa(datas[0])} - ${formatarDataFaixa(datas[datas.length - 1])}`
  }, [agenda, hoje])

  const ehHoje = diaSelecionado === hoje

  function alternarCaixa() {
    const proximo = !caixaAberto
    setCaixaAberto(proximo)
    gravarCaixaAberto(barbeariaId, proximo, diaSelecionado)
    setAvisoAcao(proximo ? 'Caixa aberto para conferência da gaveta.' : 'Caixa fechado.')
  }

  function exportarDia() {
    const csv = gerarPlanilhaCsv(concluidosNoDia, 0)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `caixa-${diaSelecionado}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAvisoAcao('Planilha do dia exportada.')
  }

  function irParaHistorico() {
    const datasComMovimento = Array.from(
      new Set(
        agenda.filter((item) => item.status === 'Concluído').map((item) => item.data),
      ),
    ).sort()
    const anterior = [...datasComMovimento].reverse().find((data) => data < diaSelecionado)
    if (anterior) {
      setDiaSelecionado(anterior)
      setAvisoAcao(`Histórico: mostrando ${formatarDataLonga(anterior)}.`)
      return
    }
    setAvisoAcao('Ainda não há dias anteriores com movimento neste histórico.')
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Caixa do dia
          </p>
          <p className="text-xs text-muted-foreground">{faixaDatas}</p>
        </div>

        <div className="mt-3 min-w-0">
          <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
            Caixa do dia
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            O que você fez, o que entrou e o que ainda vem.
          </p>
        </div>

        <div className="mt-4">
          <FinanceiroAbasRapidas
            ativa="caixa-do-dia"
            onAba={onAba}
            gestaoEquipeComissao={gestaoEquipeComissao}
            onRecursoBloqueado={onRecursoBloqueado}
          />
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'inline-flex size-9 shrink-0 items-center justify-center rounded-full border',
                caixaAberto
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                  : 'border-border bg-surface-subtle text-muted-foreground',
              )}
            >
              {caixaAberto ? (
                <LockOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {caixaAberto ? 'Caixa aberto' : 'Caixa fechado'}
              </p>
              <p className="text-xs text-muted-foreground">
                {caixaAberto ? 'Conferindo a gaveta deste dia.' : 'Abra para conferir a gaveta.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={irParaHistorico}>
              <History className="h-4 w-4" />
              Histórico
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={alternarCaixa}>
              {caixaAberto ? 'Fechar caixa' : 'Abrir caixa'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={exportarDia}
              disabled={concluidosNoDia.length === 0 && vendasDia.length === 0}
            >
              <Download className="h-4 w-4" />
              Exportar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPainelMovimento((aberto) => !aberto)}
            >
              Movimentar caixa
              <ChevronDown className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={simularFicticios}>
              <Sparkles className="h-4 w-4" />
              Simular fictícios
            </Button>
            <Button type="button" size="sm" onClick={() => setVendaAberta(true)}>
              <Plus className="h-4 w-4" />
              Nova venda
            </Button>
          </div>
        </div>

        {painelMovimento ? (
          <div className="mt-3 grid gap-3 rounded-lg border border-border bg-surface-subtle p-3 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Tipo
              <select
                className={classeCampo}
                value={tipoMovimento}
                onChange={(event) => setTipoMovimento(event.target.value as TipoMovimentoCaixa)}
              >
                <option value="suprimento">Suprimento (+)</option>
                <option value="sangria">Sangria (−)</option>
                <option value="ajuste">Ajuste (+)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Valor
              <input
                className={classeCampo}
                inputMode="decimal"
                value={valorMovimento}
                onChange={(event) => setValorMovimento(event.target.value)}
                placeholder="0,00"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Descrição
              <input
                className={classeCampo}
                value={descricaoMovimento}
                onChange={(event) => setDescricaoMovimento(event.target.value)}
                placeholder="Ex.: troco, cofre, correção"
              />
            </label>
            <div className="flex items-end">
              <Button type="button" size="sm" className="w-full sm:w-auto" onClick={registrarMovimento}>
                Lançar
              </Button>
            </div>
          </div>
        ) : null}

        {avisoAcao ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
          >
            {avisoAcao}
          </p>
        ) : null}
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="relative inline-flex">
            <button
              type="button"
              onClick={() => inputDataRef.current?.showPicker?.() ?? inputDataRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              {formatarDataBotao(diaSelecionado)}
            </button>
            <input
              ref={inputDataRef}
              type="date"
              value={diaSelecionado}
              onChange={(event) => setDiaSelecionado(event.target.value)}
              className="sr-only"
              aria-label="Selecionar dia do caixa"
            />
          </div>

          <p className="mt-5 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {formatarPreco(totalFeito)}
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
            {ehHoje ? 'Você fez hoje' : 'Você fez neste dia'}
            <Info className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {concluidosNoDia.length === 0 && vendasDia.length === 0
              ? ehHoje
                ? 'Nenhum atendimento concluído nem venda hoje.'
                : 'Nenhum atendimento concluído nem venda neste dia.'
              : [
                  concluidosNoDia.length > 0
                    ? `${concluidosNoDia.length} ${
                        concluidosNoDia.length === 1
                          ? 'atendimento concluído'
                          : 'atendimentos concluídos'
                      }`
                    : null,
                  vendasDia.length > 0
                    ? `${vendasDia.length} ${
                        vendasDia.length === 1 ? 'venda de produto' : 'vendas de produto'
                      }`
                    : null,
                  `${agendadosNoDia.length} ainda na agenda`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
          </p>

          {concluidosNoDia.length === 0 &&
          agendadosNoDia.length === 0 &&
          vendasDia.length === 0 ? (
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm text-muted-foreground">
              <CalendarDays className="h-5 w-5 shrink-0" aria-hidden="true" />
              Nenhum atendimento neste dia.
            </div>
          ) : (
            <ul className="mt-5 flex flex-col gap-2">
              {concluidosNoDia.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/40 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {item.servicoNome} · {item.clienteNome}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.horario} · {item.profissionalNome} · concluído
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold text-foreground">
                    {formatarPreco(Number(item.preco || 0))}
                  </p>
                </li>
              ))}
              {vendasDia.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/40 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      Produto · {item.produtoNome} × {item.quantidade}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.profissionalNome || 'Balcão'} · venda
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold text-foreground">
                    {formatarPreco(Number(item.valorTotal || 0))}
                  </p>
                </li>
              ))}
              {agendadosNoDia.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {item.servicoNome} · {item.clienteNome}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.horario} · {item.profissionalNome} · na agenda
                    </p>
                  </div>
                  <p className="shrink-0 text-muted-foreground">
                    {formatarPreco(Number(item.preco || 0))}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold text-foreground">
            A conta do caixa {ehHoje ? 'de hoje' : 'do dia'}
          </h3>

          <dl className="mt-4 flex flex-col gap-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                Serviços
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </dt>
              <dd className="font-semibold text-foreground">{formatarPreco(totalServicos)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                Produtos
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </dt>
              <dd className="font-semibold text-foreground">{formatarPreco(totalProdutos)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                Suprimentos / ajustes
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </dt>
              <dd className="font-semibold text-foreground">{formatarPreco(fluxo.suprimentos)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                Entrou no caixa
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </dt>
              <dd className="font-semibold text-foreground">{formatarPreco(entrouNoCaixa)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span className="text-muted-foreground/70">−</span> A pagar à equipe
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </dt>
              <dd className="font-semibold text-foreground">{formatarPreco(aPagarEquipe)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span className="text-muted-foreground/70">−</span> Despesas e sangrias
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </dt>
              <dd className="font-semibold text-foreground">{formatarPreco(despesas)}</dd>
            </div>
          </dl>

          <div className="mt-4 border-t border-border pt-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  Sobrou {ehHoje ? 'hoje' : 'neste dia'}
                  <Info className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </p>
                <p className="mt-1 text-xs text-muted-foreground">antes das contas fixas do mês.</p>
              </div>
              <p className="font-heading text-2xl font-bold tracking-tight text-foreground">
                {formatarPreco(sobrou)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onAba?.('semana')}
            className="mt-5 text-sm font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Ver a semana
          </button>
        </section>
      </div>

      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-heading text-sm font-semibold text-foreground">Lançamentos do dia</h3>
        {concluidosNoDia.length === 0 && vendasDia.length === 0 && movimentosDia.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Nenhuma entrada ou saída em {formatarDataLonga(diaSelecionado)}.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {concluidosNoDia.map((item) => (
              <li
                key={`lanc-${item.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    Entrada · {item.servicoNome}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.horario} · {item.clienteNome} · {item.profissionalNome}
                  </p>
                </div>
                <p className="font-semibold text-emerald-400">
                  + {formatarPreco(Number(item.preco || 0))}
                </p>
              </li>
            ))}
            {vendasDia.map((item) => (
              <li
                key={`venda-${item.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    Entrada · {item.produtoNome} × {item.quantidade}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Produto · {item.profissionalNome || 'Balcão'}
                  </p>
                </div>
                <p className="font-semibold text-emerald-400">
                  + {formatarPreco(Number(item.valorTotal || 0))}
                </p>
              </li>
            ))}
            {movimentosDia.map((item) => (
              <li
                key={`mov-${item.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    {rotuloTipoMovimento(item.tipo)}
                    {item.ficticio ? ' · simulação' : ''}
                  </p>
                  <p className="text-xs text-muted-foreground">{item.descricao}</p>
                </div>
                <div className="flex items-center gap-2">
                  <p
                    className={cn(
                      'font-semibold',
                      item.tipo === 'sangria' ? 'text-rose-400' : 'text-emerald-400',
                    )}
                  >
                    {item.tipo === 'sangria' ? '−' : '+'} {formatarPreco(item.valor)}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Remover movimentação"
                    onClick={() => apagarMovimento(item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {pagamentosDia.length > 0 ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold text-foreground">
            Pagamentos no terminal
          </h3>
          <ul className="mt-3 flex flex-col gap-2">
            {pagamentosDia.map((item) => (
              <li
                key={`pag-${item.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    {item.clienteNome} · {rotuloFormaPagamentoTerminal(item.formaPagamento)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.itensResumo}
                    {item.descontoVoucher > 0
                      ? ` · vale −${formatarPreco(item.descontoVoucher)}`
                      : ''}
                  </p>
                </div>
                <p className="font-semibold text-foreground">
                  {formatarPreco(Number(item.valorCobrado || 0))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
        {aPagarEquipe > 0 || despesas > 0 || movimentosDia.length > 0
          ? `Conferência: comissão ${formatarPreco(aPagarEquipe)} · saídas ${formatarPreco(despesas)} · sobrou ${formatarPreco(sobrou)}.`
          : 'Conferência: use “Simular fictícios” para montar um dia de exemplo.'}
      </div>

      <VendaProdutoDialog
        aberto={vendaAberta}
        barbeariaId={barbeariaId}
        profissionais={profissionais}
        onFechar={() => setVendaAberta(false)}
        onVendido={(mensagem) => {
          setAvisoAcao(mensagem)
          setVendasDia(vendasNoPeriodo(barbeariaId, diaSelecionado, diaSelecionado))
        }}
      />
    </div>
  )
}
