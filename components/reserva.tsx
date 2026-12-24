'use client'

import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Home,
  MapPin,
  Menu,
  Scissors,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import {
  carregarCatalogo,
  confirmarReserva,
  datasDisponiveisParaReserva,
  horariosParaData,
} from '@/app/acoes'
import { FotoCliente } from '@/components/foto-cliente'
import { useIdioma } from '@/components/provedor-idioma'
import { SeletorIdioma } from '@/components/seletor-idioma'
import { ListaEsperaCliente } from '@/components/lista-espera-cliente'
import { BotoesCalendario } from '@/components/botoes-calendario'
import { CHAVE_CLIENTE_INICIAL } from '@/components/pagina-inicial'
import { traduzirNomeServico } from '@/utils/traduzir-servico'
import {
  BARBEARIA_PADRAO_PUBLICA,
  chaveStorageDaBarbearia,
  rotasDaBarbearia,
} from '@/lib/tenant'
import type { AgendamentoDetalhado, BarbeariaPublica, Profissional, Servico } from '@/models/tipos'
import type { DataDisponivel } from '@/services/agenda'
import { gravarMetadadosCliente } from '@/utils/clientes'
import { formatarTelefone } from '@/utils/telefone'
import { dataHoraLocalAtual, formatarData, formatarPreco } from '@/utils/tempo'
import { sugerirCombo } from '@/utils/upsell'
import {
  carregarAgendaOnlineAtiva,
  registrarVisitaAgenda,
} from '@/utils/visitas-agenda'

type Passo = 'servico' | 'profissional' | 'horario' | 'dados' | 'pronto'
type CategoriaServico = 'Todos' | 'Cabelo' | 'Barba' | 'Combos' | 'Outros'

const CATEGORIAS: CategoriaServico[] = ['Todos', 'Cabelo', 'Barba', 'Combos', 'Outros']
const LIMITE_INICIAL_SERVICOS = 5

function categoriaDoServico(nomeServico: string): Exclude<CategoriaServico, 'Todos'> {
  const texto = nomeServico.toLowerCase()
  if (texto.includes('+')) return 'Combos'
  if (texto.includes('barba') || texto.includes('cavanhaque') || texto.includes('cafanhaque')) {
    return 'Barba'
  }
  if (
    texto.includes('corte') ||
    texto.includes('pezinho') ||
    texto.includes('reflexo') ||
    texto.includes('nevou') ||
    texto.includes('máquina') ||
    texto.includes('maquina')
  ) {
    return 'Cabelo'
  }
  return 'Outros'
}

function iconeDoServico(nomeServico: string) {
  const texto = nomeServico.toLowerCase()
  if (texto.includes('barba') || texto.includes('sobrancelha') || texto.includes('pigment')) {
    return Sparkles
  }
  return Scissors
}

export function Reserva({
  barbearia = BARBEARIA_PADRAO_PUBLICA,
}: {
  barbearia?: BarbeariaPublica
}) {
  const { idioma, vitrine } = useIdioma()
  const v = vitrine
  const r = vitrine.reserva
  const router = useRouter()
  const rotas = rotasDaBarbearia(barbearia.slug)
  const chaveCliente = chaveStorageDaBarbearia(CHAVE_CLIENTE_INICIAL, barbearia.id)
  const itensMenu = [
    { href: rotas.inicio, rotulo: v.menu.inicio, icone: Home },
    { href: rotas.consultar, rotulo: v.menu.meusHorarios, icone: Clock },
    { href: rotas.admin, rotulo: v.menu.administracao, icone: ShieldCheck },
  ]
  const [pronto, setPronto] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [modalFinalizar, setModalFinalizar] = useState(false)
  const [sugestaoUpsell, setSugestaoUpsell] = useState<{
    original: Servico
    combo: Servico
  } | null>(null)
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState<CategoriaServico>('Todos')
  const [filtroAberto, setFiltroAberto] = useState(false)
  const [painelTodosServicos, setPainelTodosServicos] = useState(false)
  const [servicos, setServicos] = useState<Servico[]>([])
  const [carregandoServicos, setCarregandoServicos] = useState(true)
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [endereco, setEndereco] = useState('')
  const [passo, setPasso] = useState<Passo>('servico')
  const [servicoId, setServicoId] = useState('')
  const [profissionalId, setProfissionalId] = useState('')
  const [data, setData] = useState('')
  const [datasLivres, setDatasLivres] = useState<DataDisponivel[]>([])
  const [carregandoDatas, setCarregandoDatas] = useState(false)
  const [horario, setHorario] = useState('')
  const [horarios, setHorarios] = useState<string[]>([])
  const [carregandoHorarios, setCarregandoHorarios] = useState(false)
  const secaoHorariosRef = useRef<HTMLDivElement | null>(null)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [erro, setErro] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [confirmado, setConfirmado] = useState<AgendamentoDetalhado | null>(null)
  const [agendaAtiva, setAgendaAtiva] = useState(true)
  const [aceitaNovidadesWhatsapp, setAceitaNovidadesWhatsapp] = useState(false)

  useEffect(() => {
    registrarVisitaAgenda(barbearia.id)
    void carregarAgendaOnlineAtiva(barbearia.id).then(setAgendaAtiva)
  }, [barbearia.id])

  useEffect(() => {
    carregarCatalogo(barbearia.slug)
      .then((catalogo) => {
        setServicos(catalogo.servicos)
        setProfissionais(catalogo.profissionais)
        setEndereco(catalogo.endereco)
        try {
          const params = new URLSearchParams(window.location.search)
          const servicoParam = params.get('servico')
          const profissionalParam = params.get('profissional')
          if (
            servicoParam &&
            profissionalParam &&
            catalogo.servicos.some((s) => s.id === servicoParam) &&
            catalogo.profissionais.some((p) => p.id === profissionalParam)
          ) {
            setServicoId(servicoParam)
            void escolherProfissional(profissionalParam, servicoParam)
          } else if (servicoParam && catalogo.servicos.some((s) => s.id === servicoParam)) {
            confirmarServico(servicoParam)
          }
        } catch {
          // ignora erro ao ler query params
        }
      })
      .catch(() => setErro(r.erroServicos))
      .finally(() => setCarregandoServicos(false))
    try {
      const salvo = window.localStorage.getItem(chaveCliente)
      if (salvo) {
        const dados = JSON.parse(salvo) as { nome?: string; telefone?: string }
        if (dados.nome) setNome(dados.nome)
        if (dados.telefone) setTelefone(dados.telefone)
      }
    } catch {
      // ignora erro de leitura
    }
    setPronto(true)
  }, [barbearia.slug, chaveCliente])

  const servico = servicos.find((item) => item.id === servicoId)
  const profissional = profissionais.find((item) => item.id === profissionalId)
  const hoje = new Date()
  const dataMinima = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`

  const primeiroNome = nome.trim().split(/\s+/)[0] || r.visitante

  const servicosFiltrados = servicos.filter((item) => {
    const bateBusca = item.nome.toLowerCase().includes(busca.trim().toLowerCase())
    const bateCategoria = categoria === 'Todos' || categoriaDoServico(item.nome) === categoria
    return bateBusca && bateCategoria
  })

  const servicosVisiveis = servicosFiltrados.slice(0, LIMITE_INICIAL_SERVICOS)
  const servicosRestantes = servicosFiltrados.slice(LIMITE_INICIAL_SERVICOS)

  function escolherServico(id: string) {
    const escolhido = servicos.find((item) => item.id === id)
    const combo = escolhido ? sugerirCombo(escolhido, servicos) : null
    if (escolhido && combo) {
      setSugestaoUpsell({ original: escolhido, combo })
      return
    }
    confirmarServico(id)
  }

  function confirmarServico(id: string) {
    setSugestaoUpsell(null)
    setServicoId(id)
    setHorario('')
    setErro('')
    setPainelTodosServicos(false)
    setFiltroAberto(false)
    setPasso('profissional')
  }

  async function escolherProfissional(id: string, servicoEscolhido: string = servicoId) {
    setProfissionalId(id)
    setData('')
    setHorario('')
    setHorarios([])
    setErro('')
    setPasso('horario')
    setCarregandoDatas(true)
    try {
      const { dataAtual, horaAtual } = dataHoraLocalAtual()
      const disponiveis = await datasDisponiveisParaReserva({
        barbeariaSlug: barbearia.slug,
        servicoId: servicoEscolhido,
        profissionalId: id,
        dataAtual,
        horaAtual,
      })
      setDatasLivres(disponiveis)
    } catch {
      setErro(r.erroDatas)
      setDatasLivres([])
    } finally {
      setCarregandoDatas(false)
    }
  }

  async function buscarHorarios(dataEscolhida: string) {
    setCarregandoHorarios(true)
    try {
      const { dataAtual, horaAtual } = dataHoraLocalAtual()
      const livres = await horariosParaData({
        barbeariaSlug: barbearia.slug,
        servicoId,
        profissionalId,
        data: dataEscolhida,
        dataAtual,
        horaAtual,
      })
      setHorarios(livres)
    } catch {
      setErro(r.erroHorarios)
      setHorarios([])
    } finally {
      setCarregandoHorarios(false)
    }
  }

  async function atualizarData(valor: string) {
    setData(valor)
    setHorario('')
    setErro('')
    if (!valor || !servicoId || !profissionalId) {
      setHorarios([])
      return
    }
    await buscarHorarios(valor)
    secaoHorariosRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  async function confirmar(event: React.FormEvent) {
    event.preventDefault()
    if (confirmando) return
    setConfirmando(true)
    setErro('')
    try {
      const { dataAtual, horaAtual } = dataHoraLocalAtual()
      const resultado = await confirmarReserva({
        barbeariaSlug: barbearia.slug,
        servicoId,
        profissionalId,
        data,
        horario,
        clienteNome: nome,
        telefone,
        observacoes,
        dataAtual,
        horaAtual,
      })
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        if (data) await buscarHorarios(data)
        return
      }
      try {
        window.localStorage.setItem(
          chaveCliente,
          JSON.stringify({
            nome: resultado.valor.clienteNome,
            telefone: formatarTelefone(resultado.valor.telefone),
          }),
        )
      } catch {
        // ignora erro de escrita no storage
      }
      if (aceitaNovidadesWhatsapp) {
        gravarMetadadosCliente(barbearia.id, resultado.valor.telefone, {
          recebeWhatsappNovidades: true,
        })
      }
      setConfirmado(resultado.valor)
      setPasso('pronto')
      setModalFinalizar(true)
      setErro('')
    } catch {
      setErro(r.erroConfirmar)
    } finally {
      setConfirmando(false)
    }
  }

  async function novaReserva() {
    setModalFinalizar(false)
    setPasso('servico')
    setServicoId('')
    setProfissionalId('')
    setData('')
    setDatasLivres([])
    setHorario('')
    setHorarios([])
    setObservacoes('')
    setConfirmado(null)
    const catalogo = await carregarCatalogo(barbearia.slug)
    setServicos(catalogo.servicos)
    setProfissionais(catalogo.profissionais)
  }

  return (
    <div className="relative flex min-h-screen items-start justify-center bg-background px-4 py-6 text-foreground">
      <div className="relative flex min-h-[calc(100vh-3rem)] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-lg shadow-black/20">
        {/* Reflexo sutil diagonal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-white/[0.03] via-transparent to-black/10"
        />

        {/* Barra superior: Menu hambúrguer + Barra de busca */}
        <header className="relative z-20 flex items-center gap-2 px-6 pt-6 pb-3">
          <button
            type="button"
            onClick={() => setMenuAberto((aberto) => !aberto)}
            aria-label={menuAberto ? v.menu.fechar : v.menu.abrir}
            aria-expanded={menuAberto}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand-gold transition hover:bg-surface-elevated/70"
          >
            {menuAberto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <div className="relative flex-1">
            <input
              type="search"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value)
                if (passo !== 'servico' && passo !== 'pronto') setPasso('servico')
              }}
              placeholder={r.buscarServico}
              aria-label={r.buscarAria}
              className="w-full rounded-full border border-input bg-surface-subtle py-2 pr-10 pl-4 text-sm text-foreground placeholder:text-text-subtle focus:border-brand-gold/60 focus:outline-none"
            />
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
          </div>
          <SeletorIdioma className="shrink-0" />
        </header>

        {/* Menu suspenso */}
        {menuAberto && (
          <nav
            aria-label={v.menu.principal}
            className="relative z-20 mx-5 mb-2 rounded-2xl border border-brand-gold/25 bg-surface-subtle/95 p-2 shadow-md shadow-black/15 backdrop-blur-sm"
          >
            {itensMenu.map((item) => {
              const Icone = item.icone
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuAberto(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/90 transition hover:bg-brand-gold/10 hover:text-brand-gold"
                >
                  <Icone className="h-4 w-4 text-brand-gold" />
                  <span>{item.rotulo}</span>
                </Link>
              )
            })}
          </nav>
        )}

        <main className="relative z-10 flex flex-1 flex-col px-6 pt-3 pb-8">
          {/* 1 e 2 - Saudação com nome do usuário + ícone da foto do usuário */}
          <section className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              {barbearia.ficticia && (
                <span className="font-heading mb-1.5 inline-flex items-center rounded-full border border-brand-gold/40 bg-surface-subtle px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-brand-gold uppercase">
                  {v.inicio.demo}
                </span>
              )}
              <p className="font-heading truncate text-2xl font-semibold italic text-foreground">
                {v.consulta.ola.replace('{nome}', primeiroNome)}
              </p>
              <div className="mt-2 h-[1.5px] w-44 bg-gradient-to-r from-brand-gold/70 to-transparent" />
            </div>

            <FotoCliente nome={nome} telefone={telefone} tamanho="lg" />
          </section>

          {!pronto ? (
            <p className="mt-8 text-sm text-text-subtle">{r.carregandoBarbearia}</p>
          ) : !agendaAtiva && !(passo === 'pronto' && confirmado) ? (
            <section className="mt-8 rounded-2xl border border-brand-gold/30 bg-surface-subtle px-4 py-6 text-center">
              <h1 className="font-heading text-lg font-semibold text-foreground">
                {r.agendaIndisponivelTitulo}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">{r.agendaIndisponivelDesc}</p>
              <Link
                href={rotas.inicio}
                className="mt-5 inline-flex items-center justify-center rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground hover:border-brand-gold/35"
              >
                {r.voltarInicio}
              </Link>
            </section>
          ) : passo === 'pronto' && confirmado ? (
            <section className="mt-8 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-brand-gold">
                <CalendarCheck className="h-5 w-5" />
                <h1 className="text-lg font-semibold italic">{r.horarioConfirmado}</h1>
              </div>

              <div className="rounded-2xl border border-border bg-surface-subtle p-4 shadow-sm">
                <p className="text-base font-semibold text-foreground">
                  {traduzirNomeServico(confirmado.servicoNome, idioma)}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {confirmado.profissionalNome} · {formatarData(confirmado.data)} ·{' '}
                  {confirmado.horario}
                </p>
                <div className="my-3 h-px bg-border" />
                <p className="text-sm text-foreground/90">
                  {confirmado.clienteNome} · {formatarTelefone(confirmado.telefone)}
                </p>
                <p className="mt-1 text-xs text-brand-gold">
                  {r.status} {confirmado.status}
                </p>
              </div>

              <BotoesCalendario
                evento={{
                  titulo: `${traduzirNomeServico(confirmado.servicoNome, idioma)} — ${barbearia.nome}`,
                  data: confirmado.data,
                  horario: confirmado.horario,
                  duracaoMinutos: confirmado.duracaoMinutos,
                  descricao: `${traduzirNomeServico(confirmado.servicoNome, idioma)} ${idioma === 'en' ? 'with' : 'com'} ${confirmado.profissionalNome}`,
                  local: endereco || undefined,
                }}
              />

              <button
                type="button"
                onClick={novaReserva}
                className="w-full rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-105"
              >
                {r.agendarOutro}
              </button>

              <button
                type="button"
                onClick={() => setModalFinalizar(true)}
                className="w-full rounded-full border border-border bg-surface-subtle px-6 py-2.5 text-sm font-medium text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
              >
                {idioma === 'en' ? 'Finish booking' : 'Finalizar reserva'}
              </button>
            </section>
          ) : (
            <>
              {/* Botão voltar nas etapas seguintes */}
              {passo !== 'servico' && (
                <button
                  type="button"
                  onClick={() => {
                    setErro('')
                    if (passo === 'profissional') setPasso('servico')
                    if (passo === 'horario') setPasso('profissional')
                    if (passo === 'dados') setPasso('horario')
                  }}
                  className="mt-5 inline-flex items-center gap-1.5 self-start text-xs font-medium text-brand-gold transition hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {r.voltar}
                </button>
              )}

              {erro && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
                >
                  {erro}
                </p>
              )}

              {/* 3 - Lista de serviços */}
              {passo === 'servico' && (
                <section className="mt-7 flex flex-col">
                  <div className="relative mb-4 flex items-end gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-medium italic text-brand-gold">{r.servicos}</h2>
                        {categoria !== 'Todos' && (
                          <span className="rounded-full border border-brand-gold/30 bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-brand-gold">
                            {r.categorias[categoria]}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 border-b border-dotted border-border" />
                    </div>

                    {/* Botão de filtro por categoria */}
                    <button
                      type="button"
                      onClick={() => setFiltroAberto((aberto) => !aberto)}
                      aria-label={r.filtrarCategorias}
                      aria-expanded={filtroAberto}
                      className={`mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                        filtroAberto || categoria !== 'Todos'
                          ? 'border-brand-gold/50 bg-brand-gold/12 text-brand-gold'
                          : 'border-border bg-surface-subtle text-brand-gold hover:border-brand-gold/35'
                      }`}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                    </button>

                    <Scissors className="mb-0.5 h-6 w-6 -rotate-45 text-brand-gold/85" />

                    {/* Menu compacto de categorias */}
                    {filtroAberto && (
                      <div
                        role="menu"
                        aria-label={r.categoriasAria}
                        className="absolute top-full right-0 z-30 mt-2 w-44 rounded-2xl border border-brand-gold/25 bg-surface-subtle/95 p-1.5 shadow-md shadow-black/20 backdrop-blur-sm"
                      >
                        {CATEGORIAS.map((cat) => {
                          const ativa = categoria === cat
                          return (
                            <button
                              key={cat}
                              type="button"
                              role="menuitemradio"
                              aria-checked={ativa}
                              onClick={() => {
                                setCategoria(cat)
                                setFiltroAberto(false)
                              }}
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                                ativa
                                  ? 'bg-brand-gold text-primary-foreground'
                                  : 'text-foreground/90 hover:bg-brand-gold/10 hover:text-brand-gold'
                              }`}
                            >
                              <span>{r.categorias[cat]}</span>
                              {ativa && <CheckCircle2 className="h-3.5 w-3.5" />}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {servicosFiltrados.length === 0 ? (
                    <p className="text-sm text-text-subtle">
                      {carregandoServicos ? r.carregandoServicos : r.nenhumServico}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {servicosVisiveis.map((item) => {
                        const Icone = iconeDoServico(item.nome)
                        const selecionado = item.id === servicoId
                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={selecionado}
                            onClick={() => escolherServico(item.id)}
                            className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3.5 text-left shadow-sm transition ${
                              selecionado
                                ? 'border-brand-gold/55 bg-surface-elevated ring-1 ring-brand-gold/30'
                                : 'border-border bg-surface-subtle hover:border-brand-gold/35 hover:bg-surface-elevated/70'
                            }`}
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center ${
                                selecionado ? 'text-brand-gold' : 'text-muted-foreground'
                              }`}
                            >
                              <Icone className="h-6 w-6 stroke-[1.5]" />
                            </div>
                            <span aria-hidden="true" className="h-9 w-px bg-brand-gold/30" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium italic text-foreground">
                                {traduzirNomeServico(item.nome, idioma)}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {item.duracaoMinutos} min · {formatarPreco(item.preco)}
                              </p>
                            </div>
                            {selecionado && (
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-gold" />
                            )}
                          </button>
                        )
                      })}

                      {servicosRestantes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setPainelTodosServicos(true)}
                          className="mt-1 flex w-full items-center justify-center gap-2 rounded-full border border-brand-gold/35 bg-surface-subtle px-4 py-3 text-xs font-semibold text-brand-gold shadow-sm transition hover:border-brand-gold/55 hover:bg-brand-gold/10"
                        >
                          <span>
                            {idioma === 'en'
                              ? `See all services (+${servicosRestantes.length})`
                              : `Ver todos os serviços (+${servicosRestantes.length})`}
                          </span>
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Endereço da barbearia */}
                  {endereco.trim() ? (
                    <div className="mt-5 rounded-2xl border border-border bg-surface-subtle p-4 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-gold/25 bg-card text-brand-gold">
                          <MapPin className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold tracking-wide text-brand-gold uppercase">
                            {idioma === 'en' ? 'Location' : 'Localização'}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {endereco}
                          </p>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-brand-gold transition hover:underline"
                          >
                            <span>
                              {idioma === 'en' ? 'Open in Google Maps' : 'Abrir no Google Maps'}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* Painel com os serviços restantes */}
                  {painelTodosServicos && servicosRestantes.length > 0 && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="titulo-todos-servicos"
                      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 px-4 pb-4 backdrop-blur-sm sm:items-center sm:pb-0"
                    >
                      <div className="relative flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-brand-gold/25 bg-card p-5 text-foreground shadow-xl shadow-black/25">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div>
                            <h3
                              id="titulo-todos-servicos"
                              className="text-base font-semibold italic text-brand-gold"
                            >
                              {idioma === 'en' ? 'More services' : 'Mais serviços'}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                              {idioma === 'en'
                                ? 'Choose an option below to continue.'
                                : 'Escolha uma das opções abaixo para continuar.'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPainelTodosServicos(false)}
                            aria-label={
                              idioma === 'en' ? 'Close services list' : 'Fechar lista de serviços'
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-surface-elevated hover:text-foreground"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
                          {servicosRestantes.map((item) => {
                            const Icone = iconeDoServico(item.nome)
                            const selecionado = item.id === servicoId
                            return (
                              <button
                                key={item.id}
                                type="button"
                                aria-pressed={selecionado}
                                onClick={() => escolherServico(item.id)}
                                className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3 text-left shadow-sm transition ${
                                  selecionado
                                    ? 'border-brand-gold/55 bg-surface-elevated ring-1 ring-brand-gold/30'
                                    : 'border-border bg-surface-subtle hover:border-brand-gold/35 hover:bg-surface-elevated/70'
                                }`}
                              >
                                <div
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center ${
                                    selecionado ? 'text-brand-gold' : 'text-muted-foreground'
                                  }`}
                                >
                                  <Icone className="h-5 w-5 stroke-[1.5]" />
                                </div>
                                <span
                                  aria-hidden="true"
                                  className="h-8 w-px bg-brand-gold/30"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-medium italic text-foreground">
                                    {traduzirNomeServico(item.nome, idioma)}
                                  </p>
                                  <p className="mt-0.5 text-xs text-muted-foreground">
                                    {item.duracaoMinutos} min · {formatarPreco(item.preco)}
                                  </p>
                                </div>
                                {selecionado && (
                                  <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-gold" />
                                )}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Etapa: Profissional */}
              {passo === 'profissional' && (
                <section className="mt-5 flex flex-col gap-3">
                  <div>
                    <h2 className="text-lg font-medium italic text-brand-gold">{r.profissional}</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">{r.escolhaProfissional}</p>
                    <p className="text-xs text-muted-foreground">{servico?.nome}</p>
                  </div>
                  {profissionais.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => escolherProfissional(item.id)}
                      className="flex w-full items-center gap-4 rounded-xl border border-border bg-surface-subtle px-4 py-3.5 text-left shadow-sm transition hover:border-brand-gold/35 hover:bg-surface-elevated/70"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-gold/35 bg-card text-brand-gold">
                        <User className="h-4 w-4" />
                      </div>
                      <span aria-hidden="true" className="h-8 w-px bg-brand-gold/30" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium italic text-foreground">{item.nome}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">Disponível para reservas</p>
                      </div>
                    </button>
                  ))}
                </section>
              )}

              {/* Etapa: Data e Horário */}
              {passo === 'horario' && (
                <section className="mt-5 flex flex-col gap-4">
                  <div>
                    <h2 className="text-lg font-medium italic text-brand-gold">{r.dataHorario}</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {servico?.nome} {v.consulta.com} {profissional?.nome} ({servico?.duracaoMinutos}{' '}
                      min)
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-xs text-muted-foreground">{r.escolhaData}</span>
                    {carregandoDatas ? (
                      <p className="text-xs text-text-subtle">{r.carregandoDatas}</p>
                    ) : datasLivres.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        {datasLivres.map((item) => {
                          const selecionada = item.data === data
                          return (
                            <button
                              key={item.data}
                              type="button"
                              aria-pressed={selecionada}
                              onClick={() => atualizarData(item.data)}
                              className={`flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-center transition ${
                                selecionada
                                  ? 'border-brand-gold bg-brand-gold text-primary-foreground shadow-sm'
                                  : 'border-border bg-surface-subtle text-foreground hover:border-brand-gold/40 hover:bg-surface-elevated/70'
                              }`}
                            >
                              <span className="text-sm font-semibold">{item.dataFormatada}</span>
                              <span
                                className={`mt-0.5 text-xs ${
                                  selecionada ? 'text-primary-foreground/85' : 'text-muted-foreground'
                                }`}
                              >
                                {item.diaSemana}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-text-subtle">
                        Não há datas disponíveis para esse serviço e profissional no momento.
                      </p>
                    )}
                  </div>

                  {data ? (
                    <div ref={secaoHorariosRef} className="flex flex-col gap-2">
                      <span className="text-xs text-muted-foreground">{r.escolhaHorario}</span>
                      {carregandoHorarios ? (
                        <p className="text-xs text-text-subtle">{r.carregandoHorarios}</p>
                      ) : horarios.length > 0 ? (
                        <div className="grid grid-cols-3 gap-2">
                          {horarios.map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => {
                                setHorario(item)
                                setErro('')
                                setPasso('dados')
                              }}
                              className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                                item === horario
                                  ? 'border-brand-gold bg-brand-gold text-primary-foreground'
                                  : 'border-border bg-surface-subtle text-foreground hover:border-brand-gold/40 hover:bg-surface-elevated/70'
                              }`}
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-text-subtle">{r.nenhumHorario}</p>
                      )}
                    </div>
                  ) : null}

                  {servico && profissional ? (
                    <ListaEsperaCliente
                      barbeariaSlug={barbearia.slug}
                      servicoId={servico.id}
                      servicoNome={traduzirNomeServico(servico.nome, idioma)}
                      profissionalId={profissional.id}
                      profissionalNome={profissional.nome}
                      dataSugerida={data || undefined}
                      nomeInicial={nome}
                      telefoneInicial={telefone}
                      destaque={
                        (!carregandoDatas && datasLivres.length === 0) ||
                        (Boolean(data) && !carregandoHorarios && horarios.length === 0)
                      }
                    />
                  ) : null}
                </section>
              )}

              {/* Etapa: Confirmar dados */}
              {passo === 'dados' && (
                <form className="mt-5 flex flex-col gap-3" onSubmit={confirmar}>
                  <div>
                    <h2 className="text-lg font-medium italic text-brand-gold">{r.seusDados}</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {servico?.nome} {v.consulta.com} {profissional?.nome},{' '}
                      {data ? formatarData(data) : data} · {horario}
                    </p>
                  </div>

                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                    {r.nome}
                    <input
                      value={nome}
                      onChange={(event) => setNome(event.target.value)}
                      autoComplete="name"
                      required
                      className="w-full rounded-xl border border-input bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground focus:border-brand-gold/60 focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                    {r.telefone}
                    <input
                      value={telefone}
                      onChange={(event) => setTelefone(event.target.value)}
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="(24) 99817-9981"
                      required
                      className="w-full rounded-xl border border-input bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground placeholder:text-text-subtle focus:border-brand-gold/60 focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                    {r.observacoes}
                    <textarea
                      value={observacoes}
                      onChange={(event) => setObservacoes(event.target.value)}
                      className="min-h-20 w-full rounded-xl border border-input bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground focus:border-brand-gold/60 focus:outline-none"
                    />
                  </label>

                  <label className="flex items-start gap-2 rounded-xl border border-border bg-surface-subtle/70 px-3 py-2.5 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 rounded border-border"
                      checked={aceitaNovidadesWhatsapp}
                      onChange={(event) => setAceitaNovidadesWhatsapp(event.target.checked)}
                    />
                    <span>{r.whatsappOptIn}</span>
                  </label>

                  <button
                    type="submit"
                    disabled={confirmando}
                    className="mt-1 w-full rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-105 disabled:opacity-60"
                  >
                    {confirmando ? r.confirmando : r.confirmar}
                  </button>
                </form>
              )}
            </>
          )}
        </main>

        {/* Janela (modal) para finalizar reserva após a confirmação */}
        {sugestaoUpsell && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-upsell"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm"
          >
            <div className="relative w-full max-w-sm rounded-3xl border border-brand-gold/30 bg-card p-6 text-foreground shadow-xl shadow-black/25">
              <button
                type="button"
                onClick={() => setSugestaoUpsell(null)}
                aria-label="Fechar"
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-surface-elevated hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>

              <span className="inline-flex rounded-full bg-brand-gold/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-brand-gold uppercase">
                {r.upsellSelo}
              </span>
              <h2
                id="titulo-modal-upsell"
                className="mt-3 text-xl font-semibold italic text-brand-gold"
              >
                {r.upsellTitulo.replace('{combo}', sugestaoUpsell.combo.nome)}
              </h2>
              <p className="mt-2 text-sm text-foreground/90">
                {r.upsellDescricao.replace(
                  '{diferenca}',
                  formatarPreco(sugestaoUpsell.combo.preco - sugestaoUpsell.original.preco),
                )}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {sugestaoUpsell.combo.duracaoMinutos} min · {formatarPreco(sugestaoUpsell.combo.preco)}
              </p>

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => confirmarServico(sugestaoUpsell.combo.id)}
                  className="w-full rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-105"
                >
                  {r.upsellAceitar.replace('{combo}', sugestaoUpsell.combo.nome)}
                </button>
                <button
                  type="button"
                  onClick={() => confirmarServico(sugestaoUpsell.original.id)}
                  className="w-full rounded-full border border-border bg-surface-subtle px-5 py-2.5 text-sm font-medium text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
                >
                  {r.upsellRecusar.replace('{servico}', sugestaoUpsell.original.nome)}
                </button>
              </div>
            </div>
          </div>
        )}

        {modalFinalizar && confirmado && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-finalizar"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm"
          >
            <div className="relative w-full max-w-sm rounded-3xl border border-brand-gold/25 bg-card p-6 text-foreground shadow-xl shadow-black/25">
              <button
                type="button"
                onClick={() => setModalFinalizar(false)}
                aria-label="Fechar janela"
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-surface-elevated hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-brand-gold/45 bg-surface-subtle text-brand-gold shadow-sm">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

                <h2
                  id="titulo-modal-finalizar"
                  className="mt-4 text-xl font-semibold italic text-brand-gold"
                >
                  Agendamento Confirmado!
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Tudo certo, {primeiroNome}. Seu horário está garantido.
                </p>
              </div>

              <div className="mt-5 space-y-2 rounded-2xl border border-border bg-surface-subtle p-4 text-sm text-foreground/90">
                <p>
                  <span className="font-semibold text-foreground">
                    {idioma === 'en' ? 'Service:' : 'Serviço:'}
                  </span>{' '}
                  {traduzirNomeServico(confirmado.servicoNome, idioma)}
                </p>
                <p>
                  <span className="font-semibold text-foreground">Data:</span>{' '}
                  <span className="capitalize">{formatarData(confirmado.data)}</span>
                </p>
                <p>
                  <span className="font-semibold text-foreground">Horário:</span> {confirmado.horario}
                </p>
                <p>
                  <span className="font-semibold text-foreground">Cliente:</span>{' '}
                  {confirmado.clienteNome}
                </p>
                <p>
                  <span className="font-semibold text-foreground">Profissional:</span>{' '}
                  {confirmado.profissionalNome}
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setModalFinalizar(false)
                    router.push(rotas.inicio)
                  }}
                  className="w-full rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-105"
                >
                  Finalizar reserva
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalFinalizar(false)
                    router.push(rotas.consultar)
                  }}
                  className="w-full rounded-full border border-border bg-surface-subtle px-5 py-2.5 text-sm font-medium text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
                >
                  {r.verMeusHorarios}
                </button>

                <button
                  type="button"
                  onClick={novaReserva}
                  className="mt-1 text-xs text-text-subtle transition hover:text-foreground"
                >
                  {r.agendarOutro}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
