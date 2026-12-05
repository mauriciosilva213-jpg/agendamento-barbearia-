'use client'

import {
  Bell,
  CalendarDays,
  Crown,
  LayoutDashboard,
  Lock,
  MessageCircle,
  PanelLeft,
  PanelLeftClose,
  Search,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState, type ComponentType } from 'react'

import type { UsuarioAdminPublico } from '@/models/tipos'
import { cn } from '@/lib/utils'

export type SecaoPainel = 'inicio' | 'agenda' | 'whatsapp' | 'instagram' | 'clientes' | 'financeiro' | 'lembretes'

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
  grupo: 'principal' | 'marketing'
  icone: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>
}[] = [
  { id: 'inicio', rotulo: 'Início', grupo: 'principal', icone: LayoutDashboard },
  { id: 'agenda', rotulo: 'Agenda', grupo: 'principal', icone: CalendarDays },
  { id: 'whatsapp', rotulo: 'WhatsApp', grupo: 'principal', icone: MessageCircle },
  { id: 'instagram', rotulo: 'Instagram', grupo: 'principal', icone: IconeInstagram },
  { id: 'clientes', rotulo: 'Clientes', grupo: 'principal', icone: Users },
  { id: 'financeiro', rotulo: 'Financeiro', grupo: 'principal', icone: Wallet },
  { id: 'lembretes', rotulo: 'Lembretes', grupo: 'marketing', icone: Bell },
]

const ROTULO_SECAO: Record<SecaoPainel, string> = {
  inicio: 'Início',
  agenda: 'Agenda',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  clientes: 'Clientes',
  financeiro: 'Financeiro',
  lembretes: 'Lembretes',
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

function rotuloPapel(papel: UsuarioAdminPublico['papel']): string {
  if (papel === 'dono') return 'Dono'
  return 'Gerente'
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
  children: React.ReactNode
}) {
  const tituloVisivel = titulo ?? ROTULO_SECAO[secao]
  const [notificacoesAbertas, setNotificacoesAbertas] = useState(false)
  const [perfilAberto, setPerfilAberto] = useState(false)
  const [buscaAberta, setBuscaAberta] = useState(false)
  const [caixaVisivel, setCaixaVisivel] = useState(true)
  const [recolhida, setRecolhida] = useState(false)
  const notificacoesRef = useRef<HTMLDivElement>(null)
  const perfilRef = useRef<HTMLDivElement>(null)
  const buscaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      if (localStorage.getItem('barbergold-sidebar-recolhida') === '1') setRecolhida(true)
      if (sessionStorage.getItem('barbergold-caixa-fechado-dispensado') === '1') setCaixaVisivel(false)
    } catch {
      setRecolhida(false)
    }
  }, [])

  function dispensarCaixa() {
    setCaixaVisivel(false)
    try {
      sessionStorage.setItem('barbergold-caixa-fechado-dispensado', '1')
    } catch {
      // O indicador some nesta visita mesmo se o navegador bloquear o armazenamento.
    }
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
    }
    function fecharComEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setNotificacoesAbertas(false)
        setPerfilAberto(false)
        setBuscaAberta(false)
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

      <aside className="flex flex-col overflow-y-auto border-b border-sidebar-border bg-sidebar md:sticky md:top-0 md:h-dvh md:border-b-0 md:border-r">
        <div
          className={cn(
            'flex h-24 items-center border-b border-sidebar-border px-4',
            recolhida && 'md:flex-col md:justify-center md:px-2',
          )}
        >
          <div className={cn('flex min-w-0 flex-1 items-center justify-between gap-2', recolhida && 'md:flex-col md:flex-none')}>
            <div className={cn('flex min-w-0 items-center gap-2.5', recolhida && 'md:justify-center')}>
              <img
                src="/brand/barbergold-icon.png"
                alt=""
                className="h-10 w-10 shrink-0 object-contain"
              />
              <div className={cn('min-w-0', recolhida && 'md:sr-only')}>
                <p className="font-heading text-sm font-semibold leading-snug text-sidebar-foreground">
                  {nomeNegocio}
                </p>
                <p className="text-xs leading-snug text-muted-foreground">no BarberGold</p>
              </div>
            </div>
            <button
              type="button"
              onClick={alternarBarra}
              aria-expanded={!recolhida}
              aria-controls="navegacao-painel"
              aria-label={recolhida ? 'Expandir a barra lateral' : 'Recolher a barra lateral'}
              title={recolhida ? 'Expandir a barra lateral' : 'Recolher a barra lateral'}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {recolhida ? (
                <PanelLeft className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        <nav
          id="navegacao-painel"
          aria-label="Seções do painel"
          className={cn('flex flex-1 flex-col gap-1 px-3 py-4', recolhida && 'md:px-2')}
        >
          <ListaNavegacao secao={secao} onSecao={onSecao} recolhida={recolhida} />
        </nav>
        <div className={cn('mt-auto hidden px-3 pb-4', recolhida && 'md:flex md:justify-center')}>
          <span
            className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
            title={usuario?.nome ?? nomeNegocio}
          >
            <span className="sr-only">{usuario?.nome ?? nomeNegocio}</span>
            <span aria-hidden="true">{iniciais(usuario?.nome ?? nomeNegocio)}</span>
          </span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
          <div className="flex h-24 items-center gap-2 px-4 sm:gap-3">
            <h1 className="min-w-0 flex-1 truncate font-heading text-lg font-bold tracking-tight sm:text-xl">
              {tituloVisivel}
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              {caixaVisivel ? (
                <div
                  role="status"
                  className="inline-flex h-9 items-center rounded-lg border border-border bg-card text-foreground"
                >
                  <span className="inline-flex items-center gap-1.5 pl-2.5">
                    <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="font-heading text-sm font-semibold whitespace-nowrap max-sm:sr-only">
                      Caixa fechado
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={dispensarCaixa}
                    aria-label="Dispensar indicador de caixa fechado"
                    className="mx-0.5 inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
              <Link
                href="/planos"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand-gold/40 px-2.5 font-heading text-sm font-semibold whitespace-nowrap text-brand-gold hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="max-sm:sr-only">Ativar plano</span>
              </Link>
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
                  className="inline-flex size-9 items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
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
                className="relative inline-flex size-9 items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-expanded={notificacoesAbertas}
                aria-haspopup="dialog"
                aria-controls="painel-notificacoes"
                onClick={() => {
                  setNotificacoesAbertas((aberto) => !aberto)
                  setPerfilAberto(false)
                  setBuscaAberta(false)
                }}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">
                  Notificações{avisos.length > 0 ? `, ${avisos.length} pendentes` : ''}
                </span>
                {avisos.length > 0 ? (
                  <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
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
                    <p className="px-2 py-3 text-sm text-muted-foreground">Nenhum aviso pendente.</p>
                  ) : (
                    <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto">
                      {avisos.map((aviso) => (
                        <li key={aviso.id} className="rounded-lg px-2 py-2">
                          <p className="text-sm font-semibold text-foreground">{aviso.titulo}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{aviso.descricao}</p>
                          <button
                            type="button"
                            className="mt-2 text-xs font-semibold text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
            <div className="relative" ref={perfilRef}>
              <button
                type="button"
                className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                  <p className="font-heading text-sm font-semibold text-foreground">
                    {usuario?.nome ?? 'Administrador'}
                  </p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">
                    {usuario?.email ?? 'Sessão administrativa'}
                  </p>
                  {usuario ? (
                    <p className="mt-1 text-xs text-muted-foreground">{rotuloPapel(usuario.papel)}</p>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    className="mt-3 w-full rounded-lg border border-border px-3 py-2 text-left text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
          className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8"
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
      </div>
    </div>
  )
}

function ListaNavegacao({
  secao,
  onSecao,
  recolhida,
}: {
  secao: SecaoPainel
  onSecao: (secao: SecaoPainel) => void
  recolhida: boolean
}) {
  const principais = SECOES.filter((item) => item.grupo === 'principal')
  const marketing = SECOES.filter((item) => item.grupo === 'marketing')

  return (
    <>
      {principais.map((item) => (
        <ItemNavegacao
          key={item.id}
          item={item}
          ativo={secao === item.id}
          onSecao={onSecao}
          recolhida={recolhida}
        />
      ))}
      {marketing.length > 0 ? (
        <div className="mt-4 flex flex-col gap-1">
          <p className={cn('px-3 pb-1 text-xs font-semibold text-muted-foreground', recolhida && 'md:sr-only')}>
            Marketing
          </p>
          {marketing.map((item) => (
            <ItemNavegacao
              key={item.id}
              item={item}
              ativo={secao === item.id}
              onSecao={onSecao}
              recolhida={recolhida}
            />
          ))}
        </div>
      ) : null}
    </>
  )
}

function ItemNavegacao({
  item,
  ativo,
  onSecao,
  recolhida,
}: {
  item: (typeof SECOES)[number]
  ativo: boolean
  onSecao: (secao: SecaoPainel) => void
  recolhida: boolean
}) {
  const Icone = item.icone
  return (
    <button
      type="button"
      aria-current={ativo ? 'page' : undefined}
      aria-label={item.rotulo}
      title={item.rotulo}
      onClick={() => onSecao(item.id)}
      className={cn(
        'flex w-full items-center gap-2 rounded-lg px-3 py-2 font-heading text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        recolhida && 'md:justify-center md:px-2',
        ativo ? 'text-brand-gold' : 'text-sidebar-foreground hover:text-brand-gold',
      )}
    >
      <Icone className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className={cn(recolhida && 'md:sr-only')}>{item.rotulo}</span>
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
