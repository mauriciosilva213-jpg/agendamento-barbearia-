'use client'

import {
  Bell,
  Check,
  Clock3,
  Copy,
  ExternalLink,
  Link2,
  Plus,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'

import {
  avaliarAgendaOnline,
  useUrlPublica,
} from '@/components/painel/agenda-online'
import { BotoesDivulgacao } from '@/components/painel/botoes-divulgacao'
import { Button } from '@/components/ui/button'
import { CartaoQrcodeBalcao } from '@/components/painel/cartao-qrcode-balcao'
import { PortfolioPainel } from '@/components/painel/portfolio-painel'
import { classeCampo } from '@/components/ui-app'
import type { RotasBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, Configuracao, Profissional, Servico } from '@/models/tipos'
import {
  dataLocal,
  dataParaDate,
  formatarDataCurta,
} from '@/utils/tempo'
import {
  agendaOnlineAtiva,
  contarVisitasNoPeriodo,
  definirAgendaOnlineAtiva,
  sincronizarVisitasAgenda,
  type VisitaAgenda,
} from '@/utils/visitas-agenda'

export type AbaAgendaOnline = 'desempenho' | 'personalizacao' | 'links' | 'regras'

const ABAS: { id: AbaAgendaOnline; rotulo: string }[] = [
  { id: 'desempenho', rotulo: 'Desempenho' },
  { id: 'personalizacao', rotulo: 'Personalização' },
  { id: 'links', rotulo: 'Links' },
  { id: 'regras', rotulo: 'Regras' },
]

type PeriodoFiltro = '7' | '30' | '90'
type Granularidade = 'diario' | 'semanal'

function somarDias(dataIso: string, dias: number): string {
  const data = dataParaDate(dataIso)
  data.setDate(data.getDate() + dias)
  return dataLocal(data)
}

function dataCriacao(item: AgendamentoDetalhado): string {
  if (item.criadoEm?.includes('T')) return item.criadoEm.slice(0, 10)
  return item.data
}

function pct(parte: number, total: number): string {
  if (total <= 0) return '0,0%'
  return `${((parte / total) * 100).toFixed(1).replace('.', ',')}%`
}

function BotaoCopiar({ link }: { link: string }) {
  const [copiado, setCopiado] = useState(false)
  const [falha, setFalha] = useState('')

  async function copiar() {
    setFalha('')
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1800)
    } catch {
      setFalha('Não foi possível copiar.')
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <Button type="button" variant="outline" size="sm" onClick={copiar}>
        {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copiado ? 'Copiado' : 'Copiar'}
      </Button>
      {falha ? <span className="text-xs text-red-600">{falha}</span> : null}
    </div>
  )
}

function MetricCard({
  rotulo,
  valor,
  detalhe,
  tom = 'azul',
  spark,
}: {
  rotulo: string
  valor: string
  detalhe: string
  tom?: 'azul' | 'verde' | 'cinza' | 'laranja'
  spark?: number[]
}) {
  const barra =
    tom === 'verde'
      ? 'bg-emerald-500'
      : tom === 'cinza'
        ? 'bg-slate-400'
        : tom === 'laranja'
          ? 'bg-orange-400'
          : 'bg-sky-500'

  return (
    <article className="relative overflow-hidden rounded-xl border border-border bg-card p-4">
      <span className={cn('absolute inset-x-0 top-0 h-0.5', barra)} aria-hidden="true" />
      <h3 className="text-xs font-medium text-muted-foreground">{rotulo}</h3>
      <p className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">{valor}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detalhe}</p>
      {spark && spark.length > 1 ? (
        <svg viewBox="0 0 80 24" className="mt-2 h-6 w-full text-orange-400" aria-hidden="true">
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            points={spark
              .map((v, i) => {
                const max = Math.max(...spark, 1)
                const x = (i / (spark.length - 1)) * 80
                const y = 22 - (v / max) * 18
                return `${x},${y}`
              })
              .join(' ')}
          />
        </svg>
      ) : null}
    </article>
  )
}

function FunilBarra({
  rotulo,
  valor,
  maxBarra,
  basePct,
}: {
  rotulo: string
  valor: number
  maxBarra: number
  basePct: number
}) {
  const largura = maxBarra > 0 ? Math.max((valor / maxBarra) * 100, valor > 0 ? 4 : 0) : 0
  const percentual = basePct > 0 ? pct(valor, basePct) : valor > 0 ? '—' : '0,0%'
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-foreground">{rotulo}</span>
        <span className="font-medium text-foreground">
          {valor} <span className="text-muted-foreground">({percentual})</span>
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-sky-500 transition-[width]"
          style={{ width: `${largura}%` }}
        />
      </div>
    </div>
  )
}

function GraficoVisitas({
  dias,
  visitasPorDia,
  agendamentosPorDia,
}: {
  dias: string[]
  visitasPorDia: number[]
  agendamentosPorDia: number[]
}) {
  const [hover, setHover] = useState<{
    indice: number
    x: number
    y: number
  } | null>(null)
  const max = Math.max(...visitasPorDia, ...agendamentosPorDia, 1)
  const marcadores = [max, Math.ceil(max / 2), 0]
  const passoRotulo = Math.max(1, Math.ceil(dias.length / 10))
  const larguraMin = Math.max(dias.length * 28, 280)
  const diaHover =
    hover && hover.indice >= 0 && hover.indice < dias.length ? hover.indice : null

  return (
    <div className="flex gap-2">
      <div
        className="flex h-44 shrink-0 flex-col justify-between py-0.5 text-right text-[10px] text-muted-foreground"
        aria-hidden="true"
      >
        {marcadores.map((m) => (
          <span key={`y-${m}`}>{m}</span>
        ))}
      </div>

      <div className="min-w-0 flex-1 overflow-x-auto">
        <div
          className="relative h-44"
          style={{ minWidth: larguraMin }}
          onMouseLeave={() => setHover(null)}
        >
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {marcadores.map((m) => (
              <div key={`grid-${m}`} className="border-t border-border" />
            ))}
          </div>

          <div
            className="absolute inset-0 flex items-end gap-0.5 px-0.5 pb-6"
            role="img"
            aria-label="Gráfico de barras de visitas versus agendamentos. Passe o cursor para ver os valores."
          >
            {dias.map((dia, i) => {
              const visitas = visitasPorDia[i] ?? 0
              const agendamentos = agendamentosPorDia[i] ?? 0
              const hVisitas = Math.max((visitas / max) * 100, visitas > 0 ? 4 : 0)
              const hAgend = Math.max((agendamentos / max) * 100, agendamentos > 0 ? 4 : 0)
              const ativo = diaHover === i
              const mostrarRotulo = i % passoRotulo === 0 || i === dias.length - 1

              return (
                <div
                  key={dia}
                  className={cn(
                    'relative flex h-full min-w-0 flex-1 flex-col items-center justify-end rounded-sm transition-colors',
                    ativo && 'bg-muted/70',
                  )}
                  onMouseEnter={(event) => {
                    const area = event.currentTarget.parentElement
                    if (!area) return
                    const rect = area.getBoundingClientRect()
                    setHover({
                      indice: i,
                      x: event.clientX - rect.left,
                      y: event.clientY - rect.top,
                    })
                  }}
                  onMouseMove={(event) => {
                    const area = event.currentTarget.parentElement
                    if (!area) return
                    const rect = area.getBoundingClientRect()
                    setHover({
                      indice: i,
                      x: event.clientX - rect.left,
                      y: event.clientY - rect.top,
                    })
                  }}
                >
                  <div className="flex h-[calc(100%-1.5rem)] w-full items-end justify-center gap-0.5 px-px">
                    <span
                      className="w-[45%] max-w-3 rounded-t-sm bg-sky-300"
                      style={{ height: `${hVisitas}%` }}
                    />
                    <span
                      className="w-[45%] max-w-3 rounded-t-sm bg-sky-700"
                      style={{ height: `${hAgend}%` }}
                    />
                  </div>
                  {mostrarRotulo ? (
                    <span className="absolute inset-x-0 bottom-0 truncate text-center text-[10px] text-muted-foreground">
                      {formatarDataCurta(dia).slice(0, 5)}
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>

          {diaHover !== null && hover ? (
            <div
              role="tooltip"
              className="pointer-events-none absolute z-20 min-w-[7.5rem] rounded-md border border-border bg-card px-2.5 py-1.5 text-left shadow-md"
              style={{
                left: Math.min(Math.max(hover.x + 12, 8), larguraMin - 130),
                top: Math.max(hover.y - 64, 4),
              }}
            >
              <p className="text-[11px] font-semibold text-foreground">
                {formatarDataCurta(dias[diaHover]).slice(0, 5)}
              </p>
              <p className="mt-0.5 text-[11px] text-sky-700">
                Agendamentos : {agendamentosPorDia[diaHover] ?? 0}
              </p>
              <p className="text-[11px] text-sky-400">
                Visitas : {visitasPorDia[diaHover] ?? 0}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export function AgendaOnlinePainel({
  agenda,
  servicos,
  profissionais,
  expediente,
  rotas,
  barbeariaId,
  barbeariaSlug,
  nomeNegocio = '',
  personalizacao,
  regras,
  abaInicial = 'desempenho',
}: {
  agenda: AgendamentoDetalhado[]
  servicos: Servico[]
  profissionais: Profissional[]
  expediente: Configuracao['expediente']
  rotas: RotasBarbearia
  barbeariaId: string
  barbeariaSlug: string
  nomeNegocio?: string
  personalizacao: React.ReactNode
  regras: React.ReactNode
  abaInicial?: AbaAgendaOnline
}) {
  const baseId = useId()
  const disponibilidade = avaliarAgendaOnline({ servicos, profissionais, expediente })
  const linkAgendar = useUrlPublica(rotas.agendar)
  const hoje = dataLocal()

  const [aba, setAba] = useState<AbaAgendaOnline>(abaInicial)
  const [periodo, setPeriodo] = useState<PeriodoFiltro>('30')
  const [canal, setCanal] = useState('todos')
  const [granularidade, setGranularidade] = useState<Granularidade>('diario')
  const [ativa, setAtiva] = useState(true)
  const [visitas, setVisitas] = useState<VisitaAgenda[]>([])
  const [bannerNotif, setBannerNotif] = useState(true)

  useEffect(() => {
    setAtiva(agendaOnlineAtiva(barbeariaId))
    void sincronizarVisitasAgenda(barbeariaId).then(setVisitas)
  }, [barbeariaId])

  const noAr = ativa && disponibilidade.disponivel
  const inicioPeriodo = somarDias(hoje, -(Number(periodo) - 1))

  const reservasPeriodo = useMemo(
    () =>
      agenda.filter((item) => {
        const criacao = dataCriacao(item)
        return criacao >= inicioPeriodo && criacao <= hoje
      }),
    [agenda, inicioPeriodo, hoje],
  )

  const reservasHoje = useMemo(
    () => agenda.filter((item) => dataCriacao(item) === hoje).length,
    [agenda, hoje],
  )

  const reservasSemana = useMemo(() => {
    const inicio = somarDias(hoje, -6)
    return agenda.filter((item) => {
      const criacao = dataCriacao(item)
      return criacao >= inicio && criacao <= hoje
    }).length
  }, [agenda, hoje])

  const reservasMes = reservasPeriodo.length
  const visitasHoje = contarVisitasNoPeriodo(visitas, hoje, hoje)
  const visitasPeriodo = contarVisitasNoPeriodo(visitas, inicioPeriodo, hoje)
  const conversao = visitasPeriodo > 0 ? (reservasMes / visitasPeriodo) * 100 : 0
  const linksAtivos = noAr ? 1 : 0

  const diasSerie = useMemo(() => {
    const lista: string[] = []
    const total = Number(periodo)
    for (let i = total - 1; i >= 0; i -= 1) lista.push(somarDias(hoje, -i))
    return lista
  }, [hoje, periodo])

  const visitasPorDia = useMemo(
    () => diasSerie.map((dia) => contarVisitasNoPeriodo(visitas, dia, dia)),
    [diasSerie, visitas],
  )

  const agendamentosPorDia = useMemo(
    () =>
      diasSerie.map(
        (dia) => agenda.filter((item) => dataCriacao(item) === dia).length,
      ),
    [diasSerie, agenda],
  )

  const topServicos = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const item of reservasPeriodo) {
      mapa.set(item.servicoNome, (mapa.get(item.servicoNome) ?? 0) + 1)
    }
    return Array.from(mapa.entries())
      .map(([nome, qtd]) => ({ nome, qtd }))
      .sort((a, b) => b.qtd - a.qtd)
      .slice(0, 5)
  }, [reservasPeriodo])

  const topBarbeiros = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const item of reservasPeriodo) {
      mapa.set(item.profissionalNome, (mapa.get(item.profissionalNome) ?? 0) + 1)
    }
    return Array.from(mapa.entries())
      .map(([nome, qtd]) => ({ nome, qtd }))
      .sort((a, b) => b.qtd - a.qtd)
      .slice(0, 5)
  }, [reservasPeriodo])

  const horariosPopulares = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const item of reservasPeriodo) {
      mapa.set(item.horario, (mapa.get(item.horario) ?? 0) + 1)
    }
    return Array.from(mapa.entries())
      .map(([horario, qtd]) => ({ horario, qtd }))
      .sort((a, b) => b.qtd - a.qtd)
      .slice(0, 5)
  }, [reservasPeriodo])

  const sparkVisitas = visitasPorDia.slice(-7)

  function alternarAgenda() {
    const proximo = !ativa
    setAtiva(proximo)
    definirAgendaOnlineAtiva(barbeariaId, proximo)
  }

  function novoLink() {
    setAba('links')
  }

  async function ativarNotificacoes() {
    if (!('Notification' in window)) return
    const permissao = await Notification.requestPermission()
    if (permissao === 'granted') {
      setBannerNotif(false)
    }
  }

  function aoTeclarAbas(event: React.KeyboardEvent<HTMLDivElement>) {
    const indice = ABAS.findIndex((item) => item.id === aba)
    if (indice < 0) return
    let proximo = indice
    if (event.key === 'ArrowRight') proximo = (indice + 1) % ABAS.length
    else if (event.key === 'ArrowLeft') proximo = (indice - 1 + ABAS.length) % ABAS.length
    else if (event.key === 'Home') proximo = 0
    else if (event.key === 'End') proximo = ABAS.length - 1
    else return
    event.preventDefault()
    setAba(ABAS[proximo].id)
  }

  const interesse = Math.min(reservasMes, visitasPeriodo > 0 ? visitasPeriodo : reservasMes)
  const maxFunil = Math.max(visitasPeriodo, interesse, reservasMes, 1)
  const baseFunilPct = visitasPeriodo > 0 ? visitasPeriodo : 0

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
              Agenda online
            </h2>

            <div className="mt-2 max-w-md rounded-lg border border-border bg-surface-subtle px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase',
                    noAr
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                      : 'bg-muted text-muted-foreground ring-1 ring-border',
                  )}
                >
                  <span
                    className={cn(
                      'size-1.5 rounded-full',
                      noAr ? 'bg-emerald-500' : 'bg-muted-foreground',
                    )}
                  />
                  {noAr ? 'No ar' : 'Fora do ar'}
                </span>
                <p className="font-heading text-sm font-semibold text-foreground">
                  {noAr ? 'Agenda ativa' : ativa ? 'Cadastro incompleto' : 'Agenda pausada'}
                </p>
              </div>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {noAr
                  ? 'Clientes podem agendar agora pelo seu link'
                  : disponibilidade.disponivel
                    ? 'A agenda está pausada. Ligue o interruptor para voltar ao ar.'
                    : disponibilidade.motivos[0] ??
                      'Ajuste serviços, equipe ou expediente para publicar.'}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-muted-foreground">
                <span>
                  {reservasMes} {reservasMes === 1 ? 'agendamento' : 'agendamentos'} · últimos{' '}
                  {periodo} dias
                </span>
                <span>{linksAtivos} de 1 link ativo</span>
              </div>
            </div>
          </div>

          <div className="ml-auto flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-subtle px-3 py-2 sm:min-w-[14rem]">
              <div>
                <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Agenda online
                </p>
                <p className="text-sm font-medium text-foreground">
                  {ativa ? 'Agenda ativa' : 'Pausada'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={ativa}
                aria-label="Alternar agenda online"
                onClick={alternarAgenda}
                className={cn(
                  'relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  ativa ? 'bg-brand-gold' : 'bg-muted',
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
                    ativa && 'translate-x-5',
                  )}
                />
              </button>
            </div>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <Button type="button" size="sm" onClick={novoLink}>
                <Plus className="h-4 w-4" />
                Novo link
              </Button>
              <a
                href={linkAgendar}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 text-[0.8rem] font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir página
              </a>
            </div>
          </div>
        </div>

        <div className="mt-3 max-w-xl">
          <p className="text-[12px] text-muted-foreground">Link principal</p>
          <div className="mt-2 flex flex-col gap-2">
            <input
              readOnly
              value={linkAgendar}
              className={cn(classeCampo, 'font-mono text-xs')}
              aria-label="Link público de agendamento"
            />
            <BotoesDivulgacao link={linkAgendar} nomeNegocio={nomeNegocio} tamanho="sm" />
          </div>
        </div>
      </header>

      <CartaoQrcodeBalcao nomeNegocio={nomeNegocio} linkAgendar={linkAgendar} />

      <PortfolioPainel barbeariaSlug={barbeariaSlug} servicos={servicos} />

      <div>
        <div
          role="tablist"
          aria-label="Gestão da agenda online"
          className="flex gap-1 overflow-x-auto border-b border-border"
          onKeyDown={aoTeclarAbas}
        >
          {ABAS.map((item) => {
            const selecionada = aba === item.id
            return (
              <button
                key={item.id}
                id={`${baseId}-aba-${item.id}`}
                type="button"
                role="tab"
                aria-selected={selecionada}
                aria-controls={`${baseId}-painel-${item.id}`}
                tabIndex={selecionada ? 0 : -1}
                className={cn(
                  'shrink-0 border-b-2 px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selecionada
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
                onClick={() => setAba(item.id)}
              >
                {item.rotulo}
              </button>
            )
          })}
        </div>

        <div
          id={`${baseId}-painel-desempenho`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-desempenho`}
          hidden={aba !== 'desempenho'}
          className="flex flex-col gap-4 pt-4"
        >
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor={`${baseId}-periodo`}>
              Período
            </label>
            <select
              id={`${baseId}-periodo`}
              value={periodo}
              onChange={(event) => setPeriodo(event.target.value as PeriodoFiltro)}
              className={cn(classeCampo, 'w-auto')}
            >
              <option value="7">7 dias</option>
              <option value="30">30 dias</option>
              <option value="90">90 dias</option>
            </select>
            <label className="sr-only" htmlFor={`${baseId}-canal`}>
              Canal
            </label>
            <select
              id={`${baseId}-canal`}
              value={canal}
              onChange={(event) => setCanal(event.target.value)}
              className={cn(classeCampo, 'w-auto')}
            >
              <option value="todos">Todos os canais</option>
              <option value="link">Link principal</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="instagram">Instagram</option>
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard
              rotulo="Reservas feitas hoje"
              valor={String(reservasHoje)}
              detalhe="Criadas hoje, todos os canais"
              tom="azul"
            />
            <MetricCard
              rotulo="Esta semana"
              valor={String(reservasSemana)}
              detalhe="Últimos 7 dias"
              tom="azul"
            />
            <MetricCard
              rotulo="Este mês"
              valor={String(reservasMes)}
              detalhe={`Últimos ${periodo} dias`}
              tom="verde"
            />
            <MetricCard
              rotulo="Visitas hoje"
              valor={String(visitasHoje)}
              detalhe="Acessos ao link"
              tom="laranja"
              spark={sparkVisitas}
            />
            <MetricCard
              rotulo="Taxa de conversão"
              valor={`${conversao.toFixed(1).replace('.', ',')}%`}
              detalhe={`Últimos ${periodo} dias`}
              tom="cinza"
            />
            <MetricCard
              rotulo="Links ativos"
              valor={String(linksAtivos)}
              detalhe="1 no total"
              tom="azul"
            />
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Funnel de conversão
              </h3>
              <div className="mt-4 flex flex-col gap-3">
                <FunilBarra
                  rotulo="Visitas"
                  valor={visitasPeriodo}
                  maxBarra={maxFunil}
                  basePct={baseFunilPct || (visitasPeriodo > 0 ? visitasPeriodo : 1)}
                />
                <FunilBarra
                  rotulo="Interesse"
                  valor={interesse}
                  maxBarra={maxFunil}
                  basePct={baseFunilPct}
                />
                <FunilBarra
                  rotulo="Agendaram"
                  valor={reservasMes}
                  maxBarra={maxFunil}
                  basePct={baseFunilPct}
                />
              </div>
            </section>
            <section className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Canais (últimos {periodo} dias)
              </h3>
              {reservasMes === 0 ? (
                <p className="mt-8 text-center text-sm text-muted-foreground">
                  Nenhum agendamento ainda.
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-2 text-sm">
                  <li className="flex items-center justify-between rounded-lg bg-surface-subtle px-3 py-2">
                    <span>Link principal</span>
                    <span className="font-medium">{reservasMes}</span>
                  </li>
                  {canal !== 'todos' ? (
                    <li className="text-xs text-muted-foreground">
                      Filtro de canal ainda agrega tudo no link principal nesta conta.
                    </li>
                  ) : null}
                </ul>
              )}
            </section>
          </div>

          <section className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Visitas vs agendamentos (últimos {periodo} dias)
              </h3>
              <select
                value={granularidade}
                onChange={(event) => setGranularidade(event.target.value as Granularidade)}
                className={cn(classeCampo, 'w-auto')}
                aria-label="Granularidade do gráfico"
              >
                <option value="diario">Diário</option>
                <option value="semanal">Semanal</option>
              </select>
            </div>
            <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-sky-300" /> Visitas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-sky-700" /> Agendamentos
              </span>
            </div>
            <div className="mt-3">
              {granularidade === 'diario' ? (
                <GraficoVisitas
                  dias={diasSerie}
                  visitasPorDia={visitasPorDia}
                  agendamentosPorDia={agendamentosPorDia}
                />
              ) : (
                <GraficoVisitas
                  dias={diasSerie.filter((_, i) => i % 7 === 0 || i === diasSerie.length - 1)}
                  visitasPorDia={diasSerie
                    .filter((_, i) => i % 7 === 0 || i === diasSerie.length - 1)
                    .map((dia, idx, arr) => {
                      const fim = arr[idx + 1] ? somarDias(arr[idx + 1], -1) : hoje
                      return contarVisitasNoPeriodo(visitas, dia, fim)
                    })}
                  agendamentosPorDia={diasSerie
                    .filter((_, i) => i % 7 === 0 || i === diasSerie.length - 1)
                    .map((dia, idx, arr) => {
                      const fim = arr[idx + 1] ? somarDias(arr[idx + 1], -1) : hoje
                      return agenda.filter((item) => {
                        const criacao = dataCriacao(item)
                        return criacao >= dia && criacao <= fim
                      }).length
                    })}
                />
              )}
            </div>
          </section>

          {bannerNotif ? (
            <aside className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-2">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">
                  Receba seus agendamentos por notificação. Toda vez que entrar um agendamento novo,
                  você é avisado na hora – mesmo com a aba fechada.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button type="button" size="sm" onClick={ativarNotificacoes}>
                  Ativar notificações
                </Button>
                <button
                  type="button"
                  aria-label="Dispensar aviso de notificações"
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={() => setBannerNotif(false)}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </aside>
          ) : null}

          <div className="grid gap-3 md:grid-cols-3">
            <RankingCard
              titulo="Top serviços"
              icone={<TrendingUp className="h-4 w-4" />}
              vazio={topServicos.length === 0}
              itens={topServicos.map((item) => ({ rotulo: item.nome, valor: String(item.qtd) }))}
            />
            <RankingCard
              titulo="Top barbeiros"
              icone={<Users className="h-4 w-4" />}
              vazio={topBarbeiros.length === 0}
              itens={topBarbeiros.map((item) => ({ rotulo: item.nome, valor: String(item.qtd) }))}
            />
            <RankingCard
              titulo="Horários populares"
              icone={<Clock3 className="h-4 w-4" />}
              vazio={horariosPopulares.length === 0}
              itens={horariosPopulares.map((item) => ({
                rotulo: item.horario,
                valor: String(item.qtd),
              }))}
            />
          </div>

          <section className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <Link2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Performance por link
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <thead className="bg-surface-subtle text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-2 font-medium">
                      Link
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      Visitas
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      Interesse
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      Agendaram
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      Conversão
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-border">
                    <th scope="row" className="px-4 py-3 font-medium text-foreground">
                      Link principal
                    </th>
                    <td className="px-4 py-3">{visitasPeriodo}</td>
                    <td className="px-4 py-3">
                      {Math.min(reservasMes, visitasPeriodo || reservasMes)}
                    </td>
                    <td className="px-4 py-3">{reservasMes}</td>
                    <td className="px-4 py-3">
                      {conversao.toFixed(1).replace('.', ',')}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div
          id={`${baseId}-painel-personalizacao`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-personalizacao`}
          hidden={aba !== 'personalizacao'}
          className="flex flex-col gap-6 pt-4"
        >
          <p className="text-sm text-muted-foreground">
            Serviços, profissionais, telefone e endereço que a página pública usa hoje.
          </p>
          {personalizacao}
        </div>

        <div
          id={`${baseId}-painel-links`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-links`}
          hidden={aba !== 'links'}
          className="pt-4"
        >
          <ListaLinksAgenda rotas={rotas} disponivel={disponibilidade.disponivel} motivos={disponibilidade.motivos} />
        </div>

        <div
          id={`${baseId}-painel-regras`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-regras`}
          hidden={aba !== 'regras'}
          className="flex flex-col gap-6 pt-4"
        >
          <p className="text-sm text-muted-foreground">
            O expediente e a multa de cancelamento são as regras que a agenda aplica.
          </p>
          {regras}
        </div>
      </div>
    </div>
  )
}

function RankingCard({
  titulo,
  icone,
  vazio,
  itens,
}: {
  titulo: string
  icone: React.ReactNode
  vazio: boolean
  itens: { rotulo: string; valor: string }[]
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">{icone}</span>
        <h3 className="font-heading text-sm font-semibold text-foreground">{titulo}</h3>
      </div>
      {vazio ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">Sem dados no período</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {itens.map((item) => (
            <li key={item.rotulo} className="flex items-center justify-between gap-2 text-sm">
              <span className="truncate text-foreground">{item.rotulo}</span>
              <span className="font-medium text-muted-foreground">{item.valor}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ListaLinksAgenda({
  rotas,
  disponivel,
  motivos,
}: {
  rotas: RotasBarbearia
  disponivel: boolean
  motivos: string[]
}) {
  const agendar = useUrlPublica(rotas.agendar)
  const inicio = useUrlPublica(rotas.inicio)
  const consultar = useUrlPublica(rotas.consultar)

  const itens = [
    {
      id: 'agendar',
      rotulo: 'Link principal',
      url: agendar,
      estado: disponivel ? 'Ativo' : 'Indisponível',
      detalhe: disponivel
        ? 'Este é o link público para o cliente marcar um horário.'
        : motivos.join(' '),
    },
    {
      id: 'inicio',
      rotulo: 'Página do negócio',
      url: inicio,
      estado: 'Publicado',
      detalhe: 'Página pública deste negócio.',
    },
    {
      id: 'consultar',
      rotulo: 'Consulta de horário',
      url: consultar,
      estado: 'Publicado',
      detalhe: 'O cliente consulta os horários pelo telefone.',
    },
  ]

  return (
    <ul className="flex flex-col gap-3">
      {itens.map((item) => (
        <li key={item.id} className="rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-heading text-sm font-semibold">{item.rotulo}</h3>
            <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">
              {item.estado}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{item.detalhe}</p>
          <p className="mt-2 break-all font-mono text-xs text-foreground">{item.url}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <BotaoCopiar link={item.url} />
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 text-[0.8rem] font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir
            </a>
          </div>
        </li>
      ))}
    </ul>
  )
}
