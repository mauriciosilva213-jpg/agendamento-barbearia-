'use client'

import {
  ArrowLeft,
  BadgePercent,
  BarChart3,
  Bell,
  Boxes,
  CalendarDays,
  Hourglass,
  Check,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  Crown,
  ExternalLink,
  Gift,
  Globe,
  Handshake,
  IdCard,
  LayoutDashboard,
  Lock,
  LockOpen,
  Megaphone,
  MessageCircle,
  MonitorSmartphone,
  MoreVertical,
  PackageOpen,
  PanelLeft,
  PanelLeftClose,
  Percent,
  Plug,
  Search,
  Store,
  Tags,
  Ticket,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type ComponentType } from 'react'

import { IconeAjuda } from '@/components/icons/icone-ajuda'
import type { DiaSemana, ExpedienteDia, UsuarioAdminPublico } from '@/models/tipos'
import {
  EVENTO_CAIXA_ALTERADO,
  gravarCaixaAberto,
  lerCaixaAberto,
} from '@/utils/caixa-dia'
import {
  abaExigeGestaoEquipe,
  secaoExigeMarketingAvancado,
} from '@/utils/planos-assinatura'
import { podeAcessarSecao, rotuloPapelAdmin } from '@/utils/permissoes-painel'
import { formatarTelefone } from '@/utils/telefone'
import { barbeariaAbertaAgora, dataLocal } from '@/utils/tempo'
import { cn } from '@/lib/utils'
import type { PapelAdmin } from '@/models/tipos'

export type SecaoPainel =
  | 'inicio'
  | 'agenda'
  | 'lista-espera'
  | 'terminal'
  | 'whatsapp'
  | 'instagram'
  | 'clientes'
  | 'financeiro'
  | 'agenda-online'
  | 'lembretes'
  | 'pacotes'
  | 'vouchers'
  | 'fidelidade'
  | 'cupons'
  | 'promocoes'
  | 'campanhas'
  | 'servicos'
  | 'equipe'
  | 'expediente'
  | 'salao-parceiro'
  | 'estoque'
  | 'relatorios'
  | 'auditoria-agenda'
  | 'meu-negocio'
  | 'assinatura'
  | 'integracoes'
  | 'ajuda'

export type AbaGestaoClientes = 'listagem' | 'aniversarios' | 'sumidos' | 'retornos' | 'avaliacoes'

export const SUBMENU_CLIENTES: { id: AbaGestaoClientes; rotulo: string }[] = [
  { id: 'listagem', rotulo: 'Listagem' },
  { id: 'aniversarios', rotulo: 'Aniversários' },
  { id: 'sumidos', rotulo: 'Sumidos' },
  { id: 'retornos', rotulo: 'Retornos' },
  { id: 'avaliacoes', rotulo: 'Avaliações' },
]

export type AbaGestaoFinanceiro =
  | 'caixa-do-dia'
  | 'semana'
  | 'acerto-equipe'
  | 'contas'
  | 'fechamento-mes'
  | 'comissionamento'
  | 'metas'
  | 'resultado-negocio'
  | 'saldos'
  | 'saldos-clientes'
  | 'movimentacao'
  | 'notas-fiscais'

export const SUBMENU_FINANCEIRO: { id: AbaGestaoFinanceiro; rotulo: string }[] = [
  { id: 'caixa-do-dia', rotulo: 'Caixa do dia' },
  { id: 'semana', rotulo: 'Semana' },
  { id: 'acerto-equipe', rotulo: 'Acerto da equipe' },
  { id: 'contas', rotulo: 'Contas' },
  { id: 'fechamento-mes', rotulo: 'Fechamento do mês' },
  { id: 'comissionamento', rotulo: 'Comissionamento' },
  { id: 'metas', rotulo: 'Metas' },
  { id: 'resultado-negocio', rotulo: 'Resultado do negócio' },
  { id: 'saldos', rotulo: 'Saldos' },
  { id: 'saldos-clientes', rotulo: 'Saldos dos clientes' },
  { id: 'movimentacao', rotulo: 'Movimentação' },
  { id: 'notas-fiscais', rotulo: 'Notas fiscais' },
]

export type AvisoPainel = {
  id: string
  titulo: string
  descricao: string
}

export type AlertaPainel = {
  id: string
  tom: 'erro' | 'ok'
  texto: string
}

export type ResultadoBusca = {
  id: string
  tipo: 'agendamento' | 'cliente'
  titulo: string
  detalhe: string
  termo: string
}

const SECOES: {
  id: SecaoPainel
  rotulo: string
  grupo: 'principal' | 'marketing' | 'gestao' | 'configuracao'
  icone: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>
}[] = [
  { id: 'inicio', rotulo: 'Início', grupo: 'principal', icone: LayoutDashboard },
  { id: 'agenda', rotulo: 'Agenda', grupo: 'principal', icone: CalendarDays },
  { id: 'lista-espera', rotulo: 'Lista de espera', grupo: 'principal', icone: Hourglass },
  { id: 'terminal', rotulo: 'Terminal', grupo: 'principal', icone: MonitorSmartphone },
  { id: 'whatsapp', rotulo: 'WhatsApp', grupo: 'principal', icone: MessageCircle },
  { id: 'instagram', rotulo: 'Instagram', grupo: 'principal', icone: IconeInstagram },
  { id: 'clientes', rotulo: 'Clientes', grupo: 'principal', icone: Users },
  { id: 'financeiro', rotulo: 'Financeiro', grupo: 'principal', icone: Wallet },
  { id: 'agenda-online', rotulo: 'Agenda online', grupo: 'marketing', icone: Globe },
  { id: 'lembretes', rotulo: 'Lembretes', grupo: 'marketing', icone: Bell },
  { id: 'pacotes', rotulo: 'Pacotes', grupo: 'marketing', icone: Boxes },
  { id: 'vouchers', rotulo: 'Vale-presente', grupo: 'marketing', icone: Ticket },
  { id: 'fidelidade', rotulo: 'Fidelidade', grupo: 'marketing', icone: Gift },
  { id: 'cupons', rotulo: 'Cupons', grupo: 'marketing', icone: BadgePercent },
  { id: 'promocoes', rotulo: 'Promoções', grupo: 'marketing', icone: Percent },
  { id: 'campanhas', rotulo: 'Campanhas', grupo: 'marketing', icone: Megaphone },
  { id: 'servicos', rotulo: 'Serviços', grupo: 'gestao', icone: Tags },
  { id: 'equipe', rotulo: 'Equipe', grupo: 'gestao', icone: IdCard },
  { id: 'expediente', rotulo: 'Expediente', grupo: 'gestao', icone: Clock },
  { id: 'salao-parceiro', rotulo: 'Salão-parceiro', grupo: 'gestao', icone: Handshake },
  { id: 'estoque', rotulo: 'Estoque', grupo: 'gestao', icone: PackageOpen },
  { id: 'relatorios', rotulo: 'Relatórios', grupo: 'gestao', icone: BarChart3 },
  { id: 'meu-negocio', rotulo: 'Meu negócio', grupo: 'configuracao', icone: Store },
  { id: 'assinatura', rotulo: 'Assinatura', grupo: 'configuracao', icone: CreditCard },
  { id: 'integracoes', rotulo: 'Integrações', grupo: 'configuracao', icone: Plug },
]

const ROTULO_SECAO: Record<SecaoPainel, string> = {
  inicio: 'Início',
  agenda: 'Agenda',
  'lista-espera': 'Lista de espera',
  terminal: 'Terminal',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  clientes: 'Clientes',
  financeiro: 'Financeiro',
  'agenda-online': 'Agenda online',
  lembretes: 'Lembretes',
  pacotes: 'Pacotes',
  vouchers: 'Vale-presente',
  fidelidade: 'Fidelidade',
  cupons: 'Cupons',
  promocoes: 'Promoções',
  campanhas: 'Campanhas',
  servicos: 'Serviços',
  equipe: 'Equipe',
  expediente: 'Expediente',
  'salao-parceiro': 'Salão-parceiro',
  estoque: 'Estoque',
  relatorios: 'Relatórios',
  'auditoria-agenda': 'Auditoria da agenda',
  'meu-negocio': 'Meu negócio',
  assinatura: 'Assinatura',
  integracoes: 'Integrações',
  ajuda: 'Ajuda',
}

function IconeInstagram({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return 'BG'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
}


export function CascaAdmin({
  nomeNegocio,
  secao,
  titulo,
  onSecao,
  usuario,
  onSair,
  avisos,
  onDispensarAviso,
  alertas,
  onDispensarAlerta,
  busca,
  onBusca,
  resultados,
  onEscolherResultado,
  carregando = false,
  expediente = null,
  abaClientes = 'listagem',
  onAbaClientes,
  abaFinanceiro = 'caixa-do-dia',
  onAbaFinanceiro,
  linkAgendar = '',
  bloqueadoPorAssinatura = false,
  gestaoEquipeComissao = true,
  estoqueLiberado = true,
  marketingAvancado = true,
  onRecursoPlanoBloqueado,
  barbeariaId = '',
  telefoneContato = '',
  children,
}: {
  nomeNegocio: string
  subtitulo?: string
  secao: SecaoPainel
  titulo?: string
  onSecao: (secao: SecaoPainel) => void
  usuario: UsuarioAdminPublico | null
  onSair: () => void
  avisos: AvisoPainel[]
  onDispensarAviso: (id: string) => void
  alertas: AlertaPainel[]
  onDispensarAlerta: (id: string) => void
  busca: string
  onBusca: (valor: string) => void
  resultados: ResultadoBusca[]
  onEscolherResultado: (item: ResultadoBusca) => void
  carregando?: boolean
  expediente?: Record<DiaSemana, ExpedienteDia> | null
  abaClientes?: AbaGestaoClientes
  onAbaClientes?: (aba: AbaGestaoClientes) => void
  abaFinanceiro?: AbaGestaoFinanceiro
  onAbaFinanceiro?: (aba: AbaGestaoFinanceiro) => void
  linkAgendar?: string
  bloqueadoPorAssinatura?: boolean
  gestaoEquipeComissao?: boolean
  estoqueLiberado?: boolean
  marketingAvancado?: boolean
  onRecursoPlanoBloqueado?: () => void
  barbeariaId?: string
  telefoneContato?: string
  children: React.ReactNode
}) {
  const tituloVisivel = titulo ?? ROTULO_SECAO[secao]
  const [notificacoesAbertas, setNotificacoesAbertas] = useState(false)
  const [perfilAberto, setPerfilAberto] = useState(false)
  const [buscaAberta, setBuscaAberta] = useState(false)
  const [menuRodapeAberto, setMenuRodapeAberto] = useState(false)
  const [bannerCaixaVisivel, setBannerCaixaVisivel] = useState(true)
  const [caixaVisivel, setCaixaVisivel] = useState(true)
  const [agora, setAgora] = useState(() => new Date())
  const [recolhida, setRecolhida] = useState(false)
  const [caixaOperacionalAberto, setCaixaOperacionalAberto] = useState(false)
  const caixaAberto = barbeariaAbertaAgora(expediente, agora)
  const notificacoesRef = useRef<HTMLDivElement>(null)
  const perfilRef = useRef<HTMLDivElement>(null)
  const buscaRef = useRef<HTMLDivElement>(null)
  const rodapeMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      if (localStorage.getItem('barbergold-sidebar-recolhida') === '1') setRecolhida(true)
      if (sessionStorage.getItem('barbergold-caixa-fechado-dispensado') === '1') setCaixaVisivel(false)
      if (sessionStorage.getItem('barbergold-banner-caixa-dispensado') === '1') {
        setBannerCaixaVisivel(false)
      }
    } catch {
      setRecolhida(false)
    }
    const relogio = window.setInterval(() => setAgora(new Date()), 30_000)
    return () => window.clearInterval(relogio)
  }, [])

  useEffect(() => {
    if (!barbeariaId) {
      setCaixaOperacionalAberto(false)
      return
    }
    const sincronizar = () => setCaixaOperacionalAberto(lerCaixaAberto(barbeariaId, dataLocal()))
    sincronizar()
    window.addEventListener(EVENTO_CAIXA_ALTERADO, sincronizar)
    return () => window.removeEventListener(EVENTO_CAIXA_ALTERADO, sincronizar)
  }, [barbeariaId])

  function dispensarCaixa() {
    setCaixaVisivel(false)
    try {
      sessionStorage.setItem('barbergold-caixa-fechado-dispensado', '1')
    } catch {
      // O indicador some nesta visita mesmo se o navegador bloquear o armazenamento.
    }
  }

  function dispensarBannerCaixa() {
    setBannerCaixaVisivel(false)
    try {
      sessionStorage.setItem('barbergold-banner-caixa-dispensado', '1')
    } catch {
      // O banner some nesta visita mesmo se o navegador bloquear o armazenamento.
    }
  }

  function alternarCaixaOperacional() {
    if (!barbeariaId) return
    const proximo = !caixaOperacionalAberto
    setCaixaOperacionalAberto(proximo)
    gravarCaixaAberto(barbeariaId, proximo, dataLocal())
    if (proximo) setBannerCaixaVisivel(true)
  }

  function irParaCaixaDoDia() {
    onSecao('financeiro')
    onAbaFinanceiro?.('caixa-do-dia')
  }

  function alternarBarra() {
    setRecolhida((atual) => {
      const proxima = !atual
      try {
        localStorage.setItem('barbergold-sidebar-recolhida', proxima ? '1' : '0')
      } catch {
        // A preferência fica só nesta visita se o navegador bloquear o armazenamento.
      }
      return proxima
    })
  }

  useEffect(() => {
    function fecharAoClicarFora(event: MouseEvent) {
      const alvo = event.target as Node
      if (notificacoesRef.current && !notificacoesRef.current.contains(alvo)) {
        setNotificacoesAbertas(false)
      }
      if (perfilRef.current && !perfilRef.current.contains(alvo)) {
        setPerfilAberto(false)
      }
      if (buscaRef.current && !buscaRef.current.contains(alvo)) {
        setBuscaAberta(false)
      }
      if (rodapeMenuRef.current && !rodapeMenuRef.current.contains(alvo)) {
        setMenuRodapeAberto(false)
      }
    }
    function fecharComEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setNotificacoesAbertas(false)
        setPerfilAberto(false)
        setBuscaAberta(false)
        setMenuRodapeAberto(false)
      }
    }
    document.addEventListener('mousedown', fecharAoClicarFora)
    document.addEventListener('keydown', fecharComEscape)
    return () => {
      document.removeEventListener('mousedown', fecharAoClicarFora)
      document.removeEventListener('keydown', fecharComEscape)
    }
  }, [])

  return (
    <div
      className={cn(
        'min-h-dvh bg-background text-foreground md:grid',
        recolhida ? 'md:grid-cols-[4.5rem_minmax(0,1fr)]' : 'md:grid-cols-[14rem_minmax(0,1fr)]',
      )}
    >
      <a
        href="#conteudo-painel"
        className="absolute left-4 top-4 z-50 -translate-y-24 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground focus:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Ir para o conteúdo
      </a>

      <aside className="flex max-h-dvh flex-col overflow-hidden border-b border-sidebar-border bg-sidebar md:sticky md:top-0 md:h-dvh md:border-b-0 md:border-r">
        <div
          className={cn(
            'sticky top-0 z-10 flex h-[68px] shrink-0 items-center gap-1.5 border-b border-sidebar-border bg-sidebar px-3',
            recolhida ? 'md:justify-center md:px-2' : 'md:px-3',
          )}
        >
          <div
            className={cn(
              'flex min-w-0 flex-1 items-center gap-2',
              recolhida && 'md:flex-none md:justify-center',
            )}
          >
            <img
              src="/brand/barbergold-icon.png"
              alt=""
              className="h-8 w-8 shrink-0 object-contain"
            />
            <div className={cn('min-w-0 flex-1', recolhida && 'md:sr-only')}>
              <p
                title={nomeNegocio}
                className="truncate whitespace-nowrap font-heading text-[11px] font-semibold leading-tight text-sidebar-foreground"
              >
                {nomeNegocio}
              </p>
              <p className="truncate whitespace-nowrap text-[10px] leading-tight text-muted-foreground">
                no BarberGold
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={alternarBarra}
            aria-expanded={!recolhida}
            aria-controls="navegacao-painel"
            aria-label={recolhida ? 'Expandir a barra lateral' : 'Recolher a barra lateral'}
            title={recolhida ? 'Expandir a barra lateral' : 'Recolher a barra lateral'}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {recolhida ? (
              <PanelLeft className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        <nav
          id="navegacao-painel"
          aria-label="Seções do painel"
          className={cn(
            'flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4',
            recolhida && 'md:px-2',
          )}
        >
          <ListaNavegacao
            secao={secao}
            onSecao={onSecao}
            recolhida={recolhida}
            abaClientes={abaClientes}
            onAbaClientes={onAbaClientes}
            abaFinanceiro={abaFinanceiro}
            onAbaFinanceiro={onAbaFinanceiro}
            linkAgendar={linkAgendar}
            bloqueadoPorAssinatura={bloqueadoPorAssinatura}
            gestaoEquipeComissao={gestaoEquipeComissao}
            estoqueLiberado={estoqueLiberado}
            marketingAvancado={marketingAvancado}
            onRecursoPlanoBloqueado={onRecursoPlanoBloqueado}
            papel={usuario?.papel ?? 'dono'}
          />
        </nav>
        <div
          className={cn(
            'mt-auto shrink-0 border-t border-sidebar-border px-3 py-3',
            recolhida && 'md:px-2 md:py-3',
          )}
        >
          <CardUsuarioSidebar
            nome={usuario?.nome ?? nomeNegocio}
            telefone={telefoneContato}
            recolhida={recolhida}
            menuAberto={menuRodapeAberto}
            menuRef={rodapeMenuRef}
            onAlternarMenu={() => setMenuRodapeAberto((aberto) => !aberto)}
            onFecharMenu={() => setMenuRodapeAberto(false)}
            onSair={onSair}
            onIrParaCaixa={irParaCaixaDoDia}
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
          <div className="flex h-[68px] min-w-0 items-center gap-1.5 px-3 sm:gap-2 sm:px-4">
            {secao !== 'inicio' && !bloqueadoPorAssinatura ? (
              <button
                type="button"
                onClick={() => onSecao('inicio')}
                aria-label="Voltar ao início"
                title="Voltar ao início"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[13px] font-semibold text-foreground hover:border-brand-gold/50 hover:text-brand-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                <span className="max-sm:sr-only">Início</span>
              </button>
            ) : null}
            <h1 className="min-w-0 flex-1 truncate font-heading text-[22px] font-semibold leading-tight tracking-tight sm:text-[24px]">
              {tituloVisivel}
            </h1>
            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              {caixaVisivel && caixaAberto !== null ? (
                <div
                  role="status"
                  className="inline-flex h-10 max-w-[min(100%,11rem)] items-center rounded-lg border border-border bg-card text-foreground"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5 pl-2.5">
                    {caixaAberto ? (
                      <LockOpen className="size-4 shrink-0 text-brand-gold" aria-hidden="true" />
                    ) : (
                      <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    )}
                    <span className="truncate font-heading text-[13px] font-semibold whitespace-nowrap max-sm:sr-only">
                      {caixaAberto ? 'Caixa aberto' : 'Caixa fechado'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={dispensarCaixa}
                    aria-label={caixaAberto ? 'Dispensar indicador de caixa aberto' : 'Dispensar indicador de caixa fechado'}
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => onSecao('assinatura')}
                className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg border border-brand-gold/40 px-2 font-heading text-[13px] font-semibold whitespace-nowrap text-brand-gold hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2.5"
              >
                <Crown className="size-4 shrink-0" aria-hidden="true" />
                <span className="max-sm:sr-only">Ativar plano</span>
              </button>
              <div className="relative" ref={buscaRef}>
                <button
                  type="button"
                  disabled={carregando}
                  aria-expanded={buscaAberta}
                  aria-controls="painel-busca"
                  aria-label="Buscar clientes e agendamentos"
                  title="Buscar clientes e agendamentos"
                  onClick={() => {
                    setBuscaAberta((aberto) => !aberto)
                    setNotificacoesAbertas(false)
                    setPerfilAberto(false)
                  }}
                  className="inline-flex size-10 items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  <Search className="size-4" aria-hidden="true" />
                </button>
                {buscaAberta ? (
                  <div
                    id="painel-busca"
                    className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)]"
                  >
                    <BuscaPainel
                      busca={busca}
                      onBusca={onBusca}
                      resultados={resultados}
                      onEscolher={(item) => {
                        setBuscaAberta(false)
                        onEscolherResultado(item)
                      }}
                      desabilitada={carregando}
                      autoFocus
                    />
                  </div>
                ) : null}
              </div>
              <div className="relative" ref={notificacoesRef}>
                <button
                  type="button"
                  className="relative inline-flex size-10 items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-expanded={notificacoesAbertas}
                  aria-haspopup="dialog"
                  aria-controls="painel-notificacoes"
                  onClick={() => {
                    setNotificacoesAbertas((aberto) => !aberto)
                    setPerfilAberto(false)
                    setBuscaAberta(false)
                  }}
                >
                  <Bell className="size-4" aria-hidden="true" />
                  <span className="sr-only">
                    Notificações{avisos.length > 0 ? `, ${avisos.length} pendentes` : ''}
                  </span>
                  {avisos.length > 0 ? (
                    <span className="absolute top-1.5 right-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                      {avisos.length}
                    </span>
                  ) : null}
                </button>
                {notificacoesAbertas ? (
                  <div
                    id="painel-notificacoes"
                    role="dialog"
                    aria-label="Notificações"
                    className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-2 shadow-xl"
                  >
                    {avisos.length === 0 ? (
                      <p className="px-2 py-3 text-[13px] text-muted-foreground">Nenhum aviso pendente.</p>
                    ) : (
                      <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto">
                        {avisos.map((aviso) => (
                          <li key={aviso.id} className="rounded-lg px-2 py-2">
                            <p className="text-[13px] font-semibold text-foreground">{aviso.titulo}</p>
                            <p className="mt-1 text-[13px] text-muted-foreground">{aviso.descricao}</p>
                            <button
                              type="button"
                              className="mt-2 text-[13px] font-semibold text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              onClick={() => onDispensarAviso(aviso.id)}
                            >
                              Dispensar
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                className={cn(
                  'inline-flex size-10 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  secao === 'ajuda'
                    ? 'bg-brand-gold/15 text-brand-gold'
                    : 'text-muted-foreground hover:bg-muted hover:text-brand-gold',
                )}
                aria-current={secao === 'ajuda' ? 'page' : undefined}
                aria-label="Abrir ajuda"
                title="Ajuda"
                onClick={() => {
                  setNotificacoesAbertas(false)
                  setPerfilAberto(false)
                  setBuscaAberta(false)
                  onSecao('ajuda')
                }}
              >
                <IconeAjuda className="size-4" />
              </button>
              <div className="relative" ref={perfilRef}>
                <button
                  type="button"
                  className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-[13px] font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-expanded={perfilAberto}
                  aria-haspopup="menu"
                  aria-controls="menu-perfil"
                  onClick={() => {
                    setPerfilAberto((aberto) => !aberto)
                    setNotificacoesAbertas(false)
                    setBuscaAberta(false)
                  }}
                >
                  <span aria-hidden="true">{iniciais(usuario?.nome ?? nomeNegocio)}</span>
                  <span className="sr-only">Abrir perfil de {usuario?.nome ?? 'administrador'}</span>
                </button>
                {perfilAberto ? (
                  <div
                    id="menu-perfil"
                    role="menu"
                    aria-label="Perfil"
                    className="absolute right-0 z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-3 shadow-xl"
                  >
                    <p className="font-heading text-[13px] font-semibold text-foreground">
                      {usuario?.nome ?? 'Administrador'}
                    </p>
                    <p className="mt-1 break-all text-[13px] text-muted-foreground">
                      {usuario?.email ?? 'Sessão administrativa'}
                    </p>
                    {usuario ? (
                      <p className="mt-1 text-[13px] text-muted-foreground">
                        {rotuloPapelAdmin(usuario.papel)}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      role="menuitem"
                      className="mt-3 w-full rounded-lg border border-border px-3 py-2 text-left text-[13px] font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={onSair}
                    >
                      Sair
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main
          id="conteudo-painel"
          aria-busy={carregando}
          className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-4 pb-24 sm:px-6 lg:px-8"
        >
          {alertas.length > 0 || avisos.length > 0 ? (
            <div className="flex flex-col gap-2" aria-live="polite">
              {alertas.map((alerta) => (
                <div
                  key={alerta.id}
                  role={alerta.tom === 'erro' ? 'alert' : 'status'}
                  className={cn(
                    'flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-sm',
                    alerta.tom === 'erro'
                      ? 'border-destructive/30 bg-destructive/10 text-destructive'
                      : 'border-border bg-card text-foreground',
                  )}
                >
                  <p>{alerta.texto}</p>
                  <button
                    type="button"
                    className="shrink-0 text-xs font-semibold underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => onDispensarAlerta(alerta.id)}
                  >
                    Dispensar
                  </button>
                </div>
              ))}
              {avisos.map((aviso) => (
                <div
                  key={aviso.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-semibold text-foreground">{aviso.titulo}</p>
                    <p className="mt-0.5 text-muted-foreground">{aviso.descricao}</p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 text-xs font-semibold text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => onDispensarAviso(aviso.id)}
                  >
                    Dispensar
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          {carregando ? <EsqueletoPainel /> : children}
        </main>

        <RodapeCaixa
          caixaAberto={caixaOperacionalAberto}
          bannerVisivel={bannerCaixaVisivel}
          onAlternarCaixa={alternarCaixaOperacional}
          onDispensarBanner={dispensarBannerCaixa}
        />
      </div>
    </div>
  )
}

function telefoneExibicao(telefone: string): string {
  const bruto = telefone.trim()
  if (!bruto) return 'Telefone não informado'
  if (bruto.startsWith('+')) return bruto
  const formatado = formatarTelefone(bruto)
  return formatado.startsWith('(') ? `+55 ${formatado}` : formatado
}

function CardUsuarioSidebar({
  nome,
  telefone,
  recolhida,
  menuAberto,
  menuRef,
  onAlternarMenu,
  onFecharMenu,
  onSair,
  onIrParaCaixa,
}: {
  nome: string
  telefone: string
  recolhida: boolean
  menuAberto: boolean
  menuRef: React.RefObject<HTMLDivElement | null>
  onAlternarMenu: () => void
  onFecharMenu: () => void
  onSair: () => void
  onIrParaCaixa: () => void
}) {
  return (
    <div className="relative" ref={menuRef}>
      <div
        className={cn(
          'flex h-12 items-center gap-2 rounded-xl border border-sidebar-border bg-sidebar-accent/40 px-2.5',
          recolhida && 'md:justify-center md:px-1.5',
        )}
      >
        <button
          type="button"
          aria-label={recolhida ? `Conta de ${nome}` : undefined}
          title={recolhida ? nome : undefined}
          onClick={recolhida ? onAlternarMenu : undefined}
          className={cn(
            'inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground',
            recolhida &&
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:cursor-pointer',
            !recolhida && 'pointer-events-none',
          )}
        >
          {iniciais(nome)}
        </button>
        <div className={cn('min-w-0 flex-1', recolhida && 'md:sr-only')}>
          <p className="truncate text-[13px] font-semibold text-sidebar-foreground">{nome}</p>
          <p className="truncate text-[11px] text-muted-foreground">{telefoneExibicao(telefone)}</p>
        </div>
        <button
          type="button"
          aria-label="Mais opções do profissional"
          aria-expanded={menuAberto}
          aria-haspopup="menu"
          title="Mais opções"
          onClick={onAlternarMenu}
          className={cn(
            'inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            recolhida && 'md:hidden',
          )}
        >
          <MoreVertical className="size-4" aria-hidden="true" />
        </button>
      </div>
      {menuAberto ? (
        <div
          role="menu"
          aria-label="Opções do profissional"
          className="absolute bottom-[calc(100%+0.5rem)] left-0 z-30 w-52 rounded-xl border border-border bg-card p-2 shadow-xl"
        >
          <button
            type="button"
            role="menuitem"
            className="w-full rounded-lg px-3 py-2 text-left text-[13px] font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => {
              onFecharMenu()
              onIrParaCaixa()
            }}
          >
            Ir para Caixa do dia
          </button>
          <button
            type="button"
            role="menuitem"
            className="w-full rounded-lg px-3 py-2 text-left text-[13px] font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => {
              onFecharMenu()
              onSair()
            }}
          >
            Sair
          </button>
        </div>
      ) : null}
    </div>
  )
}

function RodapeCaixa({
  caixaAberto,
  bannerVisivel,
  onAlternarCaixa,
  onDispensarBanner,
}: {
  caixaAberto: boolean
  bannerVisivel: boolean
  onAlternarCaixa: () => void
  onDispensarBanner: () => void
}) {
  return (
    <footer className="sticky bottom-0 z-20 border-t border-border bg-background/95 backdrop-blur-sm">
      <div className="flex items-stretch gap-2 px-3 py-2.5 sm:px-4">
        {bannerVisivel ? (
          <div
            role="status"
            className={cn(
              'flex min-w-0 flex-1 flex-wrap items-center gap-2 rounded-xl border px-3 py-2 sm:flex-nowrap',
              caixaAberto
                ? 'border-emerald-500/30 bg-emerald-500/10'
                : 'border-brand-gold/35 bg-brand-gold/10',
            )}
          >
            {caixaAberto ? (
              <LockOpen className="size-4 shrink-0 text-emerald-400" aria-hidden="true" />
            ) : (
              <Lock className="size-4 shrink-0 text-brand-gold" aria-hidden="true" />
            )}
            <p className="min-w-0 flex-1 text-[13px] text-foreground">
              {caixaAberto ? (
                <>
                  <span className="font-semibold">Caixa aberto.</span> Movimentações de hoje podem
                  ser registradas.
                </>
              ) : (
                <>
                  <span className="font-semibold">Caixa fechado.</span> Abra o caixa para registrar
                  movimentações de hoje.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={onAlternarCaixa}
              className="font-heading inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-3 text-[13px] font-bold text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {caixaAberto ? 'Fechar caixa' : 'Abrir caixa'}
            </button>
            <button
              type="button"
              onClick={onDispensarBanner}
              aria-label="Dispensar aviso do caixa"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
            <button
              type="button"
              onClick={onAlternarCaixa}
              className="font-heading inline-flex h-9 items-center justify-center rounded-lg border border-brand-gold/40 bg-card px-3 text-[13px] font-bold text-brand-gold transition hover:bg-brand-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {caixaAberto ? 'Fechar caixa' : 'Abrir caixa'}
            </button>
          </div>
        )}
      </div>
    </footer>
  )
}

function exibirLinkCurto(url: string): string {
  const limpo = url.replace(/^https?:\/\//, '')
  if (limpo.length <= 22) return limpo
  return `${limpo.slice(0, 18)}...`
}

function CartaoAgendaOnlineSidebar({
  link,
  ativo,
  onAbrir,
  recolhida,
  bloqueado = false,
}: {
  link: string
  ativo: boolean
  onAbrir: () => void
  recolhida: boolean
  bloqueado?: boolean
}) {
  const [copiado, setCopiado] = useState(false)

  async function copiar(event: React.MouseEvent) {
    event.stopPropagation()
    if (!link || bloqueado) return
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1600)
    } catch {
      // ignora
    }
  }

  if (recolhida) {
    return (
      <button
        type="button"
        title={bloqueado ? 'Agenda online (bloqueado até o pagamento)' : 'Agenda online'}
        aria-label="Agenda online"
        aria-current={ativo ? 'page' : undefined}
        disabled={bloqueado}
        onClick={onAbrir}
        className={cn(
          'mb-2 hidden size-10 items-center justify-center rounded-xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:inline-flex',
          bloqueado && 'cursor-not-allowed opacity-45',
          ativo
            ? 'border-brand-gold/50 bg-brand-gold/20 text-brand-gold'
            : 'border-brand-gold/30 bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/15',
        )}
      >
        <Globe className="h-5 w-5" aria-hidden="true" />
      </button>
    )
  }

  return (
    <div
      className={cn(
        'mb-3 rounded-2xl border border-brand-gold/30 bg-brand-gold/10 p-3',
        ativo && 'border-brand-gold/50 bg-brand-gold/15',
        bloqueado && 'opacity-60',
      )}
    >
      <button
        type="button"
        onClick={onAbrir}
        disabled={bloqueado}
        aria-current={ativo ? 'page' : undefined}
        className="flex w-full items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
      >
        <Globe className="h-5 w-5 shrink-0 text-brand-gold" aria-hidden="true" />
        <span className="font-heading text-sm font-semibold text-sidebar-foreground">
          Agenda online
        </span>
      </button>
      <p className="mt-2 text-[12px] text-muted-foreground">Link principal</p>
      <div className="mt-1.5 flex items-center gap-1 rounded-xl border border-border bg-card px-2 py-1.5">
        <p
          className="min-w-0 flex-1 truncate font-mono text-[11px] text-foreground/80"
          title={link}
        >
          {link ? exibirLinkCurto(link) : '—'}
        </p>
        <button
          type="button"
          onClick={copiar}
          disabled={!link}
          aria-label={copiado ? 'Link copiado' : 'Copiar link principal'}
          title={copiado ? 'Copiado' : 'Copiar'}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-brand-gold hover:bg-brand-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
        <a
          href={link || '#'}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Abrir página pública de agendamento"
          title="Abrir página"
          onClick={(event) => {
            if (!link) event.preventDefault()
            event.stopPropagation()
          }}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-brand-gold hover:bg-brand-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}

function ListaNavegacao({
  secao,
  onSecao,
  recolhida,
  abaClientes = 'listagem',
  onAbaClientes,
  abaFinanceiro = 'caixa-do-dia',
  onAbaFinanceiro,
  linkAgendar = '',
  bloqueadoPorAssinatura = false,
  gestaoEquipeComissao = true,
  estoqueLiberado = true,
  marketingAvancado = true,
  onRecursoPlanoBloqueado,
  papel = 'dono',
}: {
  secao: SecaoPainel
  onSecao: (secao: SecaoPainel) => void
  recolhida: boolean
  abaClientes?: AbaGestaoClientes
  onAbaClientes?: (aba: AbaGestaoClientes) => void
  abaFinanceiro?: AbaGestaoFinanceiro
  onAbaFinanceiro?: (aba: AbaGestaoFinanceiro) => void
  linkAgendar?: string
  bloqueadoPorAssinatura?: boolean
  gestaoEquipeComissao?: boolean
  estoqueLiberado?: boolean
  marketingAvancado?: boolean
  onRecursoPlanoBloqueado?: () => void
  papel?: PapelAdmin
}) {
  const permitidas = SECOES.filter((item) => podeAcessarSecao(papel, item.id))
  const principais = permitidas.filter((item) => item.grupo === 'principal')
  const marketing = permitidas.filter((item) => item.grupo === 'marketing')
  const gestao = permitidas.filter((item) => item.grupo === 'gestao')
  const configuracao = permitidas.filter((item) => item.grupo === 'configuracao')

  function secaoRestritaPlano(proxima: SecaoPainel): string | null {
    if (proxima === 'estoque' && !estoqueLiberado) {
      return 'Estoque e venda de produtos entram a partir do Gold Pro.'
    }
    if (secaoExigeMarketingAvancado(proxima) && !marketingAvancado) {
      return 'Marketing avançado e integrações entram a partir do Gold Premium.'
    }
    return null
  }

  function navegar(proxima: SecaoPainel) {
    if (!podeAcessarSecao(papel, proxima)) return
    if (bloqueadoPorAssinatura && proxima !== 'assinatura' && proxima !== 'ajuda') {
      onSecao('assinatura')
      return
    }
    if (secaoRestritaPlano(proxima)) {
      onRecursoPlanoBloqueado?.()
      return
    }
    onSecao(proxima)
  }

  function renderGrupo(
    titulo: string,
    itens: typeof SECOES,
  ) {
    if (itens.length === 0) return null
    return (
      <div className="mt-4 flex flex-col gap-1">
        <p className={cn('px-3 pb-1 text-xs font-semibold text-muted-foreground', recolhida && 'md:sr-only')}>
          {titulo}
        </p>
        {itens.map((item) => {
          const restrita = secaoRestritaPlano(item.id)
          return (
            <ItemNavegacao
              key={item.id}
              item={item}
              ativo={secao === item.id}
              onSecao={navegar}
              recolhida={recolhida}
              bloqueado={Boolean(
                (bloqueadoPorAssinatura && item.id !== 'assinatura') || restrita,
              )}
              tituloBloqueio={
                restrita
                  ? restrita
                  : bloqueadoPorAssinatura
                    ? `${item.rotulo} (bloqueado até o pagamento)`
                    : undefined
              }
            />
          )
        })}
      </div>
    )
  }

  return (
    <>
      {podeAcessarSecao(papel, 'agenda-online') ? (
        <CartaoAgendaOnlineSidebar
          link={linkAgendar}
          ativo={secao === 'agenda-online'}
          onAbrir={() => navegar('agenda-online')}
          recolhida={recolhida}
          bloqueado={bloqueadoPorAssinatura}
        />
      ) : null}
      {principais.map((item) =>
        item.id === 'clientes' ? (
          <ItemClientes
            key={item.id}
            item={item}
            ativo={secao === 'clientes'}
            aba={abaClientes}
            onSecao={navegar}
            onAba={onAbaClientes}
            recolhida={recolhida}
            bloqueado={bloqueadoPorAssinatura}
          />
        ) : item.id === 'financeiro' ? (
          <ItemFinanceiro
            key={item.id}
            item={item}
            ativo={secao === 'financeiro'}
            aba={abaFinanceiro}
            onSecao={navegar}
            onAba={onAbaFinanceiro}
            recolhida={recolhida}
            bloqueado={bloqueadoPorAssinatura}
            gestaoEquipeComissao={gestaoEquipeComissao}
            onRecursoPlanoBloqueado={onRecursoPlanoBloqueado}
          />
        ) : (
          <ItemNavegacao
            key={item.id}
            item={item}
            ativo={secao === item.id}
            onSecao={navegar}
            recolhida={recolhida}
            bloqueado={Boolean(
              bloqueadoPorAssinatura || secaoRestritaPlano(item.id),
            )}
            tituloBloqueio={
              secaoRestritaPlano(item.id) ??
              (bloqueadoPorAssinatura
                ? `${item.rotulo} (bloqueado até o pagamento)`
                : undefined)
            }
          />
        ),
      )}
      {renderGrupo('Marketing e vendas', marketing)}
      {renderGrupo('Gestão', gestao)}
      {renderGrupo('Configuração', configuracao)}
    </>
  )
}

function ItemClientes({
  item,
  ativo,
  aba,
  onSecao,
  onAba,
  recolhida,
  bloqueado = false,
}: {
  item: (typeof SECOES)[number]
  ativo: boolean
  aba: AbaGestaoClientes
  onSecao: (secao: SecaoPainel) => void
  onAba?: (aba: AbaGestaoClientes) => void
  recolhida: boolean
  bloqueado?: boolean
}) {
  const Icone = item.icone
  const [abertoManual, setAbertoManual] = useState(false)
  const aberto = ativo || abertoManual

  useEffect(() => {
    if (ativo) setAbertoManual(true)
  }, [ativo])

  function abrirClientes(proxima: AbaGestaoClientes) {
    if (bloqueado) {
      onSecao('assinatura')
      return
    }
    onSecao('clientes')
    onAba?.(proxima)
    setAbertoManual(true)
  }

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-current={ativo ? 'page' : undefined}
        aria-expanded={aberto}
        aria-controls="submenu-clientes"
        aria-label={item.rotulo}
        title={bloqueado ? `${item.rotulo} (bloqueado até o pagamento)` : item.rotulo}
        disabled={bloqueado}
        onClick={() => {
          if (bloqueado) {
            onSecao('assinatura')
            return
          }
          if (recolhida) {
            abrirClientes(aba)
            return
          }
          if (ativo) {
            setAbertoManual((atual) => !atual)
            return
          }
          abrirClientes('listagem')
        }}
        className={cn(
          'flex w-full items-center gap-2 rounded-lg px-3 py-2 font-heading text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          recolhida && 'md:justify-center md:px-2',
          bloqueado && 'cursor-not-allowed opacity-45',
          ativo ? 'text-brand-gold' : 'text-sidebar-foreground hover:text-brand-gold',
        )}
      >
        <Icone className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className={cn('min-w-0 flex-1 text-left', recolhida && 'md:sr-only')}>{item.rotulo}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 transition-transform',
            recolhida && 'md:hidden',
            aberto ? 'rotate-0' : '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
      {aberto ? (
        <div
          id="submenu-clientes"
          role="group"
          aria-label="Opções de clientes"
          className={cn(
            'relative ml-5 mt-1 flex flex-col gap-0.5 border-l border-sidebar-border pl-3',
            recolhida && 'md:hidden',
          )}
        >
          {SUBMENU_CLIENTES.map((opcao) => {
            const selecionada = ativo && aba === opcao.id
            return (
              <button
                key={opcao.id}
                type="button"
                aria-current={selecionada ? 'page' : undefined}
                onClick={() => abrirClientes(opcao.id)}
                className={cn(
                  'relative flex w-full items-center rounded-md py-1.5 pl-3 pr-2 text-left text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selecionada
                    ? 'text-brand-gold'
                    : 'text-sidebar-foreground/80 hover:text-brand-gold',
                )}
              >
                <span
                  className={cn(
                    'absolute -left-[0.95rem] size-1.5 rounded-[2px]',
                    selecionada ? 'bg-brand-gold' : 'bg-sidebar-foreground/35',
                  )}
                  aria-hidden="true"
                />
                {opcao.rotulo}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function ItemFinanceiro({
  item,
  ativo,
  aba,
  onSecao,
  onAba,
  recolhida,
  bloqueado = false,
  gestaoEquipeComissao = true,
  onRecursoPlanoBloqueado,
}: {
  item: (typeof SECOES)[number]
  ativo: boolean
  aba: AbaGestaoFinanceiro
  onSecao: (secao: SecaoPainel) => void
  onAba?: (aba: AbaGestaoFinanceiro) => void
  recolhida: boolean
  bloqueado?: boolean
  gestaoEquipeComissao?: boolean
  onRecursoPlanoBloqueado?: () => void
}) {
  const Icone = item.icone
  const [abertoManual, setAbertoManual] = useState(false)
  const aberto = ativo || abertoManual

  useEffect(() => {
    if (ativo) setAbertoManual(true)
  }, [ativo])

  function abrirFinanceiro(proxima: AbaGestaoFinanceiro) {
    if (bloqueado) {
      onSecao('assinatura')
      return
    }
    if (!gestaoEquipeComissao && abaExigeGestaoEquipe(proxima)) {
      onRecursoPlanoBloqueado?.()
      return
    }
    onSecao('financeiro')
    onAba?.(proxima)
    setAbertoManual(true)
  }

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-current={ativo ? 'page' : undefined}
        aria-expanded={aberto}
        aria-controls="submenu-financeiro"
        aria-label={item.rotulo}
        title={bloqueado ? `${item.rotulo} (bloqueado até o pagamento)` : item.rotulo}
        disabled={bloqueado}
        onClick={() => {
          if (bloqueado) {
            onSecao('assinatura')
            return
          }
          if (recolhida) {
            abrirFinanceiro(aba)
            return
          }
          if (ativo) {
            setAbertoManual((atual) => !atual)
            return
          }
          abrirFinanceiro('caixa-do-dia')
        }}
        className={cn(
          'flex w-full items-center gap-2 rounded-lg px-3 py-2 font-heading text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          recolhida && 'md:justify-center md:px-2',
          bloqueado && 'cursor-not-allowed opacity-45',
          ativo ? 'text-brand-gold' : 'text-sidebar-foreground hover:text-brand-gold',
        )}
      >
        <Icone className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className={cn('min-w-0 flex-1 text-left', recolhida && 'md:sr-only')}>{item.rotulo}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 transition-transform',
            recolhida && 'md:hidden',
            aberto ? 'rotate-0' : '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
      {aberto ? (
        <div
          id="submenu-financeiro"
          role="group"
          aria-label="Opções financeiras"
          className={cn(
            'relative ml-5 mt-1 flex flex-col gap-0.5 border-l border-sidebar-border pl-3',
            recolhida && 'md:hidden',
          )}
        >
          {SUBMENU_FINANCEIRO.map((opcao) => {
            const selecionada = ativo && aba === opcao.id
            const restritaPlano =
              !gestaoEquipeComissao && abaExigeGestaoEquipe(opcao.id)
            return (
              <button
                key={opcao.id}
                type="button"
                aria-current={selecionada ? 'page' : undefined}
                title={
                  restritaPlano
                    ? `${opcao.rotulo} (a partir do Gold Pro)`
                    : opcao.rotulo
                }
                onClick={() => abrirFinanceiro(opcao.id)}
                className={cn(
                  'relative flex w-full items-center gap-1 rounded-md py-1.5 pl-3 pr-2 text-left text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selecionada
                    ? 'text-brand-gold'
                    : restritaPlano
                      ? 'text-sidebar-foreground/45 hover:text-brand-gold'
                      : 'text-sidebar-foreground/80 hover:text-brand-gold',
                )}
              >
                <span
                  className={cn(
                    'absolute -left-[0.95rem] size-1.5 rounded-[2px]',
                    selecionada ? 'bg-brand-gold' : 'bg-sidebar-foreground/35',
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">{opcao.rotulo}</span>
                {restritaPlano ? (
                  <Lock className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function ItemNavegacao({
  item,
  ativo,
  onSecao,
  recolhida,
  bloqueado = false,
  tituloBloqueio,
}: {
  item: (typeof SECOES)[number]
  ativo: boolean
  onSecao: (secao: SecaoPainel) => void
  recolhida: boolean
  bloqueado?: boolean
  tituloBloqueio?: string
}) {
  const Icone = item.icone
  return (
    <button
      type="button"
      aria-current={ativo ? 'page' : undefined}
      aria-label={item.rotulo}
      title={bloqueado ? tituloBloqueio ?? `${item.rotulo} (bloqueado até o pagamento)` : item.rotulo}
      onClick={() => onSecao(item.id)}
      className={cn(
        'flex w-full items-center gap-2 rounded-lg px-3 py-2 font-heading text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        recolhida && 'md:justify-center md:px-2',
        bloqueado && 'opacity-45',
        ativo ? 'text-brand-gold' : 'text-sidebar-foreground hover:text-brand-gold',
      )}
    >
      <Icone className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className={cn('min-w-0 flex-1', recolhida && 'md:sr-only')}>{item.rotulo}</span>
      {bloqueado ? <Lock className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" /> : null}
    </button>
  )
}

function BuscaPainel({
  busca,
  onBusca,
  resultados,
  onEscolher,
  desabilitada,
  idSuffix = 'desktop',
  autoFocus = false,
}: {
  busca: string
  onBusca: (valor: string) => void
  resultados: ResultadoBusca[]
  onEscolher: (item: ResultadoBusca) => void
  desabilitada: boolean
  idSuffix?: string
  autoFocus?: boolean
}) {
  const baseId = useId()
  const listaId = `${baseId}-lista-${idSuffix}`
  const campoId = `${baseId}-campo-${idSuffix}`
  const [aberto, setAberto] = useState(false)
  const [indice, setIndice] = useState(-1)
  const termoLongo = busca.trim().length >= 2
  const mostrar = aberto && termoLongo && !desabilitada

  useEffect(() => {
    setIndice(resultados.length > 0 ? 0 : -1)
  }, [busca, resultados])

  function escolher(item: ResultadoBusca) {
    setAberto(false)
    onEscolher(item)
  }

  function aoTeclar(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!termoLongo) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setAberto(true)
      setIndice((atual) => {
        if (resultados.length === 0) return -1
        return atual >= resultados.length - 1 ? 0 : atual + 1
      })
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setAberto(true)
      setIndice((atual) => {
        if (resultados.length === 0) return -1
        return atual <= 0 ? resultados.length - 1 : atual - 1
      })
    } else if (event.key === 'Enter' && mostrar && resultados[indice]) {
      event.preventDefault()
      escolher(resultados[indice])
    } else if (event.key === 'Escape') {
      setAberto(false)
    }
  }

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setAberto(false)
        }
      }}
    >
      <label htmlFor={campoId} className="sr-only">
        Buscar clientes e agendamentos
      </label>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle"
        aria-hidden="true"
      />
      <input
        id={campoId}
        type="search"
        role="combobox"
        value={busca}
        autoFocus={autoFocus}
        disabled={desabilitada}
        placeholder="Buscar clientes e agendamentos"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={mostrar}
        aria-controls={listaId}
        aria-activedescendant={mostrar && indice >= 0 ? `${listaId}-opcao-${indice}` : undefined}
        onChange={(event) => {
          onBusca(event.target.value)
          setAberto(true)
        }}
        onFocus={() => setAberto(true)}
        onKeyDown={aoTeclar}
        className="h-10 w-full rounded-lg border border-input bg-surface-subtle pr-3 pl-9 text-sm text-foreground placeholder:text-text-subtle outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 disabled:opacity-60"
      />
      {mostrar ? (
        <ul
          id={listaId}
          role="listbox"
          aria-label="Resultados da busca"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-xl"
        >
          {resultados.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">
              Nenhum cliente ou agendamento encontrado.
            </li>
          ) : (
            resultados.map((item, posicao) => (
              <li key={`${item.tipo}-${item.id}`} role="presentation">
                <button
                  id={`${listaId}-opcao-${posicao}`}
                  type="button"
                  role="option"
                  aria-selected={posicao === indice}
                  className={cn(
                    'flex w-full flex-col rounded-lg px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    posicao === indice ? 'bg-muted' : 'hover:bg-muted',
                  )}
                  onMouseEnter={() => setIndice(posicao)}
                  onClick={() => escolher(item)}
                >
                  <span className="text-sm font-medium text-foreground">{item.titulo}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.tipo === 'agendamento' ? 'Agendamento' : 'Cliente'} · {item.detalhe}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  )
}

function EsqueletoPainel() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Carregando dados da conta">
      <div className="h-28 animate-pulse rounded-xl bg-muted" />
      <div className="h-48 animate-pulse rounded-xl bg-muted" />
      <div className="h-64 animate-pulse rounded-xl bg-muted" />
      <span className="sr-only">Carregando dados da conta…</span>
    </div>
  )
}

export function PainelErroCarga({
  mensagem,
  onTentar,
}: {
  mensagem: string
  onTentar: () => void
}) {
  return (
    <section className="rounded-xl border border-destructive/30 bg-card p-5" role="alert">
      <h2 className="font-heading text-base font-semibold text-foreground">Não foi possível carregar a conta</h2>
      <p className="mt-2 text-sm text-muted-foreground">{mensagem}</p>
      <button
        type="button"
        onClick={onTentar}
        className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Tentar de novo
      </button>
    </section>
  )
}
