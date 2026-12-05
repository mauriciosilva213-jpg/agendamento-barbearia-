'use client'

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Plus,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import type { AbaGestaoFinanceiro } from '@/components/painel/casca-admin'
import { FinanceiroAbasRapidas } from '@/components/painel/financeiro-abas-rapidas'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

type EscopoConta = 'negocio' | 'pessoal'
type VisaoContas = 'visao-geral' | 'mes' | 'programadas' | 'historico' | 'lancados'
type StatusConta = 'a-vencer' | 'atrasada' | 'paga'
type TipoConta = 'pagar' | 'receber'

type ContaNegocio = {
  id: string
  titulo: string
  valor: number
  vencimento: string
  tipo: TipoConta
  categoria: string
  escopo: EscopoConta
  fixa: boolean
  parcelamento: boolean
  status: StatusConta
  criadoEm: string
}

const CHAVE_CONTAS = 'barbergold-contas-negocio'

const VISOES: { id: VisaoContas; rotulo: string }[] = [
  { id: 'visao-geral', rotulo: 'Visão geral' },
  { id: 'mes', rotulo: 'Mês' },
  { id: 'programadas', rotulo: 'Programadas' },
  { id: 'historico', rotulo: 'Histórico' },
  { id: 'lancados', rotulo: 'Lançados' },
]

const CATEGORIAS = ['Aluguel', 'Fornecedor', 'Salários', 'Impostos', 'Utilidades', 'Outros']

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

function somarDias(dataIso: string, dias: number): string {
  const data = dataParaDate(dataIso)
  data.setDate(data.getDate() + dias)
  return dataLocal(data)
}

function mesAno(dataIso: string): { ano: number; mes: number } {
  const data = dataParaDate(dataIso)
  return { ano: data.getFullYear(), mes: data.getMonth() }
}

function primeiroDiaMes(ano: number, mes: number): string {
  return dataLocal(new Date(ano, mes, 1))
}

function ultimoDiaMes(ano: number, mes: number): string {
  return dataLocal(new Date(ano, mes + 1, 0))
}

function rotuloMes(ano: number, mes: number): string {
  const nome = new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long' })
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} de ${ano}`
}

function rotuloMesCurto(mes: number): string {
  return new Date(2026, mes, 1)
    .toLocaleDateString('pt-BR', { month: 'long' })
    .toLowerCase()
}

function statusAtualizado(conta: ContaNegocio, hoje: string): ContaNegocio {
  if (conta.status === 'paga') return conta
  if (conta.vencimento < hoje) return { ...conta, status: 'atrasada' }
  return { ...conta, status: 'a-vencer' }
}

function diasDoCalendario(ano: number, mes: number): Array<string | null> {
  const primeiro = new Date(ano, mes, 1)
  const totalDias = new Date(ano, mes + 1, 0).getDate()
  const inicioSemana = (primeiro.getDay() + 6) % 7 // segunda = 0
  const celulas: Array<string | null> = Array.from({ length: inicioSemana }, () => null)
  for (let dia = 1; dia <= totalDias; dia += 1) {
    celulas.push(dataLocal(new Date(ano, mes, dia)))
  }
  while (celulas.length % 7 !== 0) celulas.push(null)
  return celulas
}

export function ContasNegocio({
  barbeariaId,
  onAba,
  gestaoEquipeComissao = true,
  onRecursoBloqueado,
}: {
  barbeariaId: string
  onAba?: (aba: AbaGestaoFinanceiro) => void
  gestaoEquipeComissao?: boolean
  onRecursoBloqueado?: () => void
}) {
  const hoje = dataLocal()
  const chave = chaveStorageDaBarbearia(CHAVE_CONTAS, barbeariaId)
  const referencia = mesAno(hoje)

  const [escopo, setEscopo] = useState<EscopoConta>('negocio')
  const [visao, setVisao] = useState<VisaoContas>('visao-geral')
  const [ano, setAno] = useState(referencia.ano)
  const [mes, setMes] = useState(referencia.mes)
  const [contas, setContas] = useState<ContaNegocio[]>([])
  const [formAberto, setFormAberto] = useState(false)
  const [fixFixa, setFormFixa] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [valor, setValor] = useState('')
  const [vencimento, setVencimento] = useState(hoje)
  const [tipo, setTipo] = useState<TipoConta>('pagar')
  const [categoria, setCategoria] = useState(CATEGORIAS[0])
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    const salvas = lerJson<ContaNegocio[]>(chave, []).map((conta) => statusAtualizado(conta, hoje))
    setContas(salvas)
  }, [chave, hoje])

  function persistir(proximas: ContaNegocio[]) {
    const normalizadas = proximas.map((conta) => statusAtualizado(conta, hoje))
    setContas(normalizadas)
    gravarJson(chave, normalizadas)
  }

  const inicioMesAtual = primeiroDiaMes(ano, mes)
  const fimMesAtual = ultimoDiaMes(ano, mes)
  const limite7dias = somarDias(hoje, 7)

  const contasEscopo = useMemo(
    () => contas.filter((conta) => conta.escopo === escopo),
    [contas, escopo],
  )

  const contasDoMes = useMemo(
    () =>
      contasEscopo.filter(
        (conta) => conta.vencimento >= inicioMesAtual && conta.vencimento <= fimMesAtual,
      ),
    [contasEscopo, inicioMesAtual, fimMesAtual],
  )

  const totalMes = contasDoMes.reduce((soma, conta) => soma + conta.valor, 0)
  const atrasadas = contasEscopo.filter((conta) => conta.status === 'atrasada')
  const totalAtraso = atrasadas.reduce((soma, conta) => soma + conta.valor, 0)
  const proximos7 = contasEscopo.filter(
    (conta) =>
      conta.status !== 'paga' &&
      conta.vencimento >= hoje &&
      conta.vencimento <= limite7dias,
  )
  const totalProximos7 = proximos7.reduce((soma, conta) => soma + conta.valor, 0)
  const fixas = contasEscopo.filter((conta) => conta.fixa)
  const totalFixas = fixas.reduce((soma, conta) => soma + conta.valor, 0)
  const parcelamentos = contasEscopo.filter((conta) => conta.parcelamento && conta.status !== 'paga')

  const atencao = [...atrasadas, ...proximos7.filter((c) => c.status === 'a-vencer')].slice(0, 6)

  const porCategoria = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const conta of contasDoMes) {
      mapa.set(conta.categoria, (mapa.get(conta.categoria) ?? 0) + conta.valor)
    }
    return Array.from(mapa.entries())
      .map(([nome, total]) => ({ nome, total }))
      .sort((a, b) => b.total - a.total)
  }, [contasDoMes])

  const diasCalendario = useMemo(() => diasDoCalendario(ano, mes), [ano, mes])
  const statusPorDia = useMemo(() => {
    const mapa = new Map<string, StatusConta>()
    for (const conta of contasDoMes) {
      const atual = mapa.get(conta.vencimento)
      if (conta.status === 'atrasada' || atual === 'atrasada') {
        mapa.set(conta.vencimento, 'atrasada')
      } else if (conta.status === 'a-vencer' || atual === 'a-vencer') {
        mapa.set(conta.vencimento, 'a-vencer')
      } else {
        mapa.set(conta.vencimento, 'paga')
      }
    }
    return mapa
  }, [contasDoMes])

  function mesAnterior() {
    const data = new Date(ano, mes - 1, 1)
    setAno(data.getFullYear())
    setMes(data.getMonth())
  }

  function mesSeguinte() {
    const data = new Date(ano, mes + 1, 1)
    setAno(data.getFullYear())
    setMes(data.getMonth())
  }

  function abrirNovaConta(fixa = false) {
    setFormFixa(fixa)
    setFormAberto(true)
    setTitulo('')
    setValor('')
    setVencimento(hoje)
    setTipo('pagar')
    setCategoria(CATEGORIAS[0])
  }

  function salvarConta() {
    const valorNumero = Number(valor.replace(',', '.'))
    if (!titulo.trim() || !Number.isFinite(valorNumero) || valorNumero <= 0 || !vencimento) {
      setAviso('Preencha título, valor e vencimento válidos.')
      return
    }
    const nova: ContaNegocio = {
      id: `conta-${Date.now()}`,
      titulo: titulo.trim(),
      valor: valorNumero,
      vencimento,
      tipo,
      categoria,
      escopo,
      fixa: formFixa,
      parcelamento: false,
      status: vencimento < hoje ? 'atrasada' : 'a-vencer',
      criadoEm: new Date().toISOString(),
    }
    persistir([...contas, nova])
    setFormAberto(false)
    setAviso(`Conta “${nova.titulo}” cadastrada.`)
  }

  function marcarPaga(id: string) {
    persistir(
      contas.map((conta) => (conta.id === id ? { ...conta, status: 'paga' as const } : conta)),
    )
    setAviso('Conta marcada como paga.')
  }

  function exportarContas() {
    if (contasDoMes.length === 0) {
      setAviso('Não há contas neste mês para exportar.')
      return
    }
    const linhas = [
      ['Titulo', 'Valor', 'Vencimento', 'Tipo', 'Categoria', 'Status', 'Fixa'].join(';'),
      ...contasDoMes.map((conta) =>
        [
          conta.titulo,
          conta.valor.toFixed(2).replace('.', ','),
          conta.vencimento,
          conta.tipo,
          conta.categoria,
          conta.status,
          conta.fixa ? 'sim' : 'nao',
        ].join(';'),
      ),
    ]
    const blob = new Blob([`\uFEFF${linhas.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `contas-${ano}-${String(mes + 1).padStart(2, '0')}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAviso('Planilha de contas exportada.')
  }

  const nomeMes = rotuloMesCurto(mes)
  const tituloEscopo = escopo === 'negocio' ? 'Contas do negócio' : 'Contas da minha vida'
  const subtituloEscopo =
    escopo === 'negocio'
      ? 'Aluguel, fornecedores e cobranças do salão em um só lugar.'
      : 'Contas pessoais separadas do caixa do negócio.'

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Contas
        </p>

        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
              {tituloEscopo}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{subtituloEscopo}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={exportarContas}>
              Exportar
              <ChevronDown className="h-4 w-4" />
            </Button>
            <Button type="button" size="sm" onClick={() => abrirNovaConta(false)}>
              <Plus className="h-4 w-4" />
              Nova conta
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <FinanceiroAbasRapidas
            ativa="contas"
            onAba={onAba}
            gestaoEquipeComissao={gestaoEquipeComissao}
            onRecursoBloqueado={onRecursoBloqueado}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'negocio', rotulo: 'Negócio' },
              { id: 'pessoal', rotulo: 'Minha vida' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setEscopo(item.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                escopo === item.id
                  ? 'bg-foreground text-background'
                  : 'border border-border bg-surface-subtle text-muted-foreground hover:text-foreground',
              )}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        <div
          role="tablist"
          aria-label="Visões de contas"
          className="mt-4 flex gap-1 overflow-x-auto border-b border-border pb-px"
        >
          {VISOES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={visao === item.id}
              onClick={() => setVisao(item.id)}
              className={cn(
                'shrink-0 border-b-2 px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                visao === item.id
                  ? 'border-brand-gold text-brand-gold'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        <p className="mt-3 text-sm text-muted-foreground">
          O mês em resumo, com o que vence, o que atrasou e para onde vai o dinheiro.
        </p>

        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={mesAnterior}
            aria-label="Mês anterior"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface-subtle hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <p className="min-w-[12rem] text-center text-sm font-semibold text-foreground">
            {rotuloMes(ano, mes)}
          </p>
          <button
            type="button"
            onClick={mesSeguinte}
            aria-label="Próximo mês"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface-subtle hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {aviso ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
          >
            {aviso}
          </p>
        ) : null}

        {formAberto ? (
          <div className="mt-4 grid gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm sm:col-span-2 lg:col-span-1">
              Título
              <input
                value={titulo}
                onChange={(event) => setTitulo(event.target.value)}
                className={classeCampo}
                placeholder={formFixa ? 'Ex.: Aluguel' : 'Ex.: Fornecedor de pomada'}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Valor (R$)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={valor}
                onChange={(event) => setValor(event.target.value)}
                className={classeCampo}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Vencimento
              <input
                type="date"
                value={vencimento}
                onChange={(event) => setVencimento(event.target.value)}
                className={classeCampo}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Tipo
              <select
                value={tipo}
                onChange={(event) => setTipo(event.target.value as TipoConta)}
                className={classeCampo}
              >
                <option value="pagar">A pagar</option>
                <option value="receber">A receber</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Categoria
              <select
                value={categoria}
                onChange={(event) => setCategoria(event.target.value)}
                className={classeCampo}
              >
                {CATEGORIAS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap items-end gap-2">
              <Button type="button" onClick={salvarConta}>
                Salvar {formFixa ? 'conta fixa' : 'conta'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setFormAberto(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : null}
      </header>

      {(visao === 'visao-geral' || visao === 'mes') && (
        <>
          <section className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <p className="text-sm text-muted-foreground">Contas de {nomeMes}</p>
              <p className="mt-1 font-heading text-3xl font-bold tracking-tight text-foreground">
                {formatarPreco(totalMes)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Em atraso</p>
              <p className="mt-1 text-xl font-bold text-foreground">{formatarPreco(totalAtraso)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {totalAtraso === 0 ? 'Nada atrasado' : `${atrasadas.length} em atraso`}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Próximos 7 dias</p>
              <p className="mt-1 text-xl font-bold text-foreground">{formatarPreco(totalProximos7)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {totalProximos7 === 0 ? 'Semana livre' : `${proximos7.length} a vencer`}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Contas fixas por mês</p>
              <p className="mt-1 text-xl font-bold text-foreground">{formatarPreco(totalFixas)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {fixas.length === 0 ? 'Nenhuma recorrente' : `${fixas.length} recorrente(s)`}
              </p>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-heading text-sm font-semibold text-foreground">
                O que merece atenção
              </h3>
              {atencao.length === 0 ? (
                <div className="mt-8 flex flex-col items-center justify-center gap-2 py-6 text-center text-sm text-muted-foreground">
                  <Clock3 className="h-5 w-5" aria-hidden="true" />
                  Nada pede atenção em {nomeMes}
                </div>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {atencao.map((conta) => (
                    <li
                      key={conta.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/40 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{conta.titulo}</p>
                        <p className="text-xs text-muted-foreground">
                          {conta.status === 'atrasada' ? 'Atrasada' : 'A vencer'} ·{' '}
                          {dataParaDate(conta.vencimento).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold">{formatarPreco(conta.valor)}</span>
                        <Button type="button" size="xs" variant="outline" onClick={() => marcarPaga(conta.id)}>
                          Pagar
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-heading text-sm font-semibold text-foreground">Próximos 7 dias</h3>
              {proximos7.length === 0 ? (
                <p className="mt-8 py-6 text-center text-sm text-muted-foreground">
                  Nada para pagar ou receber nos próximos 7 dias
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {proximos7.map((conta) => (
                    <li
                      key={conta.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/40 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{conta.titulo}</p>
                        <p className="text-xs text-muted-foreground">
                          {dataParaDate(conta.vencimento).toLocaleDateString('pt-BR')} · {conta.categoria}
                        </p>
                      </div>
                      <span className="font-semibold">{formatarPreco(conta.valor)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold text-foreground">A receber e a pagar</h3>
            {contasDoMes.length < 2 ? (
              <p className="mt-8 py-8 text-center text-sm text-muted-foreground">
                Ainda não há contas suficientes para desenhar a evolução
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border/70 bg-background/40 p-3">
                  <p className="text-xs text-muted-foreground">A pagar</p>
                  <p className="mt-1 text-lg font-bold text-foreground">
                    {formatarPreco(
                      contasDoMes
                        .filter((c) => c.tipo === 'pagar')
                        .reduce((soma, c) => soma + c.valor, 0),
                    )}
                  </p>
                </div>
                <div className="rounded-lg border border-border/70 bg-background/40 p-3">
                  <p className="text-xs text-muted-foreground">A receber</p>
                  <p className="mt-1 text-lg font-bold text-emerald-400">
                    {formatarPreco(
                      contasDoMes
                        .filter((c) => c.tipo === 'receber')
                        .reduce((soma, c) => soma + c.valor, 0),
                    )}
                  </p>
                </div>
              </div>
            )}
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Contas por categoria
              </h3>
              {porCategoria.length === 0 ? (
                <p className="mt-8 py-8 text-center text-sm text-muted-foreground">
                  Sem categorias neste mês
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {porCategoria.map((item) => (
                    <li
                      key={item.nome}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-muted-foreground">{item.nome}</span>
                      <span className="font-semibold text-foreground">
                        {formatarPreco(item.total)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-heading text-sm font-semibold text-foreground">Quando vence</h3>
              <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
                {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((dia, index) => (
                  <span key={`${dia}-${index}`} className="py-1 font-semibold">
                    {dia}
                  </span>
                ))}
                {diasCalendario.map((diaIso, index) => {
                  if (!diaIso) return <span key={`vazio-${index}`} className="py-2" />
                  const diaNum = dataParaDate(diaIso).getDate()
                  const status = statusPorDia.get(diaIso)
                  const ehHoje = diaIso === hoje
                  return (
                    <span
                      key={diaIso}
                      className={cn(
                        'relative rounded-md py-2 text-sm text-foreground',
                        ehHoje && 'ring-1 ring-brand-gold',
                      )}
                    >
                      {diaNum}
                      {status ? (
                        <span
                          className={cn(
                            'absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full',
                            status === 'atrasada' && 'bg-red-500',
                            status === 'a-vencer' && 'bg-sky-400',
                            status === 'paga' && 'bg-emerald-400',
                          )}
                        />
                      ) : null}
                    </span>
                  )
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-sky-400" /> A vencer
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-red-500" /> Atrasada
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-emerald-400" /> Paga
                </span>
              </div>
            </section>
          </div>

          <section className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Contas fixas e parcelamentos
              </h3>
              <button
                type="button"
                onClick={() => setVisao('programadas')}
                className="text-sm font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Ver programadas
              </button>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-border/70 bg-background/40 p-4">
                <p className="text-sm font-semibold text-foreground">Contas fixas</p>
                {fixas.length === 0 ? (
                  <div className="mt-4">
                    <Button type="button" variant="outline" size="sm" onClick={() => abrirNovaConta(true)}>
                      Cadastrar conta fixa
                    </Button>
                  </div>
                ) : (
                  <ul className="mt-3 flex flex-col gap-2">
                    {fixas.map((conta) => (
                      <li key={conta.id} className="flex justify-between gap-2 text-sm">
                        <span className="truncate text-muted-foreground">{conta.titulo}</span>
                        <span className="font-semibold">{formatarPreco(conta.valor)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-lg border border-border/70 bg-background/40 p-4">
                <p className="text-sm font-semibold text-foreground">Parcelamentos</p>
                <p className="mt-4 text-sm text-muted-foreground">
                  {parcelamentos.length === 0
                    ? 'Nenhum parcelamento em aberto'
                    : `${parcelamentos.length} em aberto`}
                </p>
              </div>
            </div>
          </section>
        </>
      )}

      {visao === 'programadas' && (
        <ListaContasVisao
          titulo="Programadas"
          vazio="Nenhuma conta programada neste escopo."
          contas={contasEscopo.filter((conta) => conta.status !== 'paga')}
          onPagar={marcarPaga}
        />
      )}

      {visao === 'historico' && (
        <ListaContasVisao
          titulo="Histórico"
          vazio="Nenhuma conta paga ainda."
          contas={contasEscopo.filter((conta) => conta.status === 'paga')}
        />
      )}

      {visao === 'lancados' && (
        <ListaContasVisao
          titulo="Lançados"
          vazio="Nenhuma conta lançada ainda."
          contas={contasEscopo}
          onPagar={marcarPaga}
        />
      )}
    </div>
  )
}

function ListaContasVisao({
  titulo,
  vazio,
  contas,
  onPagar,
}: {
  titulo: string
  vazio: string
  contas: ContaNegocio[]
  onPagar?: (id: string) => void
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h3 className="font-heading text-sm font-semibold text-foreground">
        {titulo} · {contas.length}
      </h3>
      {contas.length === 0 ? (
        <p className="mt-8 py-8 text-center text-sm text-muted-foreground">{vazio}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {contas.map((conta) => (
            <li
              key={conta.id}
              className="flex flex-col gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-medium text-foreground">{conta.titulo}</p>
                <p className="text-xs text-muted-foreground">
                  {dataParaDate(conta.vencimento).toLocaleDateString('pt-BR')} · {conta.categoria} ·{' '}
                  {conta.status === 'paga'
                    ? 'Paga'
                    : conta.status === 'atrasada'
                      ? 'Atrasada'
                      : 'A vencer'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{formatarPreco(conta.valor)}</span>
                {onPagar && conta.status !== 'paga' ? (
                  <Button type="button" size="xs" variant="outline" onClick={() => onPagar(conta.id)}>
                    Pagar
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
