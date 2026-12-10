'use client'

import {
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  HelpCircle,
  Search,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { useUrlPublica } from '@/components/painel/agenda-online'
import { BotoesDivulgacao } from '@/components/painel/botoes-divulgacao'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import type { RotasBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import { ETAPAS_CONFIGURACAO_INICIAL, type ConfiguracaoInicial } from '@/models/configuracao-inicial'
import type { AgendamentoDetalhado, Configuracao, Profissional, Servico } from '@/models/tipos'
import { receitaProdutosNoPeriodo } from '@/utils/estoque'
import {
  dataLocal,
  dataParaDate,
  formatarData,
  formatarDataCurta,
  formatarPreco,
} from '@/utils/tempo'

export type AbaGestaoAgenda = 'desempenho' | 'operacao' | 'financeiro'

export type DestinoInicio =
  | 'agenda'
  | 'clientes'
  | 'financeiro'
  | 'servicos'
  | 'metas'
  | 'comissionamento'
  | 'caixa-do-dia'

type PeriodoPainel = 'hoje' | 'semana' | 'mes'
type PeriodoPrevisao = 'hoje' | 'semana' | '7dias' | '15dias' | 'mes'

const ABAS: { id: AbaGestaoAgenda; rotulo: string }[] = [
  { id: 'desempenho', rotulo: 'Desempenho' },
  { id: 'operacao', rotulo: 'Operação' },
  { id: 'financeiro', rotulo: 'Financeiro' },
]

const PERIODOS: { id: PeriodoPainel; rotulo: string }[] = [
  { id: 'hoje', rotulo: 'Hoje' },
  { id: 'semana', rotulo: 'Semana' },
  { id: 'mes', rotulo: 'Mês' },
]

const PREVISAO_FILTROS: { id: PeriodoPrevisao; rotulo: string }[] = [
  { id: 'hoje', rotulo: 'Hoje' },
  { id: 'semana', rotulo: 'Esta semana' },
  { id: '7dias', rotulo: '7 dias' },
  { id: '15dias', rotulo: '15 dias' },
  { id: 'mes', rotulo: 'Este mês' },
]

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? ''
}

function saudacao(agora = new Date()): string {
  const hora = agora.getHours()
  if (hora < 12) return 'Bom dia'
  if (hora < 18) return 'Boa tarde'
  return 'Boa noite'
}

function limitesPeriodo(periodo: PeriodoPainel | PeriodoPrevisao, agora = new Date()) {
  const hoje = dataLocal(agora)
  if (periodo === 'hoje') return { inicio: hoje, fim: hoje }
  if (periodo === '7dias') {
    const inicio = new Date(agora)
    inicio.setDate(inicio.getDate() - 6)
    return { inicio: dataLocal(inicio), fim: hoje }
  }
  if (periodo === '15dias') {
    const inicio = new Date(agora)
    inicio.setDate(inicio.getDate() - 14)
    return { inicio: dataLocal(inicio), fim: hoje }
  }
  if (periodo === 'semana') {
    const dia = agora.getDay()
    const ateSegunda = dia === 0 ? 6 : dia - 1
    const inicio = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - ateSegunda)
    const fim = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + 6)
    return { inicio: dataLocal(inicio), fim: dataLocal(fim) }
  }
  const inicio = new Date(agora.getFullYear(), agora.getMonth(), 1)
  const fim = new Date(agora.getFullYear(), agora.getMonth() + 1, 0)
  return { inicio: dataLocal(inicio), fim: dataLocal(fim) }
}

function dentroDoPeriodo(data: string, inicio: string, fim: string) {
  return data >= inicio && data <= fim
}

function nomeMes(dataIso: string) {
  const texto = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(dataParaDate(dataIso))
  return texto.replace(/^./, (l) => l.toUpperCase())
}

function Info({ texto }: { texto: string }) {
  return (
    <span title={texto} className="inline-flex">
      <HelpCircle
        className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
        aria-label={texto}
      />
    </span>
  )
}

export function EstadoCompartilharLink({
  link,
  titulo,
  descricao,
}: {
  link: string
  titulo: string
  descricao: string
}) {
  return (
    <section className="rounded-xl border border-dashed border-brand-gold/40 bg-card px-4 py-8 text-center sm:px-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{titulo}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{descricao}</p>
      <p className="mx-auto mt-4 max-w-full truncate text-sm font-medium text-foreground">{link}</p>
      <div className="mt-4 flex flex-col items-center gap-3">
        <BotoesDivulgacao link={link} />
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          Abrir página pública
        </a>
      </div>
    </section>
  )
}

function BotaoCopiar({ link }: { link: string }) {
  const [copiado, setCopiado] = useState(false)
  const [falha, setFalha] = useState('')

  async function copiar() {
    setFalha('')
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 2000)
    } catch {
      setCopiado(false)
      setFalha('Não foi possível copiar. Selecione o endereço e copie manualmente.')
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button type="button" onClick={copiar}>
        {copiado ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        {copiado ? 'Link copiado' : 'Copiar link'}
      </Button>
      <span className="sr-only" role="status">
        {copiado ? 'Link copiado.' : ''}
      </span>
      {falha ? (
        <span className="text-xs text-destructive" role="alert">
          {falha}
        </span>
      ) : null}
    </span>
  )
}

function progressoConfiguracao(config: ConfiguracaoInicial | null) {
  const total = ETAPAS_CONFIGURACAO_INICIAL.length
  if (!config) return { concluidas: 0, total, progresso: 0, etapaAtual: 1 as const }
  const concluidas = config.concluida ? total : Math.max(0, config.etapaAtual - 1)
  return {
    concluidas,
    total,
    progresso: Math.round((concluidas / total) * 100),
    etapaAtual: config.etapaAtual,
  }
}

function CardKpi({
  titulo,
  valor,
  detalhe,
  ajuda,
  acao,
}: {
  titulo: string
  valor: string
  detalhe: string
  ajuda?: string
  acao?: React.ReactNode
}) {
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-1.5">
        <h3 className="text-sm font-medium text-foreground">{titulo}</h3>
        {ajuda ? <Info texto={ajuda} /> : null}
      </div>
      <p className="mt-3 font-heading text-2xl font-bold tracking-tight text-foreground">{valor}</p>
      <p className="mt-1 text-[13px] text-muted-foreground">{detalhe}</p>
      {acao ? <div className="mt-2">{acao}</div> : null}
    </article>
  )
}

function IndicadorMes({
  titulo,
  valor,
  detalhe,
  acao,
}: {
  titulo: string
  valor: string
  detalhe: string
  acao?: { rotulo: string; onClick: () => void }
}) {
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-1.5">
        <h3 className="text-sm font-medium text-foreground">{titulo}</h3>
        <Info texto={titulo} />
      </div>
      <p className="mt-3 font-heading text-2xl font-bold tracking-tight text-foreground">{valor}</p>
      <p className="mt-1 text-[13px] text-muted-foreground">{detalhe}</p>
      {acao ? (
        <button
          type="button"
          onClick={acao.onClick}
          className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-muted-foreground hover:text-brand-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {acao.rotulo}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </article>
  )
}

export function InicioPainel({
  agenda,
  servicos,
  profissionais,
  expediente,
  rotas,
  configInicial,
  mostrarProximosPassos,
  onContinuarConfiguracao,
  aba,
  onAba,
  onAbrirAgenda,
  onIrPara,
  nomeUsuario,
  nomeNegocio,
  barbeariaId = '',
  personalizacao,
  regras,
}: {
  agenda: AgendamentoDetalhado[]
  servicos: Servico[]
  profissionais: Profissional[]
  expediente: Configuracao['expediente']
  rotas: RotasBarbearia
  configInicial: ConfiguracaoInicial | null
  mostrarProximosPassos: boolean
  onContinuarConfiguracao: () => void
  aba: AbaGestaoAgenda
  onAba: (aba: AbaGestaoAgenda) => void
  onAbrirAgenda: () => void
  onIrPara: (destino: DestinoInicio) => void
  nomeUsuario: string
  nomeNegocio: string
  barbeariaId?: string
  personalizacao: React.ReactNode
  regras: React.ReactNode
}) {
  const agora = new Date()
  const hoje = dataLocal(agora)
  const nome = primeiroNome(nomeUsuario)
  const linkAgendar = useUrlPublica(rotas.agendar)
  const progresso = progressoConfiguracao(configInicial)

  const [periodo, setPeriodo] = useState<PeriodoPainel>('hoje')
  const [previsao, setPrevisao] = useState<PeriodoPrevisao>('hoje')
  const [profissionalId, setProfissionalId] = useState('todos')
  const [estoquePronto, setEstoquePronto] = useState(false)

  useEffect(() => {
    setEstoquePronto(true)
  }, [])

  const ativos = useMemo(
    () => profissionais.filter((p) => p.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [profissionais],
  )

  const agendaFiltrada = useMemo(() => {
    if (profissionalId === 'todos') return agenda
    return agenda.filter((item) => item.profissionalId === profissionalId)
  }, [agenda, profissionalId])

  const { inicio, fim } = limitesPeriodo(periodo, agora)
  const doPeriodo = agendaFiltrada.filter(
    (item) => item.status !== 'Cancelado' && dentroDoPeriodo(item.data, inicio, fim),
  )
  const concluidos = doPeriodo.filter((item) => item.status === 'Concluído')
  const agendados = doPeriodo.filter((item) => item.status === 'Agendado')
  const fezServicos = concluidos.reduce((s, i) => s + Number(i.preco || 0), 0)
  const fezProdutos =
    estoquePronto && barbeariaId && profissionalId === 'todos'
      ? receitaProdutosNoPeriodo(barbeariaId, inicio, fim)
      : 0
  const fez = fezServicos + fezProdutos
  const ainda = agendados.reduce((s, i) => s + Number(i.preco || 0), 0)
  const ticket = concluidos.length > 0 ? fezServicos / concluidos.length : 0

  const mesAtual = limitesPeriodo('mes', agora)
  const doMes = agendaFiltrada.filter(
    (item) => item.status !== 'Cancelado' && dentroDoPeriodo(item.data, mesAtual.inicio, mesAtual.fim),
  )
  const concluidosMes = doMes.filter((item) => item.status === 'Concluído')
  const clientesUnicos = new Set(concluidosMes.map((i) => i.telefone)).size
  const gastoCliente =
    clientesUnicos > 0
      ? concluidosMes.reduce((s, i) => s + Number(i.preco || 0), 0) / clientesUnicos
      : null

  const prevLimites = limitesPeriodo(previsao, agora)
  const prevAgenda = agendaFiltrada.filter(
    (item) => item.status !== 'Cancelado' && dentroDoPeriodo(item.data, prevLimites.inicio, prevLimites.fim),
  )
  const prevFez = prevAgenda.filter((i) => i.status === 'Concluído')
  const prevAgendados = prevAgenda.filter((i) => i.status === 'Agendado')
  const valorFez = prevFez.reduce((s, i) => s + Number(i.preco || 0), 0)
  const valorAgendados = prevAgendados.reduce((s, i) => s + Number(i.preco || 0), 0)
  const diaFechaEm = valorFez + valorAgendados
  const horaAtualizacao = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

  const dataTitulo =
    periodo === 'hoje'
      ? formatarData(hoje).replace(/^./, (l) => l.toUpperCase())
      : periodo === 'mes'
        ? nomeMes(mesAtual.inicio)
        : `${formatarDataCurta(inicio)} a ${formatarDataCurta(fim)}`

  const acoesRapidas = [
    { rotulo: 'Novo agendamento', onClick: onAbrirAgenda },
    { rotulo: 'Novo cliente', onClick: () => onIrPara('clientes') },
    { rotulo: 'Lançar no caixa', onClick: () => onIrPara('caixa-do-dia') },
    { rotulo: 'Novo serviço', onClick: () => onIrPara('servicos') },
  ]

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
    onAba(ABAS[proximo].id)
  }

  return (
    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[12.5rem_minmax(0,1fr)] lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-6">
      {/* Fig. 1 — coluna Negócio / Saudação / Ações rápidas */}
      <aside className="w-full max-w-[13.5rem] shrink-0 md:sticky md:top-[84px]">
        <section className="pb-3">
          <p className="text-[12px] text-muted-foreground">Negócio</p>
          <p
            className="mt-1 truncate font-heading text-[15px] font-semibold leading-snug text-foreground"
            title={nomeNegocio}
          >
            {nomeNegocio}
          </p>
        </section>

        <div className="border-t border-border" />

        <section className="py-3">
          <p className="text-[12px] text-muted-foreground">Saudação</p>
          <p className="mt-1 font-heading text-[15px] font-semibold leading-snug text-foreground">
            {saudacao(agora)}
            {nome ? `, ${nome}` : ''}
          </p>
        </section>

        <div className="border-t border-border" />

        <section className="pt-3">
          <p className="text-[12px] text-muted-foreground">Ações rápidas</p>
          <div className="mt-2 flex flex-col gap-2">
            {acoesRapidas.map((acao) => (
              <button
                key={acao.rotulo}
                type="button"
                onClick={acao.onClick}
                className="inline-flex h-9 w-full items-center justify-center rounded-md border border-border bg-card px-3 text-[13px] font-medium text-foreground hover:border-brand-gold/50 hover:text-brand-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {acao.rotulo}
              </button>
            ))}
          </div>
        </section>
      </aside>

      <div className="min-w-0 flex-1 flex flex-col gap-4">
        {mostrarProximosPassos ? (
          <section className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-semibold">Próximos passos</h2>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  A configuração inicial ainda tem etapas pendentes.
                </p>
              </div>
              <Button type="button" onClick={onContinuarConfiguracao}>
                Continuar
              </Button>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-subtle">
              <div className="h-full rounded-full bg-primary" style={{ width: `${progresso.progresso}%` }} />
            </div>
          </section>
        ) : null}

        {/* Fig. 1 — data, período e KPIs */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {dataTitulo}
            </h2>
            <div
              role="radiogroup"
              aria-label="Período"
              className="inline-flex rounded-lg border border-border bg-card p-0.5"
            >
              {PERIODOS.map((item) => {
                const selecionado = periodo === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selecionado}
                    onClick={() => setPeriodo(item.id)}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selecionado
                        ? 'bg-foreground text-background'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {item.rotulo}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <CardKpi
              titulo="Você fez hoje"
              valor={formatarPreco(fez)}
              detalhe={
                concluidos.length === 0 && fezProdutos === 0
                  ? 'Nenhum cliente atendido ainda'
                  : [
                      concluidos.length > 0
                        ? `${concluidos.length} ${concluidos.length === 1 ? 'cliente atendido' : 'clientes atendidos'}`
                        : null,
                      fezProdutos > 0 ? `produtos ${formatarPreco(fezProdutos)}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')
              }
              ajuda="Serviços concluídos + vendas de produtos no período."
            />
            <CardKpi
              titulo="Ainda na agenda"
              valor={formatarPreco(ainda)}
              detalhe={agendados.length === 0 ? 'Ninguém mais hoje' : `${agendados.length} ainda agendados`}
              ajuda="Valor dos horários ainda com status Agendado."
            />
            <CardKpi
              titulo="Ticket médio"
              valor={formatarPreco(ticket)}
              detalhe={
                concluidos.length === 0 ? 'Sem atendimentos concluídos' : 'Média dos concluídos'
              }
              ajuda="Faturamento concluído dividido pelo número de atendimentos."
            />
            <CardKpi
              titulo="Entrou no caixa"
              valor={formatarPreco(fez)}
              detalhe={
                fezProdutos > 0
                  ? `Serviços ${formatarPreco(fezServicos)} + produtos`
                  : 'O mesmo que você fez hoje.'
              }
              ajuda="Entradas de serviços e produtos no período."
              acao={
                <button
                  type="button"
                  onClick={() => onIrPara('caixa-do-dia')}
                  className="text-[13px] font-medium text-brand-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Ver a conta no Caixa
                </button>
              }
            />
          </div>
        </section>

        {/* Fig. 1 — abas Desempenho / Operação / Financeiro */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Visão do início"
            className="flex gap-1 overflow-x-auto border-b border-border"
            onKeyDown={aoTeclarAbas}
          >
            {ABAS.map((item) => {
              const selecionada = aba === item.id
              return (
                <button
                  key={item.id}
                  id={`aba-inicio-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selecionada}
                  aria-controls={`painel-inicio-${item.id}`}
                  tabIndex={selecionada ? 0 : -1}
                  className={cn(
                    'shrink-0 border-b-2 px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selecionada
                      ? 'border-brand-gold text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                  onClick={() => onAba(item.id)}
                >
                  {item.rotulo}
                </button>
              )
            })}
          </div>
          <label className="relative sm:w-56">
            <span className="sr-only">Filtrar profissionais</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <select
              value={profissionalId}
              onChange={(event) => setProfissionalId(event.target.value)}
              className={cn(classeCampo, 'pl-9')}
            >
              <option value="todos">Todos os profissionais</option>
              {ativos.map((pro) => (
                <option key={pro.id} value={pro.id}>
                  {pro.nome}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Fig. 2 + Fig. 3 — Desempenho */}
        <div
          id="painel-inicio-desempenho"
          role="tabpanel"
          aria-labelledby="aba-inicio-desempenho"
          hidden={aba !== 'desempenho'}
          className="flex flex-col gap-4"
        >
          <section className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-semibold text-foreground">
                  Indicadores do mês
                </h2>
                <p className="mt-1 max-w-xl text-[13px] text-muted-foreground">
                  Sem alvo seu, o número compara com a sugestão dos meses anteriores.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => onIrPara('metas')}>
                Editar alvos
              </Button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <IndicadorMes
                titulo="Clientes únicos"
                valor={String(clientesUnicos)}
                detalhe={clientesUnicos === 0 ? 'sem sugestão' : 'no mês'}
                acao={{ rotulo: 'Ver clientes', onClick: () => onIrPara('clientes') }}
              />
              <IndicadorMes
                titulo="Gasto por cliente"
                valor={gastoCliente === null ? '—' : formatarPreco(gastoCliente)}
                detalhe={gastoCliente === null ? 'Escolha o serviço de referência' : 'média no mês'}
                acao={{ rotulo: 'Ver clientes', onClick: () => onIrPara('clientes') }}
              />
              <IndicadorMes
                titulo="Frequência"
                valor="—"
                detalhe={clientesUnicos === 0 ? 'Sem clientes no período' : 'em cálculo'}
                acao={{ rotulo: 'Ver clientes', onClick: () => onIrPara('clientes') }}
              />
              <IndicadorMes
                titulo="Ocupação"
                valor="0%"
                detalhe="sem bloqueios 0%"
                acao={{ rotulo: 'Ver agenda', onClick: onAbrirAgenda }}
              />
              <IndicadorMes
                titulo="Retorno"
                valor="—"
                detalhe={clientesUnicos === 0 ? 'Sem clientes no período' : 'em cálculo'}
                acao={{ rotulo: 'Ver clientes', onClick: () => onIrPara('clientes') }}
              />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <IndicadorMes
                titulo="Recorrência + Avulso"
                valor="—"
                detalhe="Sem avulso no período"
                acao={{ rotulo: 'Ver clientes', onClick: () => onIrPara('clientes') }}
              />
              <IndicadorMes
                titulo="Recorrência + Extra"
                valor="—"
                detalhe="Sem extra no período"
                acao={{ rotulo: 'Ver clientes', onClick: () => onIrPara('clientes') }}
              />
              <IndicadorMes
                titulo="Extras por cliente"
                valor="—"
                detalhe="Sem clientes no período"
                acao={{ rotulo: 'Ver clientes', onClick: () => onIrPara('clientes') }}
              />
              <IndicadorMes
                titulo="Clientes com produto"
                valor="—"
                detalhe="Sem clientes no período"
                acao={{ rotulo: 'Ver clientes', onClick: () => onIrPara('clientes') }}
              />
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
            <section className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-heading text-base font-semibold">Previsão de faturamento</h2>
                  <Info texto="Soma do que já entrou com o que ainda está agendado." />
                </div>
                <div className="text-right">
                  <p className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                    O dia fecha em <Info texto="Concluído + ainda agendado no filtro." />
                  </p>
                  <p className="font-heading text-xl font-bold text-foreground">
                    {formatarPreco(diaFechaEm)}
                  </p>
                </div>
              </div>

              <div
                role="radiogroup"
                aria-label="Filtro da previsão"
                className="mt-4 flex flex-wrap gap-1.5"
              >
                {PREVISAO_FILTROS.map((item) => {
                  const ativo = previsao === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={ativo}
                      onClick={() => setPrevisao(item.id)}
                      className={cn(
                        'rounded-lg border px-3 py-1.5 text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        ativo
                          ? 'border-foreground bg-foreground text-background'
                          : 'border-border bg-card text-foreground hover:border-brand-gold/40',
                      )}
                    >
                      {item.rotulo}
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div>
                  <p className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
                    Você fez <Info texto="Atendimentos concluídos." />
                  </p>
                  <p className="mt-1 font-heading text-lg font-bold">{formatarPreco(valorFez)}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {prevFez.length} {prevFez.length === 1 ? 'atendimento' : 'atendimentos'}
                  </p>
                </div>
                <div>
                  <p className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
                    Em atendimento <Info texto="Horários em andamento." />
                  </p>
                  <p className="mt-1 font-heading text-lg font-bold">{formatarPreco(0)}</p>
                  <p className="text-[12px] text-muted-foreground">0 atendimentos</p>
                </div>
                <div>
                  <p className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
                    Agendados <Info texto="Ainda na agenda." />
                  </p>
                  <p className="mt-1 font-heading text-lg font-bold">{formatarPreco(valorAgendados)}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {prevAgendados.length}{' '}
                    {prevAgendados.length === 1 ? 'atendimento' : 'atendimentos'}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-[12px] text-muted-foreground">Atualizado às {horaAtualizacao}</p>
            </section>

            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="font-heading text-base font-semibold">Meta e projeção do mês</h2>
              <p className="mt-3 text-[13px] text-muted-foreground">
                Sem meta em {nomeMes(hoje).toLowerCase()}.
              </p>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true" />
              <div className="mt-2 flex items-center justify-between text-[12px] text-muted-foreground">
                <span>Projeção atual</span>
                <span>{nomeMes(hoje)}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => onIrPara('metas')}
              >
                Cadastrar metas
              </Button>
            </section>
          </div>

          <section className="rounded-xl border border-border bg-foreground p-4 text-background">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-base font-semibold">Comissões do mês</h2>
              <span className="text-[12px] text-background/60">{nomeMes(hoje)}</span>
            </div>
            <p className="mt-3 text-[13px] text-background/80">
              Nenhuma comissão em {nomeMes(hoje).toLowerCase()} ainda.
            </p>
            <button
              type="button"
              onClick={() => onIrPara('comissionamento')}
              className="mt-4 inline-flex h-8 items-center rounded-lg border border-background/30 px-3 text-[13px] font-semibold text-background hover:bg-background/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              Ver comissões
            </button>
          </section>
        </div>

        <div
          id="painel-inicio-operacao"
          role="tabpanel"
          aria-labelledby="aba-inicio-operacao"
          hidden={aba !== 'operacao'}
          className="flex flex-col gap-4"
        >
          <p className="text-[13px] text-muted-foreground">
            Serviços, profissionais, telefone e endereço que a página pública usa hoje.
          </p>
          {personalizacao}
          <EstadoCompartilharLink
            link={linkAgendar}
            titulo="Link de agendamento"
            descricao="Compartilhe o link público para receber novos horários."
          />
        </div>

        <div
          id="painel-inicio-financeiro"
          role="tabpanel"
          aria-labelledby="aba-inicio-financeiro"
          hidden={aba !== 'financeiro'}
          className="flex flex-col gap-4"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <CardKpi
              titulo="Concluído no mês"
              valor={formatarPreco(
                concluidosMes.reduce((s, i) => s + Number(i.preco || 0), 0),
              )}
              detalhe={`${concluidosMes.length} atendimentos`}
            />
            <CardKpi
              titulo="Serviços ativos"
              valor={String(servicos.filter((s) => s.ativo).length)}
              detalhe="No catálogo público"
            />
            <CardKpi
              titulo="Dias abertos"
              valor={String(
                Object.values(expediente).filter((d) => d.aberto && d.inicio && d.fim).length,
              )}
              detalhe="No expediente"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => onIrPara('caixa-do-dia')}>
              Abrir caixa do dia
            </Button>
            <Button type="button" variant="outline" onClick={() => onIrPara('financeiro')}>
              Ir para Financeiro
            </Button>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-[13px] text-muted-foreground">
              O expediente e a multa de cancelamento são as regras que a agenda aplica.
            </p>
            <div className="mt-4">{regras}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
