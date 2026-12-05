'use client'

import { ChevronRight, FileText, Info } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import type { AbaGestaoFinanceiro } from '@/components/painel/casca-admin'
import { FinanceiroAbasRapidas } from '@/components/painel/financeiro-abas-rapidas'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

type PeriodoAcerto = 'esta-semana' | 'semana-passada' | 'este-mes'

type ValeEquipe = {
  id: string
  profissionalId: string
  profissionalNome: string
  valor: number
  data: string
  criadoEm: string
}

const CHAVE_COMISSAO = 'barbergold-comissao-percentual'
const CHAVE_VALES = 'barbergold-vales-equipe'

function somarDias(dataIso: string, dias: number): string {
  const data = dataParaDate(dataIso)
  data.setDate(data.getDate() + dias)
  return dataLocal(data)
}

function inicioSemana(dataIso: string): string {
  const data = dataParaDate(dataIso)
  const diaSemana = data.getDay()
  const deslocamento = diaSemana === 0 ? -6 : 1 - diaSemana
  data.setDate(data.getDate() + deslocamento)
  return dataLocal(data)
}

function inicioMes(dataIso: string): string {
  const data = dataParaDate(dataIso)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-01`
}

function fimMes(dataIso: string): string {
  const data = dataParaDate(dataIso)
  const ultimo = new Date(data.getFullYear(), data.getMonth() + 1, 0)
  return dataLocal(ultimo)
}

function faixaDoPeriodo(periodo: PeriodoAcerto, hoje = dataLocal()): { inicio: string; fim: string } {
  if (periodo === 'este-mes') {
    return { inicio: inicioMes(hoje), fim: fimMes(hoje) }
  }
  if (periodo === 'semana-passada') {
    const inicio = somarDias(inicioSemana(hoje), -7)
    return { inicio, fim: somarDias(inicio, 6) }
  }
  const inicio = inicioSemana(hoje)
  return { inicio, fim: somarDias(inicio, 6) }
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

function formatarFaixaTotal(inicio: string, fim: string): string {
  const a = dataParaDate(inicio)
  const b = dataParaDate(fim)
  return `${a.getDate()} de ${formatarMesCurto(inicio)}. a ${b.getDate()} de ${formatarMesCurto(fim)}. de ${b.getFullYear()}`
}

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
    // ignora erro de escrita
  }
}

type ResumoProfissional = {
  id: string
  nome: string
  atendimentos: number
  produzido: number
  comissao: number
  vales: number
  aPagar: number
}

export function AcertoEquipe({
  agenda,
  barbeariaId,
  onAba,
}: {
  agenda: AgendamentoDetalhado[]
  barbeariaId: string
  onAba?: (aba: AbaGestaoFinanceiro) => void
}) {
  const hoje = dataLocal()
  const chaveComissao = chaveStorageDaBarbearia(CHAVE_COMISSAO, barbeariaId)
  const chaveVales = chaveStorageDaBarbearia(CHAVE_VALES, barbeariaId)

  const [periodo, setPeriodo] = useState<PeriodoAcerto>('esta-semana')
  const [profissionalId, setProfissionalId] = useState('todos')
  const [percentualComissao, setPercentualComissao] = useState(50)
  const [vales, setVales] = useState<ValeEquipe[]>([])
  const [aviso, setAviso] = useState('')
  const [mostrarPagamentos, setMostrarPagamentos] = useState(false)
  const [valeAberto, setValeAberto] = useState(false)
  const [valeProfissionalId, setValeProfissionalId] = useState('')
  const [valeValor, setValeValor] = useState('50')

  const { inicio, fim } = useMemo(() => faixaDoPeriodo(periodo, hoje), [periodo, hoje])

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(chaveComissao)
      if (salvo !== null) {
        const numero = Number(salvo)
        if (Number.isFinite(numero)) setPercentualComissao(Math.max(0, Math.min(100, numero)))
      }
    } catch {
      // ignora
    }
    setVales(lerJson<ValeEquipe[]>(chaveVales, []))
  }, [chaveComissao, chaveVales])

  const concluidosPeriodo = useMemo(
    () =>
      agenda.filter(
        (item) =>
          item.status === 'Concluído' && item.data >= inicio && item.data <= fim,
      ),
    [agenda, inicio, fim],
  )

  const profissionaisOpcoes = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const item of concluidosPeriodo) {
      if (item.profissionalId) mapa.set(item.profissionalId, item.profissionalNome)
    }
    return Array.from(mapa.entries())
      .map(([id, nome]) => ({ id, nome }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [concluidosPeriodo])

  const valesNoPeriodo = useMemo(
    () => vales.filter((vale) => vale.data >= inicio && vale.data <= fim),
    [vales, inicio, fim],
  )

  const resumos = useMemo(() => {
    const mapa = new Map<string, ResumoProfissional>()
    const taxa = percentualComissao / 100

    for (const item of concluidosPeriodo) {
      if (profissionalId !== 'todos' && item.profissionalId !== profissionalId) continue
      const atual = mapa.get(item.profissionalId) ?? {
        id: item.profissionalId,
        nome: item.profissionalNome,
        atendimentos: 0,
        produzido: 0,
        comissao: 0,
        vales: 0,
        aPagar: 0,
      }
      const preco = Number(item.preco || 0)
      atual.atendimentos += 1
      atual.produzido += preco
      atual.comissao += preco * taxa
      mapa.set(item.profissionalId, atual)
    }

    for (const vale of valesNoPeriodo) {
      if (profissionalId !== 'todos' && vale.profissionalId !== profissionalId) continue
      const atual = mapa.get(vale.profissionalId) ?? {
        id: vale.profissionalId,
        nome: vale.profissionalNome,
        atendimentos: 0,
        produzido: 0,
        comissao: 0,
        vales: 0,
        aPagar: 0,
      }
      atual.vales += vale.valor
      mapa.set(vale.profissionalId, atual)
    }

    return Array.from(mapa.values())
      .map((item) => ({
        ...item,
        aPagar: Math.max(0, item.comissao - item.vales),
      }))
      .sort((a, b) => b.aPagar - a.aPagar || a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [concluidosPeriodo, valesNoPeriodo, percentualComissao, profissionalId])

  const totalComissoes = resumos.reduce((soma, item) => soma + item.comissao, 0)
  const totalGorjetas = 0
  const totalBonus = 0
  const totalVales = resumos.reduce((soma, item) => soma + item.vales, 0)
  const totalAPagar = Math.max(0, totalComissoes + totalGorjetas + totalBonus - totalVales)
  const totalProduzido = resumos.reduce((soma, item) => soma + item.produzido, 0)

  function salvarPercentual(valor: number) {
    setPercentualComissao(valor)
    try {
      window.localStorage.setItem(chaveComissao, String(valor))
    } catch {
      // ignora
    }
  }

  function abrirFormVale() {
    if (profissionaisOpcoes.length === 0) {
      setAviso('Não há profissional com movimento neste período para lançar vale.')
      return
    }
    const sugerido =
      profissionalId !== 'todos' ? profissionalId : profissionaisOpcoes[0]?.id ?? ''
    setValeProfissionalId(sugerido)
    setValeValor('50')
    setValeAberto(true)
  }

  function confirmarVale() {
    const alvo = profissionaisOpcoes.find((item) => item.id === valeProfissionalId)
    if (!alvo) {
      setAviso('Escolha um profissional para o vale.')
      return
    }
    const valor = Number(valeValor.replace(',', '.'))
    if (!Number.isFinite(valor) || valor <= 0) {
      setAviso('Informe um valor válido para o vale.')
      return
    }

    const novo: ValeEquipe = {
      id: `vale-${Date.now()}`,
      profissionalId: alvo.id,
      profissionalNome: alvo.nome,
      valor,
      data: hoje < inicio ? inicio : hoje > fim ? fim : hoje,
      criadoEm: new Date().toISOString(),
    }
    const proximos = [...vales, novo]
    setVales(proximos)
    gravarJson(chaveVales, proximos)
    setValeAberto(false)
    setAviso(`Vale de ${formatarPreco(valor)} lançado para ${alvo.nome}.`)
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Acerto da equipe
          </p>
          <p className="text-xs text-muted-foreground">{formatarFaixaCabecalho(inicio, fim)}</p>
        </div>

        <div className="mt-3 min-w-0">
          <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
            Comissões da equipe
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Quanto pagar a cada profissional no período.
          </p>
        </div>

        <div className="mt-4">
          <FinanceiroAbasRapidas ativa="acerto-equipe" onAba={onAba} />
        </div>
      </header>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">
            Período
            <select
              value={periodo}
              onChange={(event) => setPeriodo(event.target.value as PeriodoAcerto)}
              className={classeCampo}
              aria-label="Período do acerto"
            >
              <option value="esta-semana">Esta semana</option>
              <option value="semana-passada">Semana passada</option>
              <option value="este-mes">Este mês</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Profissionais
            <select
              value={profissionalId}
              onChange={(event) => setProfissionalId(event.target.value)}
              className={classeCampo}
              aria-label="Filtrar profissional"
            >
              <option value="todos">Todos os profissionais</option>
              {profissionaisOpcoes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            % de comissão
            <select
              value={percentualComissao}
              onChange={(event) => salvarPercentual(Number(event.target.value))}
              className={classeCampo}
              aria-label="Percentual de comissão"
            >
              {[0, 30, 40, 50, 60, 70].map((valor) => (
                <option key={valor} value={valor}>
                  {valor}%
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <p className="text-sm text-muted-foreground">
              Total a pagar · {formatarFaixaTotal(inicio, fim)}
            </p>
            <p className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {formatarPreco(totalAPagar)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {resumos.length === 0
                ? 'Sem movimento neste período'
                : `${formatarPreco(totalProduzido)} produzidos · ${percentualComissao}% de comissão`}
            </p>
            <button
              type="button"
              onClick={() => setMostrarPagamentos((atual) => !atual)}
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Pagamentos feitos
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            {mostrarPagamentos ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {totalVales > 0
                  ? `${formatarPreco(totalVales)} em vales já descontados neste período.`
                  : 'Nenhum pagamento ou vale registrado neste período.'}
              </p>
            ) : null}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-border/70 bg-background/40 p-3">
              <dt className="text-xs text-muted-foreground">Comissões</dt>
              <dd className="mt-1 font-semibold text-foreground">{formatarPreco(totalComissoes)}</dd>
            </div>
            <div className="rounded-lg border border-border/70 bg-background/40 p-3">
              <dt className="text-xs text-muted-foreground">Gorjetas</dt>
              <dd className="mt-1 font-semibold text-foreground">{formatarPreco(totalGorjetas)}</dd>
            </div>
            <div className="rounded-lg border border-border/70 bg-background/40 p-3">
              <dt className="text-xs text-muted-foreground">Bônus e ajustes</dt>
              <dd className="mt-1 font-semibold text-foreground">{formatarPreco(totalBonus)}</dd>
            </div>
            <div className="rounded-lg border border-border/70 bg-background/40 p-3">
              <dt className="text-xs text-muted-foreground">Vales</dt>
              <dd className="mt-1 font-semibold text-foreground">{formatarPreco(totalVales)}</dd>
            </div>
          </dl>
        </div>

        <p className="mt-4 inline-flex items-start gap-1.5 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Taxa da maquininha não entra na comissão. O % acima vale para o acerto até o
          Comissionamento por profissional ficar pronto.
        </p>

        {aviso ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
          >
            {aviso}
          </p>
        ) : null}
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-sm font-semibold text-foreground">
            Profissionais {resumos.length}
          </h3>
          <button
            type="button"
            onClick={abrirFormVale}
            className="text-sm font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Lançar vale
          </button>
        </div>

        {valeAberto ? (
          <div className="mt-4 grid gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_auto_auto]">
            <label className="flex flex-col gap-1 text-sm">
              Profissional
              <select
                value={valeProfissionalId}
                onChange={(event) => setValeProfissionalId(event.target.value)}
                className={classeCampo}
              >
                {profissionaisOpcoes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Valor (R$)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={valeValor}
                onChange={(event) => setValeValor(event.target.value)}
                className={classeCampo}
              />
            </label>
            <button
              type="button"
              onClick={confirmarVale}
              className="inline-flex h-9 items-center justify-center self-end rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-brand-gold-metallic"
            >
              Salvar vale
            </button>
            <button
              type="button"
              onClick={() => setValeAberto(false)}
              className="inline-flex h-9 items-center justify-center self-end rounded-lg border border-border px-3 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Cancelar
            </button>
          </div>
        ) : null}

        {resumos.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center px-4 py-8 text-center">
            <p className="font-heading text-lg font-bold text-foreground">
              Sem profissionais no período
            </p>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Ninguém da equipe atendeu ou vendeu nesse período.
            </p>
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {resumos.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border border-border/70 bg-background/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{item.nome}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.atendimentos}{' '}
                    {item.atendimentos === 1 ? 'atendimento' : 'atendimentos'} · produzido{' '}
                    {formatarPreco(item.produzido)}
                    {item.vales > 0 ? ` · vales ${formatarPreco(item.vales)}` : ''}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-muted-foreground">A pagar</p>
                  <p className="font-heading text-lg font-bold text-foreground">
                    {formatarPreco(item.aPagar)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Comissão {formatarPreco(item.comissao)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
          Conferência: sem pendências
        </span>
        <button
          type="button"
          onClick={() =>
            setAviso(
              resumos.length === 0
                ? 'Nada para conferir neste período.'
                : `${resumos.length} profissional(is) · total a pagar ${formatarPreco(totalAPagar)}.`,
            )
          }
          className="inline-flex items-center gap-1 font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Abrir
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
