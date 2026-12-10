'use client'

import {
  Ban,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Columns3,
  Copy,
  ExternalLink,
  List,
  Package,
  Plus,
  Search,
  Settings2,
  Share2,
  SlidersHorizontal,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { listarConfirmacoesWhatsappAdmin } from '@/app/acoes'
import { VendaProdutoDialog } from '@/components/painel/venda-produto-dialog'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type {
  AgendamentoDetalhado,
  DiaSemana,
  ExpedienteDia,
  Profissional,
  StatusAgendamento,
} from '@/models/tipos'
import {
  compartilharTexto,
  linkWhatsAppComTexto,
  textoHorariosLivres,
} from '@/utils/divulgacao'
import { montarLinhasHorariosLivres } from '@/utils/horarios-livres-divulgacao'
import {
  dataLocal,
  dataParaDate,
  diaDaSemana,
  horarioDeMinutos,
  minutosDoHorario,
} from '@/utils/tempo'

type VisaoAgenda = 'calendario' | 'lista'
type FiltroStatusUi =
  | 'todos'
  | 'a-confirmar'
  | 'confirmados'
  | 'em-andamento'
  | 'contas'
  | 'concluidos'
  | 'nao-compareceram'
  | 'cancelados'

type DensidadeHora = 'compacta' | 'media' | 'ampla'
type LarguraColuna = 'auto' | 'estreita' | 'larga'

const SLOT_MINUTOS = 15
const GRADE_INICIO_PADRAO = 7 * 60
const GRADE_FIM_PADRAO = 20 * 60

const STATUS_UI: {
  id: FiltroStatusUi
  rotulo: string
  cor: string
  status?: StatusAgendamento | null
}[] = [
  { id: 'todos', rotulo: 'Todos', cor: 'bg-muted-foreground' },
  { id: 'a-confirmar', rotulo: 'A confirmar', cor: 'bg-amber-500', status: null },
  { id: 'confirmados', rotulo: 'Confirmados', cor: 'bg-sky-500', status: 'Agendado' },
  { id: 'em-andamento', rotulo: 'Em andamento', cor: 'bg-cyan-400', status: null },
  { id: 'contas', rotulo: 'Contas para fechar', cor: 'bg-orange-300', status: null },
  { id: 'concluidos', rotulo: 'Concluídos', cor: 'bg-emerald-500', status: 'Concluído' },
  { id: 'nao-compareceram', rotulo: 'Não compareceram', cor: 'bg-violet-500', status: null },
  { id: 'cancelados', rotulo: 'Cancelados', cor: 'bg-rose-500', status: 'Cancelado' },
]

const ALTURA_SLOT: Record<DensidadeHora, number> = {
  compacta: 28,
  media: 40,
  ampla: 52,
}

const LARGURA_COLUNA: Record<LarguraColuna, string> = {
  auto: 'minmax(11rem, 1fr)',
  estreita: '11rem',
  larga: '16rem',
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
}

function somarDiasIso(dataIso: string, dias: number): string {
  const data = dataParaDate(dataIso)
  data.setDate(data.getDate() + dias)
  return dataLocal(data)
}

function rotuloDiaCurto(dataIso: string): string {
  const texto = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(dataParaDate(dataIso))
  return texto.replace('.', '')
}

function statusCorBloco(status: StatusAgendamento): string {
  if (status === 'Concluído') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-100'
  if (status === 'Cancelado') return 'border-rose-500/40 bg-rose-500/15 text-rose-100'
  return 'border-sky-500/40 bg-sky-500/15 text-sky-50'
}

function casaNoFiltroStatus(
  item: AgendamentoDetalhado,
  filtro: FiltroStatusUi,
  confirmadosIds?: Set<string>,
): boolean {
  if (filtro === 'todos') return true
  if (filtro === 'a-confirmar') {
    return item.status === 'Agendado' && !(confirmadosIds?.has(item.id) ?? false)
  }
  if (filtro === 'confirmados') {
    return item.status === 'Agendado' && Boolean(confirmadosIds?.has(item.id))
  }
  const meta = STATUS_UI.find((s) => s.id === filtro)
  if (!meta?.status) return false
  return item.status === meta.status
}

function expedienteDoDia(
  expediente: Record<DiaSemana, ExpedienteDia> | null | undefined,
  dataIso: string,
): ExpedienteDia | null {
  if (!expediente) return null
  return expediente[diaDaSemana(dataIso)] ?? null
}

function minutosNoIntervalo(inicio: number, fim: number, passo = SLOT_MINUTOS): number[] {
  const lista: number[] = []
  for (let m = inicio; m < fim; m += passo) lista.push(m)
  return lista
}

function estaForaDoExpediente(minuto: number, dia: ExpedienteDia | null): boolean {
  if (!dia?.aberto || !dia.inicio || !dia.fim) return true
  const inicio = minutosDoHorario(dia.inicio)
  const fim = minutosDoHorario(dia.fim)
  if (minuto < inicio || minuto >= fim) return true
  if (dia.pausaAtiva !== false && dia.pausaInicio && dia.pausaFim) {
    const pIni = minutosDoHorario(dia.pausaInicio)
    const pFim = minutosDoHorario(dia.pausaFim)
    if (minuto >= pIni && minuto < pFim) return true
  }
  return false
}

const CHAVE_HORARIOS_BLOQUEADOS = 'barbergold-horarios-bloqueados'

function chaveSlot(dataIso: string, profissionalId: string, horario: string): string {
  return `${dataIso}|${profissionalId}|${horario}`
}

export function AgendaPainel({
  agenda,
  profissionais,
  expediente = null,
  linkAgendamento = '',
  buscaInicial = '',
  barbeariaId = '',
  barbeariaSlug = '',
  nomeNegocio = '',
  onConcluir,
  onNovo,
}: {
  agenda: AgendamentoDetalhado[]
  profissionais: Profissional[]
  expediente?: Record<DiaSemana, ExpedienteDia> | null
  linkAgendamento?: string
  buscaInicial?: string
  barbeariaId?: string
  barbeariaSlug?: string
  nomeNegocio?: string
  onConcluir?: (id: string) => void
  onNovo?: (contexto?: { data?: string; horario?: string; profissionalId?: string }) => void
}) {
  const hojeIso = dataLocal()
  const [diaSelecionado, setDiaSelecionado] = useState(hojeIso)
  const [visao, setVisao] = useState<VisaoAgenda>('calendario')
  const [busca, setBusca] = useState(buscaInicial)
  const [profissionaisSelecionados, setProfissionaisSelecionados] = useState<string[]>([])
  const [statusFiltro, setStatusFiltro] = useState<FiltroStatusUi>('todos')
  const [densidade, setDensidade] = useState<DensidadeHora>('media')
  const [larguraColuna, setLarguraColuna] = useState<LarguraColuna>('auto')
  const [linkCopiado, setLinkCopiado] = useState(false)
  const [slotMenu, setSlotMenu] = useState<{
    colunaId: string
    minuto: number
  } | null>(null)
  const [bloqueados, setBloqueados] = useState<string[]>([])
  const [avisoSlot, setAvisoSlot] = useState('')
  const [vendaAberta, setVendaAberta] = useState(false)
  const [vendaProfissionalId, setVendaProfissionalId] = useState<string | undefined>()
  const [confirmadosIds, setConfirmadosIds] = useState<Set<string>>(new Set())
  const menuSlotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!barbeariaSlug) return
    let cancelado = false
    void listarConfirmacoesWhatsappAdmin(barbeariaSlug).then((resultado) => {
      if (cancelado || !resultado.ok) return
      setConfirmadosIds(
        new Set(
          resultado.valor
            .filter((item) => item.status === 'confirmado')
            .map((item) => item.agendamentoId),
        ),
      )
    })
    return () => {
      cancelado = true
    }
  }, [barbeariaSlug, agenda])

  const chaveBloqueios = chaveStorageDaBarbearia(CHAVE_HORARIOS_BLOQUEADOS, barbeariaId)

  useEffect(() => {
    try {
      const bruto = window.localStorage.getItem(chaveBloqueios)
      if (!bruto) {
        setBloqueados([])
        return
      }
      const lista = JSON.parse(bruto) as unknown
      setBloqueados(Array.isArray(lista) ? lista.filter((item) => typeof item === 'string') : [])
    } catch {
      setBloqueados([])
    }
  }, [chaveBloqueios])

  useEffect(() => {
    function fecharFora(event: MouseEvent) {
      if (!menuSlotRef.current) return
      if (!menuSlotRef.current.contains(event.target as Node)) setSlotMenu(null)
    }
    function fecharEsc(event: KeyboardEvent) {
      if (event.key === 'Escape') setSlotMenu(null)
    }
    document.addEventListener('mousedown', fecharFora)
    document.addEventListener('keydown', fecharEsc)
    return () => {
      document.removeEventListener('mousedown', fecharFora)
      document.removeEventListener('keydown', fecharEsc)
    }
  }, [])

  function persistirBloqueios(lista: string[]) {
    setBloqueados(lista)
    try {
      window.localStorage.setItem(chaveBloqueios, JSON.stringify(lista))
    } catch {
      // ignora
    }
  }

  function abrirNovo(horario?: string, profissionalId?: string) {
    setSlotMenu(null)
    onNovo?.({
      data: diaSelecionado,
      horario,
      profissionalId,
    })
  }

  function alternarBloqueioSlot(profissionalId: string, horario: string) {
    const chave = chaveSlot(diaSelecionado, profissionalId, horario)
    const jaBloqueado = bloqueados.includes(chave)
    const proxima = jaBloqueado
      ? bloqueados.filter((item) => item !== chave)
      : [...bloqueados, chave]
    persistirBloqueios(proxima)
    setAvisoSlot(jaBloqueado ? `Horário ${horario} reaberto.` : `Horário ${horario} bloqueado.`)
    setSlotMenu(null)
  }

  useEffect(() => {
    setBusca(buscaInicial)
  }, [buscaInicial])

  const ativos = useMemo(
    () => profissionais.filter((p) => p.ativo),
    [profissionais],
  )

  const idsVisiveis = useMemo(() => {
    if (profissionaisSelecionados.length === 0) {
      return ativos.map((p) => p.id)
    }
    return profissionaisSelecionados
  }, [ativos, profissionaisSelecionados])

  const colunas = useMemo(
    () => ativos.filter((p) => idsVisiveis.includes(p.id)),
    [ativos, idsVisiveis],
  )

  const diaExp = useMemo(
    () => expedienteDoDia(expediente, diaSelecionado),
    [expediente, diaSelecionado],
  )

  const gradeInicio = useMemo(() => {
    if (!diaExp?.aberto || !diaExp.inicio) return GRADE_INICIO_PADRAO
    return Math.min(GRADE_INICIO_PADRAO, minutosDoHorario(diaExp.inicio))
  }, [diaExp])

  const gradeFim = useMemo(() => {
    if (!diaExp?.aberto || !diaExp.fim) return GRADE_FIM_PADRAO
    return Math.max(GRADE_FIM_PADRAO, minutosDoHorario(diaExp.fim))
  }, [diaExp])

  const slots = useMemo(
    () => minutosNoIntervalo(gradeInicio, gradeFim),
    [gradeInicio, gradeFim],
  )

  const alturaSlot = ALTURA_SLOT[densidade]
  const alturaGrade = slots.length * alturaSlot

  const termo = busca.trim().toLowerCase()
  const termoDigitos = termo.replace(/\D/g, '')

  const doDia = useMemo(
    () =>
      agenda.filter((item) => {
        if (item.data !== diaSelecionado) return false
        if (!idsVisiveis.includes(item.profissionalId)) return false
        if (!casaNoFiltroStatus(item, statusFiltro, confirmadosIds)) return false
        if (!termo) return true
        const bateNome = item.clienteNome.toLowerCase().includes(termo)
        const bateTel = termoDigitos ? item.telefone.includes(termoDigitos) : false
        const bateCodigo = item.id.toLowerCase().includes(termo)
        const bateServico = item.servicoNome.toLowerCase().includes(termo)
        return bateNome || bateTel || bateCodigo || bateServico
      }),
    [agenda, diaSelecionado, idsVisiveis, statusFiltro, termo, termoDigitos, confirmadosIds],
  )

  const contagensStatus = useMemo(() => {
    const base = agenda.filter(
      (item) => item.data === diaSelecionado && idsVisiveis.includes(item.profissionalId),
    )
    const agendados = base.filter((i) => i.status === 'Agendado')
    const mapa: Record<FiltroStatusUi, number> = {
      todos: base.length,
      'a-confirmar': agendados.filter((i) => !confirmadosIds.has(i.id)).length,
      confirmados: agendados.filter((i) => confirmadosIds.has(i.id)).length,
      'em-andamento': 0,
      contas: 0,
      concluidos: base.filter((i) => i.status === 'Concluído').length,
      'nao-compareceram': 0,
      cancelados: base.filter((i) => i.status === 'Cancelado').length,
    }
    return mapa
  }, [agenda, diaSelecionado, idsVisiveis, confirmadosIds])

  const proximos30 = useMemo(() => {
    const limite = somarDiasIso(hojeIso, 30)
    return agenda.filter(
      (item) =>
        item.data >= hojeIso &&
        item.data <= limite &&
        item.status !== 'Cancelado',
    ).length
  }, [agenda, hojeIso])

  const bloqueiosNoDia = useMemo(() => {
    const manuais = bloqueados.filter((item) => item.startsWith(`${diaSelecionado}|`)).length
    const expedienteBloqueia =
      !diaExp?.aberto || slots.some((m) => estaForaDoExpediente(m, diaExp)) ? 1 : 0
    return manuais + expedienteBloqueia
  }, [bloqueados, diaExp, diaSelecionado, slots])

  function alternarProfissional(id: string) {
    setProfissionaisSelecionados((atual) => {
      if (atual.includes(id)) {
        const proxima = atual.filter((item) => item !== id)
        return proxima
      }
      return [...atual, id]
    })
  }

  function selecionarSoEu() {
    const primeiro = ativos[0]
    if (!primeiro) {
      setProfissionaisSelecionados([])
      return
    }
    setProfissionaisSelecionados([primeiro.id])
  }

  function selecionarTodos() {
    setProfissionaisSelecionados([])
  }

  async function copiarLink() {
    if (!linkAgendamento) return
    try {
      await navigator.clipboard?.writeText(linkAgendamento)
      setLinkCopiado(true)
      window.setTimeout(() => setLinkCopiado(false), 2000)
    } catch {
      // ignora
    }
  }

  async function divulgarHorariosLivres() {
    if (!linkAgendamento) return
    const linhas = montarLinhasHorariosLivres({
      agenda,
      profissionais,
      expediente,
      aPartirDe: diaSelecionado,
    })
    const texto = textoHorariosLivres({
      nomeNegocio,
      link: linkAgendamento,
      linhas,
    })
    const resultado = await compartilharTexto({
      titulo: nomeNegocio || 'Horários livres',
      texto,
      url: linkAgendamento,
    })
    if (resultado === 'falhou') {
      window.open(linkWhatsAppComTexto(texto), '_blank', 'noopener,noreferrer')
    }
    setLinkCopiado(true)
    setAvisoSlot(
      linhas.length > 0
        ? 'Mensagem com horários livres pronta para divulgar.'
        : 'Sem horários livres próximos — divulgamos o link da agenda.',
    )
    window.setTimeout(() => setLinkCopiado(false), 2500)
  }

  return (
    <div className="flex min-h-[70vh] flex-col gap-3">
      {avisoSlot ? (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
        >
          {avisoSlot}
        </p>
      ) : null}
      <header className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-border bg-card">
              <button
                type="button"
                aria-label="Dia anterior"
                className="inline-flex size-9 items-center justify-center text-muted-foreground hover:text-foreground"
                onClick={() => setDiaSelecionado((d) => somarDiasIso(d, -1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <label className="relative inline-flex min-w-[9.5rem] cursor-pointer items-center justify-center gap-1 px-2 text-sm font-semibold text-foreground">
                <span>{rotuloDiaCurto(diaSelecionado)}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="date"
                  value={diaSelecionado}
                  onChange={(event) => setDiaSelecionado(event.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label="Escolher data"
                />
              </label>
              <button
                type="button"
                aria-label="Próximo dia"
                className="inline-flex size-9 items-center justify-center text-muted-foreground hover:text-foreground"
                onClick={() => setDiaSelecionado((d) => somarDiasIso(d, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Visão da agenda"
              className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={visao === 'calendario'}
                onClick={() => setVisao('calendario')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium',
                  visao === 'calendario'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Calendário
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={visao === 'lista'}
                onClick={() => setVisao('lista')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium',
                  visao === 'lista'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <List className="h-3.5 w-3.5" />
                Lista
              </button>
            </div>

            <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
                placeholder="Nome, telefone ou código"
                className={cn(classeCampo, 'pl-9')}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" className="h-9">
              Próximos atendimentos
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => void divulgarHorariosLivres()}
              disabled={!linkAgendamento}
            >
              <Share2 className="h-3.5 w-3.5" />
              {linkCopiado ? 'Pronto para divulgar' : 'Divulgar horários livres'}
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-9 gap-1.5 rounded-lg px-3 font-bold"
              onClick={() => abrirNovo()}
            >
              <Plus className="size-4" strokeWidth={3} />
              Agendar
            </Button>
          </div>
        </div>
      </header>

      <section
        aria-label="Equipe"
        className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5"
      >
        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Equipe
        </span>
        <button
          type="button"
          onClick={selecionarSoEu}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
            profissionaisSelecionados.length === 1 &&
              profissionaisSelecionados[0] === ativos[0]?.id
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground',
          )}
        >
          Só eu
        </button>
        {ativos.map((prof) => {
          const marcado =
            profissionaisSelecionados.length === 0 ||
            profissionaisSelecionados.includes(prof.id)
          return (
            <button
              key={prof.id}
              type="button"
              onClick={() => alternarProfissional(prof.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                marcado
                  ? 'border-primary/50 bg-primary/10 text-foreground'
                  : 'border-border text-muted-foreground hover:border-primary/40',
              )}
            >
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold text-primary">
                {iniciais(prof.nome)}
              </span>
              {prof.nome}
            </button>
          )
        })}
        <button
          type="button"
          onClick={selecionarTodos}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
            profissionaisSelecionados.length === 0
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground',
          )}
        >
          Todos
        </button>
        {profissionaisSelecionados.length > 0 ? (
          <button
            type="button"
            onClick={selecionarTodos}
            className="text-xs font-medium text-primary hover:underline"
          >
            Limpar
          </button>
        ) : null}
      </section>

      <section
        aria-label="Status e preferências"
        className="flex flex-col gap-3 rounded-xl border border-border bg-card px-3 py-2.5 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_UI.map((status) => {
            const ativo = statusFiltro === status.id
            const qtd = contagensStatus[status.id]
            const desabilitado = status.status === null && status.id !== 'todos'
            return (
              <button
                key={status.id}
                type="button"
                disabled={desabilitado && qtd === 0}
                onClick={() => setStatusFiltro(status.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                  ativo
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-transparent text-muted-foreground hover:bg-surface-subtle hover:text-foreground',
                  desabilitado && qtd === 0 && 'opacity-45',
                )}
              >
                <span className={cn('size-1.5 rounded-full', status.cor)} aria-hidden="true" />
                {status.rotulo} {qtd}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span>
            {contagensStatus.todos} atendimento
            {contagensStatus.todos === 1 ? '' : 's'} no dia · {doDia.length} exibido
            {doDia.length === 1 ? '' : 's'} · {bloqueiosNoDia} bloqueio
            {bloqueiosNoDia === 1 ? '' : 's'}
          </span>
          <div className="flex items-center gap-1">
            <span className="font-semibold text-muted-foreground">Colunas</span>
            <button
              type="button"
              title="Automático"
              onClick={() => setLarguraColuna('auto')}
              className={cn(
                'rounded-md p-1.5',
                larguraColuna === 'auto' ? 'bg-primary/15 text-primary' : 'hover:bg-surface-subtle',
              )}
            >
              <Columns3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Estreita"
              onClick={() => setLarguraColuna('estreita')}
              className={cn(
                'rounded-md p-1.5',
                larguraColuna === 'estreita'
                  ? 'bg-primary/15 text-primary'
                  : 'hover:bg-surface-subtle',
              )}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Larga"
              onClick={() => setLarguraColuna('larga')}
              className={cn(
                'rounded-md p-1.5',
                larguraColuna === 'larga' ? 'bg-primary/15 text-primary' : 'hover:bg-surface-subtle',
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-semibold text-muted-foreground">Tamanho da hora</span>
            {([
              ['compacta', 'h-2'],
              ['media', 'h-3'],
              ['ampla', 'h-4'],
            ] as const).map(([id, classe]) => (
              <button
                key={id}
                type="button"
                title={id}
                onClick={() => setDensidade(id)}
                className={cn(
                  'rounded-md px-1.5 py-1',
                  densidade === id ? 'bg-primary/15 text-primary' : 'hover:bg-surface-subtle',
                )}
              >
                <span className={cn('block w-3 rounded-sm bg-current', classe)} />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 font-medium text-foreground hover:bg-surface-subtle"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Preferências
          </button>
        </div>
      </section>

      {proximos30 === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <p className="text-sm text-muted-foreground">
            Nenhum atendimento nos próximos 30 dias
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {linkAgendamento ? (
              <>
                <Button type="button" variant="outline" size="sm" onClick={copiarLink}>
                  <Copy className="h-3.5 w-3.5" />
                  {linkCopiado ? 'Copiado' : 'Copiar link'}
                </Button>
                <a
                  href={linkAgendamento}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 text-sm font-medium hover:bg-surface-subtle"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir página pública
                </a>
              </>
            ) : null}
            <Button
              type="button"
              size="sm"
              onClick={() => void divulgarHorariosLivres()}
              disabled={!linkAgendamento}
            >
              <Share2 className="h-3.5 w-3.5" />
              Divulgar horários livres
            </Button>
          </div>
        </div>
      ) : null}

      {visao === 'calendario' ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="overflow-x-auto">
            <div
              className="min-w-full"
              style={{
                display: 'grid',
                gridTemplateColumns: `4.5rem repeat(${Math.max(colunas.length, 1)}, ${LARGURA_COLUNA[larguraColuna]})`,
              }}
            >
              <div className="sticky top-0 z-20 border-b border-border bg-card" />
              {(colunas.length > 0 ? colunas : [{ id: 'vazio', nome: 'Sem profissionais', ativo: true }]).map(
                (coluna) => {
                  const qtd = doDia.filter((i) => i.profissionalId === coluna.id).length
                  return (
                    <div
                      key={coluna.id}
                      className="sticky top-0 z-20 border-b border-l border-border bg-card px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                          {iniciais(coluna.nome)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {coluna.nome}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {qtd} agendamento{qtd === 1 ? '' : 's'} · Ocupação 0%
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                },
              )}

              <div className="relative border-r border-border bg-card">
                {slots.map((minuto) => {
                  const horaCheia = minuto % 60 === 0
                  return (
                    <div
                      key={`hora-${minuto}`}
                      style={{ height: alturaSlot }}
                      className={cn(
                        'relative border-b border-border/40 pr-2 text-right text-[11px] text-muted-foreground',
                        horaCheia ? 'font-semibold' : 'text-muted-foreground/70',
                      )}
                    >
                      <span className="absolute top-0 right-2 -translate-y-1/2 bg-card px-0.5">
                        {horaCheia ? horarioDeMinutos(minuto) : ''}
                      </span>
                    </div>
                  )
                })}
              </div>

              {(colunas.length > 0 ? colunas : [{ id: 'vazio', nome: 'Sem profissionais', ativo: true }]).map(
                (coluna) => {
                  const itensColuna = doDia.filter((i) => i.profissionalId === coluna.id)
                  return (
                    <div
                      key={`grade-${coluna.id}`}
                      className="relative border-l border-border"
                      style={{ height: alturaGrade }}
                    >
                      {slots.map((minuto) => {
                        const fora = estaForaDoExpediente(minuto, diaExp)
                        const horario = horarioDeMinutos(minuto)
                        const profissionalId = coluna.id === 'vazio' ? '' : coluna.id
                        const chave = chaveSlot(diaSelecionado, profissionalId || 'vazio', horario)
                        const bloqueadoManual = bloqueados.includes(chave)
                        const menuAberto =
                          slotMenu?.colunaId === coluna.id && slotMenu.minuto === minuto
                        return (
                          <div
                            key={`${coluna.id}-${minuto}`}
                            style={{ height: alturaSlot }}
                            className={cn(
                              'group relative border-b border-border/30',
                              fora || bloqueadoManual
                                ? 'bg-[repeating-linear-gradient(-45deg,transparent,transparent_5px,rgba(120,120,120,0.12)_5px,rgba(120,120,120,0.12)_10px)]'
                                : 'bg-card',
                            )}
                          >
                            {fora ? (
                              minuto % 60 === 0 ? (
                                <span className="pointer-events-none absolute inset-x-2 top-1 truncate text-[10px] text-muted-foreground/70">
                                  Fora do expediente
                                </span>
                              ) : null
                            ) : bloqueadoManual ? (
                              <button
                                type="button"
                                aria-label={`Horário ${horario} bloqueado. Abrir menu`}
                                onClick={() =>
                                  setSlotMenu((atual) =>
                                    atual?.colunaId === coluna.id && atual.minuto === minuto
                                      ? null
                                      : { colunaId: coluna.id, minuto },
                                  )
                                }
                                className="absolute inset-0 z-[5] flex items-center px-2 text-left"
                              >
                                <span className="truncate text-[11px] font-semibold text-muted-foreground">
                                  Bloqueado {horario}
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Agendar ${horario}`}
                                aria-expanded={menuAberto}
                                onClick={() =>
                                  setSlotMenu((atual) =>
                                    atual?.colunaId === coluna.id && atual.minuto === minuto
                                      ? null
                                      : { colunaId: coluna.id, minuto },
                                  )
                                }
                                className={cn(
                                  'absolute inset-x-1 top-0.5 bottom-0.5 z-[5] flex items-center rounded-md border border-dashed px-2 text-left transition',
                                  'border-transparent opacity-0 group-hover:border-sky-400/70 group-hover:opacity-100 group-hover:bg-[repeating-linear-gradient(-45deg,rgba(56,189,248,0.08),rgba(56,189,248,0.08)_4px,rgba(56,189,248,0.16)_4px,rgba(56,189,248,0.16)_8px)]',
                                  menuAberto &&
                                    'border-sky-400/70 opacity-100 bg-[repeating-linear-gradient(-45deg,rgba(56,189,248,0.08),rgba(56,189,248,0.08)_4px,rgba(56,189,248,0.16)_4px,rgba(56,189,248,0.16)_8px)]',
                                )}
                              >
                                <span className="truncate text-[11px] font-semibold text-sky-300">
                                  Agendar {horario}
                                </span>
                              </button>
                            )}

                            {menuAberto ? (
                              <div
                                ref={menuSlotRef}
                                role="menu"
                                aria-label={`Ações para ${horario}`}
                                className="absolute top-[calc(100%-2px)] left-1 z-30 w-[13.5rem] rounded-xl border border-border bg-card p-1.5 shadow-xl"
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  onClick={() => abrirNovo(horario, profissionalId || undefined)}
                                >
                                  <Plus className="size-4 text-brand-gold" aria-hidden="true" />
                                  Novo agendamento
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  onClick={() =>
                                    alternarBloqueioSlot(profissionalId || 'vazio', horario)
                                  }
                                >
                                  <Ban className="size-4 text-muted-foreground" aria-hidden="true" />
                                  {bloqueadoManual
                                    ? 'Abrir horário'
                                    : 'Bloquear ou abrir horário'}
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  onClick={() => {
                                    setVendaProfissionalId(profissionalId || undefined)
                                    setVendaAberta(true)
                                    setSlotMenu(null)
                                  }}
                                >
                                  <Package className="size-4 text-muted-foreground" aria-hidden="true" />
                                  Venda de produtos
                                </button>
                              </div>
                            ) : null}
                          </div>
                        )
                      })}

                      {itensColuna.map((item) => {
                        const inicio = minutosDoHorario(item.horario)
                        const duracao = Math.max(SLOT_MINUTOS, item.duracaoMinutos || SLOT_MINUTOS)
                        const top = ((inicio - gradeInicio) / SLOT_MINUTOS) * alturaSlot
                        const altura = (duracao / SLOT_MINUTOS) * alturaSlot
                        if (inicio < gradeInicio || inicio >= gradeFim) return null
                        return (
                          <article
                            key={item.id}
                            className={cn(
                              'absolute right-1 left-1 z-10 overflow-hidden rounded-md border px-2 py-1 text-left shadow-sm',
                              statusCorBloco(item.status),
                            )}
                            style={{ top, height: Math.max(altura - 2, alturaSlot - 4) }}
                            title={`${item.clienteNome} · ${item.servicoNome}`}
                          >
                            <p className="truncate text-[11px] font-semibold">
                              {item.horario} · {item.clienteNome}
                            </p>
                            <p className="truncate text-[10px] opacity-80">{item.servicoNome}</p>
                            {item.status === 'Agendado' && onConcluir ? (
                              <button
                                type="button"
                                className="mt-0.5 text-[10px] font-semibold underline-offset-2 hover:underline"
                                onClick={() => onConcluir(item.id)}
                              >
                                Concluir
                              </button>
                            ) : null}
                          </article>
                        )
                      })}
                    </div>
                  )
                },
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
          {doDia.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              Nenhum atendimento neste dia com os filtros atuais.
            </p>
          ) : (
            doDia
              .slice()
              .sort((a, b) => a.horario.localeCompare(b.horario))
              .map((item) => (
                <article
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {item.horario} · {item.clienteNome}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.servicoNome} · {item.profissionalNome} · {item.status}
                    </p>
                  </div>
                  {item.status === 'Agendado' && onConcluir ? (
                    <Button type="button" size="sm" variant="outline" onClick={() => onConcluir(item.id)}>
                      Concluir
                    </Button>
                  ) : null}
                </article>
              ))
          )}
        </div>
      )}

      <VendaProdutoDialog
        aberto={vendaAberta}
        barbeariaId={barbeariaId}
        profissionais={profissionais}
        profissionalIdInicial={vendaProfissionalId}
        onFechar={() => setVendaAberta(false)}
        onVendido={(mensagem) => setAvisoSlot(mensagem)}
      />
    </div>
  )
}
