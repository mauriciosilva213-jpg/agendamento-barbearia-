'use client'

import { ArrowLeft, CalendarDays, ChevronDown, Plus, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import {
  CATEGORIAS_CONTA,
  criarContaNegocio,
  formatarDataBr,
  gravarContasNegocio,
  lerContasNegocio,
  type ContaNegocio,
  type EscopoConta,
} from '@/utils/contas-negocio'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

type AbaDespesa = 'lancamento' | 'tipos'
type CampoPeriodo = 'vencimento' | 'criacao'

function dataBrDeIso(iso: string): string {
  return formatarDataBr(iso)
}

function parseDataCampo(valor: string): string | null {
  const limpo = valor.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) return limpo
  const partes = limpo.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!partes) return null
  const dia = Number(partes[1])
  const mes = Number(partes[2])
  const ano = Number(partes[3])
  const data = new Date(ano, mes - 1, dia)
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
    return null
  }
  return dataLocal(data)
}

export function DespesasContasPagar({
  barbeariaId,
  escopo = 'negocio',
  onVoltar,
  onContasAlteradas,
}: {
  barbeariaId: string
  escopo?: EscopoConta
  onVoltar?: () => void
  onContasAlteradas?: (contas: ContaNegocio[]) => void
}) {
  const hoje = dataLocal()
  const [aba, setAba] = useState<AbaDespesa>('lancamento')
  const [contas, setContas] = useState<ContaNegocio[]>([])
  const [campoPeriodo, setCampoPeriodo] = useState<CampoPeriodo>('vencimento')
  const [dataInicio, setDataInicio] = useState(hoje)
  const [dataFim, setDataFim] = useState(hoje)
  const [filtroInicio, setFiltroInicio] = useState(hoje)
  const [filtroFim, setFiltroFim] = useState(hoje)
  const [maisFiltros, setMaisFiltros] = useState(false)
  const [filtroCategoria, setFiltroCategoria] = useState('todas')
  const [filtroStatus, setFiltroStatus] = useState('todas')
  const [formAberto, setFormAberto] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [valor, setValor] = useState('')
  const [vencimento, setVencimento] = useState(hoje)
  const [categoria, setCategoria] = useState<string>(CATEGORIAS_CONTA[0])
  const [fixa, setFixa] = useState(false)
  const [aviso, setAviso] = useState('')
  const [tiposCustom, setTiposCustom] = useState<string[]>([])
  const [novoTipo, setNovoTipo] = useState('')

  useEffect(() => {
    setContas(lerContasNegocio(barbeariaId))
  }, [barbeariaId])

  function persistir(proximas: ContaNegocio[]) {
    setContas(proximas)
    gravarContasNegocio(barbeariaId, proximas)
    onContasAlteradas?.(proximas)
  }

  const despesasEscopo = useMemo(
    () => contas.filter((conta) => conta.escopo === escopo && conta.tipo === 'pagar'),
    [contas, escopo],
  )

  const despesasFiltradas = useMemo(() => {
    return despesasEscopo.filter((conta) => {
      const referencia =
        campoPeriodo === 'vencimento' ? conta.vencimento : conta.criadoEm.slice(0, 10)
      if (referencia < filtroInicio || referencia > filtroFim) return false
      if (filtroCategoria !== 'todas' && conta.categoria !== filtroCategoria) return false
      if (filtroStatus !== 'todas' && conta.status !== filtroStatus) return false
      return true
    })
  }, [campoPeriodo, despesasEscopo, filtroCategoria, filtroFim, filtroInicio, filtroStatus])

  const tiposDisponiveis = useMemo(() => {
    const base = new Set<string>([...CATEGORIAS_CONTA, ...tiposCustom])
    for (const conta of despesasEscopo) base.add(conta.categoria)
    return Array.from(base).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [despesasEscopo, tiposCustom])

  function pesquisar() {
    const inicio = parseDataCampo(dataInicio) ?? filtroInicio
    const fim = parseDataCampo(dataFim) ?? filtroFim
    if (inicio > fim) {
      setAviso('A data inicial não pode ser maior que a final.')
      return
    }
    setFiltroInicio(inicio)
    setFiltroFim(fim)
    setDataInicio(inicio)
    setDataFim(fim)
    setAviso('')
  }

  function limparFiltros() {
    setCampoPeriodo('vencimento')
    setDataInicio(hoje)
    setDataFim(hoje)
    setFiltroInicio(hoje)
    setFiltroFim(hoje)
    setFiltroCategoria('todas')
    setFiltroStatus('todas')
    setMaisFiltros(false)
    setAviso('')
  }

  function abrirIncluir() {
    setFormAberto(true)
    setTitulo('')
    setValor('')
    setVencimento(hoje)
    setCategoria(tiposDisponiveis[0] ?? CATEGORIAS_CONTA[0])
    setFixa(false)
    setAba('lancamento')
  }

  function salvarDespesa() {
    const valorNumero = Number(valor.replace(',', '.'))
    if (!titulo.trim() || !Number.isFinite(valorNumero) || valorNumero <= 0 || !vencimento) {
      setAviso('Preencha descrição, valor e vencimento válidos.')
      return
    }
    const nova = criarContaNegocio({
      titulo: titulo.trim(),
      valor: valorNumero,
      vencimento,
      tipo: 'pagar',
      categoria,
      escopo,
      fixa,
      parcelamento: false,
    })
    persistir([nova, ...contas])
    setFormAberto(false)
    setFiltroInicio(vencimento < filtroInicio ? vencimento : filtroInicio)
    setFiltroFim(vencimento > filtroFim ? vencimento : filtroFim)
    setDataInicio(vencimento < filtroInicio ? vencimento : filtroInicio)
    setDataFim(vencimento > filtroFim ? vencimento : filtroFim)
    setAviso(`Despesa “${nova.titulo}” incluída.`)
  }

  function renovarDespesas() {
    const base = despesasFiltradas.filter((conta) => conta.fixa && conta.status !== 'paga')
    if (base.length === 0) {
      setAviso('Não há despesas fixas no filtro atual para renovar.')
      return
    }
    const renovadas = base.map((conta) => {
      const venc = dataParaDate(conta.vencimento)
      venc.setMonth(venc.getMonth() + 1)
      return criarContaNegocio({
        titulo: conta.titulo,
        valor: conta.valor,
        vencimento: dataLocal(venc),
        tipo: 'pagar',
        categoria: conta.categoria,
        escopo: conta.escopo,
        fixa: true,
        parcelamento: conta.parcelamento,
      })
    })
    persistir([...renovadas, ...contas])
    setAviso(`${renovadas.length} despesa(s) renovada(s) para o próximo mês.`)
  }

  function exportar() {
    if (despesasFiltradas.length === 0) {
      setAviso('Não há despesas no filtro atual para exportar.')
      return
    }
    const linhas = [
      ['Descricao', 'Valor', 'Vencimento', 'Categoria', 'Status', 'Fixa'].join(';'),
      ...despesasFiltradas.map((conta) =>
        [
          conta.titulo,
          conta.valor.toFixed(2).replace('.', ','),
          dataBrDeIso(conta.vencimento),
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
    link.download = `despesas-${filtroInicio}_${filtroFim}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAviso('Planilha de despesas exportada.')
  }

  function marcarPaga(id: string) {
    persistir(
      contas.map((conta) => (conta.id === id ? { ...conta, status: 'paga' as const } : conta)),
    )
    setAviso('Despesa marcada como paga.')
  }

  function salvarTipo() {
    const nome = novoTipo.trim()
    if (!nome) {
      setAviso('Informe o nome do tipo de despesa.')
      return
    }
    if (tiposDisponiveis.some((item) => item.toLowerCase() === nome.toLowerCase())) {
      setAviso('Esse tipo de despesa já existe.')
      return
    }
    setTiposCustom((atual) => [...atual, nome])
    setNovoTipo('')
    setAviso(`Tipo “${nome}” cadastrado.`)
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {onVoltar ? (
              <button
                type="button"
                onClick={onVoltar}
                className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Voltar para Contas
              </button>
            ) : null}
            <h2 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Despesas/Contas a Pagar
            </h2>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Seções de despesas"
          className="mt-4 flex gap-1 border-b border-border"
        >
          {(
            [
              { id: 'lancamento', rotulo: 'Lançamento de despesas' },
              { id: 'tipos', rotulo: 'Tipos de despesa' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aba === item.id}
              onClick={() => setAba(item.id)}
              className={cn(
                'border-b-2 px-3 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                aba === item.id
                  ? 'border-brand-gold text-brand-gold'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        {aviso ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
          >
            {aviso}
          </p>
        ) : null}
      </header>

      {aba === 'lancamento' ? (
        <>
          <section className="rounded-xl border border-border bg-muted/40 p-3 sm:p-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:flex-wrap xl:items-end">
              <label className="flex min-w-[10rem] flex-col gap-1 text-sm">
                <span className="font-medium text-foreground">Periodo de</span>
                <select
                  value={campoPeriodo}
                  onChange={(event) => setCampoPeriodo(event.target.value as CampoPeriodo)}
                  className={classeCampo}
                >
                  <option value="vencimento">Vencimento</option>
                  <option value="criacao">Lançamento</option>
                </select>
              </label>

              <label className="flex min-w-[9.5rem] flex-col gap-1 text-sm">
                <span className="font-medium text-foreground">entre</span>
                <span className="relative">
                  <input
                    type="date"
                    value={dataInicio}
                    onChange={(event) => setDataInicio(event.target.value)}
                    className={cn(classeCampo, 'pr-9')}
                  />
                  <CalendarDays
                    className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                </span>
              </label>

              <label className="flex min-w-[9.5rem] flex-col gap-1 text-sm">
                <span className="font-medium text-foreground">e</span>
                <span className="relative">
                  <input
                    type="date"
                    value={dataFim}
                    onChange={(event) => setDataFim(event.target.value)}
                    className={cn(classeCampo, 'pr-9')}
                  />
                  <CalendarDays
                    className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" onClick={pesquisar}>
                  Pesquisar
                </Button>
                <Button type="button" variant="secondary" onClick={limparFiltros}>
                  Limpar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMaisFiltros((atual) => !atual)}
                >
                  Mais filtros
                  <ChevronDown
                    className={cn('h-4 w-4 transition-transform', maisFiltros && 'rotate-180')}
                  />
                </Button>
              </div>
            </div>

            {maisFiltros ? (
              <div className="mt-3 grid gap-3 border-t border-border/70 pt-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Tipo de despesa
                  <select
                    value={filtroCategoria}
                    onChange={(event) => setFiltroCategoria(event.target.value)}
                    className={classeCampo}
                  >
                    <option value="todas">Todas</option>
                    {tiposDisponiveis.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Status
                  <select
                    value={filtroStatus}
                    onChange={(event) => setFiltroStatus(event.target.value)}
                    className={classeCampo}
                  >
                    <option value="todas">Todas</option>
                    <option value="a-vencer">A vencer</option>
                    <option value="atrasada">Atrasada</option>
                    <option value="paga">Paga</option>
                  </select>
                </label>
              </div>
            ) : null}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" onClick={abrirIncluir}>
                <Plus className="h-4 w-4" />
                Incluir Despesa
              </Button>
              <Button type="button" variant="secondary" onClick={renovarDespesas}>
                <RefreshCw className="h-4 w-4" />
                Renovar
              </Button>
            </div>
            <Button type="button" variant="secondary" onClick={exportar}>
              Exportar
            </Button>
          </div>

          {formAberto ? (
            <section className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="flex flex-col gap-1 text-sm sm:col-span-2 lg:col-span-1">
                Descrição
                <input
                  value={titulo}
                  onChange={(event) => setTitulo(event.target.value)}
                  className={classeCampo}
                  placeholder="Ex.: Aluguel do salão"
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
                Tipo de despesa
                <select
                  value={categoria}
                  onChange={(event) => setCategoria(event.target.value)}
                  className={classeCampo}
                >
                  {tiposDisponiveis.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={fixa}
                  onChange={(event) => setFixa(event.target.checked)}
                  className="size-4 rounded border-border"
                />
                Conta fixa (renovável)
              </label>
              <div className="flex flex-wrap items-end gap-2">
                <Button type="button" onClick={salvarDespesa}>
                  Salvar despesa
                </Button>
                <Button type="button" variant="outline" onClick={() => setFormAberto(false)}>
                  Cancelar
                </Button>
              </div>
            </section>
          ) : null}

          <section className="min-h-[16rem] rounded-xl border border-border bg-card p-4">
            {despesasFiltradas.length === 0 ? (
              <div className="flex min-h-[14rem] items-center justify-center">
                <p className="text-sm font-medium text-muted-foreground">
                  Nenhum resultado encontrado
                </p>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {despesasFiltradas.map((conta) => (
                  <li
                    key={conta.id}
                    className="flex flex-col gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{conta.titulo}</p>
                      <p className="text-xs text-muted-foreground">
                        Venc. {dataBrDeIso(conta.vencimento)} · {conta.categoria} ·{' '}
                        {conta.status === 'paga'
                          ? 'Paga'
                          : conta.status === 'atrasada'
                            ? 'Atrasada'
                            : 'A vencer'}
                        {conta.fixa ? ' · Fixa' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{formatarPreco(conta.valor)}</span>
                      {conta.status !== 'paga' ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => marcarPaga(conta.id)}
                        >
                          Pagar
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold text-foreground">Tipos de despesa</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize categorias usadas no lançamento de contas a pagar.
          </p>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
              Novo tipo
              <input
                value={novoTipo}
                onChange={(event) => setNovoTipo(event.target.value)}
                className={classeCampo}
                placeholder="Ex.: Marketing"
              />
            </label>
            <Button type="button" onClick={salvarTipo}>
              <Plus className="h-4 w-4" />
              Incluir tipo
            </Button>
          </div>

          <ul className="mt-4 flex flex-col gap-2">
            {tiposDisponiveis.map((item) => (
              <li
                key={item}
                className="rounded-lg border border-border/70 bg-background/40 px-3 py-2 text-sm font-medium text-foreground"
              >
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
