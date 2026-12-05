'use client'

import { ChevronDown, Download } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, Profissional } from '@/models/tipos'
import { dataLocal, dataParaDate, formatarDataCurta, formatarPreco } from '@/utils/tempo'

type TipoMov = 'receita' | 'despesa' | 'transferencia'
type SituacaoMov = 'disponivel' | 'a-receber' | 'paga' | 'a-vencer' | 'atrasada'
type FormaMov = 'dinheiro' | 'pix' | 'debito' | 'credito' | 'nao-informada'

type ContaLocal = {
  id?: string
  titulo?: string
  valor: number
  vencimento: string
  status: string
  escopo?: string
  tipo?: string
  categoria?: string
}

type Movimento = {
  id: string
  data: string
  horario?: string
  descricao: string
  tipo: TipoMov
  forma: FormaMov
  categoria: string
  profissionalId: string | null
  profissionalNome: string
  situacao: SituacaoMov
  valor: number
  liquido: number
}

const CHAVE_CONTAS = 'barbergold-contas-negocio'

const FORMAS: { id: FormaMov | 'todas'; rotulo: string }[] = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'dinheiro', rotulo: 'Dinheiro' },
  { id: 'pix', rotulo: 'Pix' },
  { id: 'debito', rotulo: 'Débito' },
  { id: 'credito', rotulo: 'Crédito' },
  { id: 'nao-informada', rotulo: 'Não informada' },
]

const TIPOS: { id: TipoMov | 'todos'; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'receita', rotulo: 'Receita' },
  { id: 'despesa', rotulo: 'Despesa' },
  { id: 'transferencia', rotulo: 'Transferência' },
]

const SITUACOES: { id: SituacaoMov | 'todas'; rotulo: string }[] = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'disponivel', rotulo: 'Disponível' },
  { id: 'a-receber', rotulo: 'A receber' },
  { id: 'paga', rotulo: 'Paga' },
  { id: 'a-vencer', rotulo: 'A vencer' },
  { id: 'atrasada', rotulo: 'Atrasada' },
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

function inicioDoMes(hoje = dataLocal()): string {
  const data = dataParaDate(hoje)
  return dataLocal(new Date(data.getFullYear(), data.getMonth(), 1))
}

function rotuloForma(forma: FormaMov): string {
  return FORMAS.find((item) => item.id === forma)?.rotulo ?? 'Não informada'
}

function rotuloTipo(tipo: TipoMov): string {
  return TIPOS.find((item) => item.id === tipo)?.rotulo ?? tipo
}

function rotuloSituacao(situacao: SituacaoMov): string {
  return SITUACOES.find((item) => item.id === situacao)?.rotulo ?? situacao
}

function statusContaParaSituacao(status: string, vencimento: string, hoje: string): SituacaoMov {
  if (status === 'paga') return 'paga'
  if (vencimento < hoje) return 'atrasada'
  return 'a-vencer'
}

function montarMovimentos(
  agenda: AgendamentoDetalhado[],
  contas: ContaLocal[],
  hoje: string,
): Movimento[] {
  const daAgenda: Movimento[] = agenda
    .filter((item) => item.status === 'Concluído' || item.status === 'Agendado')
    .map((item) => {
      const valor = Number(item.preco || 0)
      const disponivel = item.status === 'Concluído'
      return {
        id: `ag-${item.id}`,
        data: item.data,
        horario: item.horario,
        descricao: `${item.servicoNome} · ${item.clienteNome}`,
        tipo: 'receita' as const,
        forma: 'nao-informada' as const,
        categoria: 'Atendimento',
        profissionalId: item.profissionalId,
        profissionalNome: item.profissionalNome,
        situacao: (disponivel ? 'disponivel' : 'a-receber') as SituacaoMov,
        valor,
        liquido: valor,
      }
    })

  const dasContas: Movimento[] = contas
    .filter((conta) => (conta.escopo ?? 'negocio') === 'negocio')
    .map((conta, indice) => {
      const valor = Number(conta.valor || 0)
      const tipo: TipoMov = conta.tipo === 'receber' ? 'receita' : 'despesa'
      const situacao = statusContaParaSituacao(conta.status, conta.vencimento, hoje)
      return {
        id: `conta-${conta.id ?? indice}`,
        data: conta.vencimento,
        descricao: conta.titulo?.trim() || (tipo === 'receita' ? 'Conta a receber' : 'Conta a pagar'),
        tipo,
        forma: 'nao-informada' as const,
        categoria: conta.categoria?.trim() || 'Outros',
        profissionalId: null,
        profissionalNome: '—',
        situacao,
        valor,
        liquido: valor,
      }
    })

  return [...daAgenda, ...dasContas].sort((a, b) => {
    if (a.data !== b.data) return b.data.localeCompare(a.data)
    return (b.horario ?? '').localeCompare(a.horario ?? '')
  })
}

function MetricCard({
  rotulo,
  valor,
  liquido,
  tom = 'neutro',
}: {
  rotulo: string
  valor: number
  liquido?: number
  tom?: 'neutro' | 'receita' | 'despesa' | 'saldo'
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-xs font-medium text-muted-foreground">{rotulo}</p>
      <p
        className={cn(
          'mt-1 text-lg font-semibold tracking-tight',
          tom === 'receita' && 'text-emerald-700',
          tom === 'despesa' && 'text-red-600',
          tom === 'saldo' && (valor >= 0 ? 'text-foreground' : 'text-red-600'),
          tom === 'neutro' && 'text-foreground',
        )}
      >
        {formatarPreco(valor)}
      </p>
      {liquido !== undefined ? (
        <p className="mt-0.5 text-xs text-muted-foreground">Líquido {formatarPreco(liquido)}</p>
      ) : null}
    </div>
  )
}

export function MovimentacaoNegocio({
  agenda,
  profissionais,
  barbeariaId,
}: {
  agenda: AgendamentoDetalhado[]
  profissionais: Profissional[]
  barbeariaId: string
}) {
  const hoje = dataLocal()
  const chaveContas = chaveStorageDaBarbearia(CHAVE_CONTAS, barbeariaId)

  const [de, setDe] = useState(() => inicioDoMes(hoje))
  const [ate, setAte] = useState(hoje)
  const [tipo, setTipo] = useState<TipoMov | 'todos'>('todos')
  const [forma, setForma] = useState<FormaMov | 'todas'>('todas')
  const [categoria, setCategoria] = useState('todas')
  const [profissionalId, setProfissionalId] = useState('todos')
  const [situacao, setSituacao] = useState<SituacaoMov | 'todas'>('todas')
  const [contas, setContas] = useState<ContaLocal[]>([])
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    setContas(lerJson<ContaLocal[]>(chaveContas, []))
  }, [chaveContas])

  const base = useMemo(() => montarMovimentos(agenda, contas, hoje), [agenda, contas, hoje])

  const categorias = useMemo(() => {
    const set = new Set<string>(['Atendimento'])
    for (const item of base) set.add(item.categoria)
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [base])

  const filtrados = useMemo(() => {
    return base.filter((item) => {
      if (item.data < de || item.data > ate) return false
      if (tipo !== 'todos' && item.tipo !== tipo) return false
      if (forma !== 'todas' && item.forma !== forma) return false
      if (categoria !== 'todas' && item.categoria !== categoria) return false
      if (profissionalId !== 'todos' && item.profissionalId !== profissionalId) return false
      if (situacao !== 'todas' && item.situacao !== situacao) return false
      return true
    })
  }, [base, de, ate, tipo, forma, categoria, profissionalId, situacao])

  const totais = useMemo(() => {
    const receitas = filtrados
      .filter((item) => item.tipo === 'receita')
      .reduce((soma, item) => soma + item.valor, 0)
    const despesas = filtrados
      .filter((item) => item.tipo === 'despesa')
      .reduce((soma, item) => soma + item.valor, 0)
    const transferencias = filtrados
      .filter((item) => item.tipo === 'transferencia')
      .reduce((soma, item) => soma + item.valor, 0)
    const disponivel = filtrados
      .filter((item) => item.tipo === 'receita' && item.situacao === 'disponivel')
      .reduce((soma, item) => soma + item.valor, 0)
    const aReceber = filtrados
      .filter((item) => item.tipo === 'receita' && item.situacao === 'a-receber')
      .reduce((soma, item) => soma + item.valor, 0)
    const receitasLiq = filtrados
      .filter((item) => item.tipo === 'receita')
      .reduce((soma, item) => soma + item.liquido, 0)
    const disponivelLiq = filtrados
      .filter((item) => item.tipo === 'receita' && item.situacao === 'disponivel')
      .reduce((soma, item) => soma + item.liquido, 0)
    const aReceberLiq = filtrados
      .filter((item) => item.tipo === 'receita' && item.situacao === 'a-receber')
      .reduce((soma, item) => soma + item.liquido, 0)

    return {
      movimentado: receitas + despesas,
      movimentadoLiq: receitasLiq + despesas,
      disponivel,
      disponivelLiq,
      aReceber,
      aReceberLiq,
      receitas,
      despesas,
      saldo: receitas - despesas,
      transferencias,
    }
  }, [filtrados])

  const profissionaisAtivos = useMemo(
    () => profissionais.filter((pro) => pro.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [profissionais],
  )

  function exportarCsv() {
    if (filtrados.length === 0) {
      setAviso('Não há movimentações no período com esses filtros para exportar.')
      return
    }

    const cabecalho = [
      'Data',
      'Horário',
      'Descrição',
      'Tipo',
      'Forma',
      'Categoria',
      'Profissional',
      'Situação',
      'Valor (R$)',
      'Líquido (R$)',
    ]

    const linhas = filtrados.map((item) =>
      [
        formatarDataCurta(item.data),
        item.horario ?? '',
        item.descricao,
        rotuloTipo(item.tipo),
        rotuloForma(item.forma),
        item.categoria,
        item.profissionalNome,
        rotuloSituacao(item.situacao),
        item.valor.toFixed(2).replace('.', ','),
        item.liquido.toFixed(2).replace('.', ','),
      ]
        .map((celula) => (/[;"\n\r]/.test(celula) ? `"${celula.replace(/"/g, '""')}"` : celula))
        .join(';'),
    )

    const csv = `\uFEFF${[cabecalho.join(';'), ...linhas].join('\r\n')}`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `movimentacao-${de}-a-${ate}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAviso(`Exportadas ${filtrados.length} movimentações em CSV.`)
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Movimentação
        </p>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
              Movimentação
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tudo o que entrou e saiu no período, com o que já está disponível e o que ainda vai
              cair.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={exportarCsv}>
            <Download className="h-4 w-4" />
            Exportar
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </Button>
        </div>

        {aviso ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm"
          >
            {aviso}
          </p>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <label className="flex flex-col gap-1 text-sm">
            De
            <input
              type="date"
              value={de}
              max={ate}
              onChange={(event) => setDe(event.target.value)}
              className={classeCampo}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Até
            <input
              type="date"
              value={ate}
              min={de}
              onChange={(event) => setAte(event.target.value)}
              className={classeCampo}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Tipo
            <select
              value={tipo}
              onChange={(event) => setTipo(event.target.value as TipoMov | 'todos')}
              className={classeCampo}
            >
              {TIPOS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.rotulo}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Forma
            <select
              value={forma}
              onChange={(event) => setForma(event.target.value as FormaMov | 'todas')}
              className={classeCampo}
            >
              {FORMAS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.rotulo}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Categoria
            <select
              value={categoria}
              onChange={(event) => setCategoria(event.target.value)}
              className={classeCampo}
            >
              <option value="todas">Todas</option>
              {categorias.map((nome) => (
                <option key={nome} value={nome}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Profissional
            <select
              value={profissionalId}
              onChange={(event) => setProfissionalId(event.target.value)}
              className={classeCampo}
            >
              <option value="todos">Todos</option>
              {profissionaisAtivos.map((pro) => (
                <option key={pro.id} value={pro.id}>
                  {pro.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Situação
            <select
              value={situacao}
              onChange={(event) => setSituacao(event.target.value as SituacaoMov | 'todas')}
              className={classeCampo}
            >
              {SITUACOES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.rotulo}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <MetricCard
            rotulo="Movimentado"
            valor={totais.movimentado}
            liquido={totais.movimentadoLiq}
          />
          <MetricCard rotulo="Disponível" valor={totais.disponivel} liquido={totais.disponivelLiq} />
          <MetricCard rotulo="A receber" valor={totais.aReceber} liquido={totais.aReceberLiq} />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <MetricCard rotulo="Receitas" valor={totais.receitas} tom="receita" />
          <MetricCard rotulo="Despesas" valor={totais.despesas} tom="despesa" />
          <MetricCard rotulo="Saldo do filtro" valor={totais.saldo} tom="saldo" />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {totais.transferencias > 0
            ? `Inclui ${formatarPreco(totais.transferencias)} em transferências ou ajustes.`
            : 'Sem transferências nem ajustes'}
        </p>
      </section>

      {filtrados.length === 0 ? (
        <section className="flex min-h-[12rem] items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle px-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">Nada no período com esses filtros.</p>
        </section>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="hidden grid-cols-[7rem_5rem_minmax(0,1.6fr)_6rem_7rem_minmax(0,1fr)_7rem_7rem] gap-2 border-b border-border bg-surface-subtle px-4 py-2 text-xs font-medium text-muted-foreground lg:grid">
            <span>Data</span>
            <span>Hora</span>
            <span>Descrição</span>
            <span>Tipo</span>
            <span>Forma</span>
            <span>Profissional</span>
            <span>Situação</span>
            <span className="text-right">Valor</span>
          </div>
          <ul className="divide-y divide-border">
            {filtrados.map((item) => (
              <li
                key={item.id}
                className="grid gap-1 px-4 py-3 text-sm lg:grid-cols-[7rem_5rem_minmax(0,1.6fr)_6rem_7rem_minmax(0,1fr)_7rem_7rem] lg:items-center lg:gap-2"
              >
                <p className="text-foreground">{formatarDataCurta(item.data)}</p>
                <p className="text-muted-foreground">{item.horario ?? '—'}</p>
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.descricao}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.categoria}</p>
                </div>
                <p className="text-muted-foreground">{rotuloTipo(item.tipo)}</p>
                <p className="text-muted-foreground">{rotuloForma(item.forma)}</p>
                <p className="truncate text-muted-foreground">{item.profissionalNome}</p>
                <p className="text-muted-foreground">{rotuloSituacao(item.situacao)}</p>
                <p
                  className={cn(
                    'text-right font-medium',
                    item.tipo === 'despesa' ? 'text-red-600' : 'text-foreground',
                  )}
                >
                  {item.tipo === 'despesa' ? '−' : ''}
                  {formatarPreco(item.valor)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
