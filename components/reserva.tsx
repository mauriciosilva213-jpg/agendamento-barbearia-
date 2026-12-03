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
import { CHAVE_CLIENTE_INICIAL } from '@/components/pagina-inicial'
import {
  BARBEARIA_PADRAO_PUBLICA,
  chaveStorageDaBarbearia,
  rotasDaBarbearia,
} from '@/lib/tenant'
import type { AgendamentoDetalhado, BarbeariaPublica, Profissional, Servico } from '@/models/tipos'
import type { DataDisponivel } from '@/services/agenda'
import { formatarTelefone } from '@/utils/telefone'
import { dataHoraLocalAtual, formatarData, formatarPreco } from '@/utils/tempo'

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
  const router = useRouter()
  const rotas = rotasDaBarbearia(barbearia.slug)
  const chaveCliente = chaveStorageDaBarbearia(CHAVE_CLIENTE_INICIAL, barbearia.id)
  const itensMenu = [
    { href: rotas.inicio, rotulo: 'Início', icone: Home },
    { href: rotas.consultar, rotulo: 'Meus horários', icone: Clock },
    { href: rotas.admin, rotulo: 'Administração', icone: ShieldCheck },
  ]
  const [pronto, setPronto] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [modalFinalizar, setModalFinalizar] = useState(false)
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

  useEffect(() => {
    carregarCatalogo(barbearia.slug)
      .then((catalogo) => {
        setServicos(catalogo.servicos)
        setProfissionais(catalogo.profissionais)
        setEndereco(catalogo.endereco)
      })
      .catch(() => setErro('Não foi possível carregar os serviços. Atualize a página.'))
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

  const primeiroNome = nome.trim().split(/\s+/)[0] || 'visitante'

  const servicosFiltrados = servicos.filter((item) => {
    const bateBusca = item.nome.toLowerCase().includes(busca.trim().toLowerCase())
    const bateCategoria = categoria === 'Todos' || categoriaDoServico(item.nome) === categoria
    return bateBusca && bateCategoria
  })

  const servicosVisiveis = servicosFiltrados.slice(0, LIMITE_INICIAL_SERVICOS)
  const servicosRestantes = servicosFiltrados.slice(LIMITE_INICIAL_SERVICOS)

  function escolherServico(id: string) {
    setServicoId(id)
    setHorario('')
    setErro('')
    setPainelTodosServicos(false)
    setFiltroAberto(false)
    setPasso('profissional')
  }

  async function escolherProfissional(id: string) {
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
        servicoId,
        profissionalId: id,
        dataAtual,
        horaAtual,
      })
      setDatasLivres(disponiveis)
    } catch {
      setErro('Não foi possível carregar as datas disponíveis. Tente de novo.')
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
      setErro('Não foi possível buscar os horários. Tente de novo.')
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
      setConfirmado(resultado.valor)
      setPasso('pronto')
      setModalFinalizar(true)
      setErro('')
    } catch {
      setErro('Não foi possível confirmar o agendamento agora. Tente novamente.')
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
    <div className="relative flex min-h-screen items-start justify-center bg-[#25232B] px-4 py-6 text-white">
      <div className="relative flex min-h-[calc(100vh-3rem)] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#393640] shadow-2xl">
        {/* Reflexo sutil diagonal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.06] via-transparent to-black/25"
        />

        {/* Barra superior: Menu hambúrguer + Barra de busca */}
        <header className="relative z-20 flex items-center gap-3 px-6 pt-6 pb-3">
          <button
            type="button"
            onClick={() => setMenuAberto((aberto) => !aberto)}
            aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuAberto}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#EBA33C] transition hover:bg-white/10"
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
              placeholder="Buscar serviço..."
              aria-label="Buscar serviço"
              className="w-full rounded-full bg-white py-2 pr-10 pl-4 text-sm text-[#393640] placeholder:text-[#393640]/45 focus:outline-none focus:ring-2 focus:ring-[#EBA33C]"
            />
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#393640]/70"
            />
          </div>
        </header>

        {/* Menu suspenso */}
        {menuAberto && (
          <nav
            aria-label="Menu principal"
            className="relative z-20 mx-5 mb-2 rounded-2xl border border-[#EBA33C]/30 bg-[#25232B]/95 p-2 shadow-lg backdrop-blur"
          >
            {itensMenu.map((item) => {
              const Icone = item.icone
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuAberto(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/90 transition hover:bg-[#EBA33C]/15 hover:text-[#EBA33C]"
                >
                  <Icone className="h-4 w-4 text-[#EBA33C]" />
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
                <span className="font-heading mb-1.5 inline-flex items-center rounded-full border border-[#EBA33C]/60 bg-[#25232B] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#EBA33C] uppercase">
                  Demo
                </span>
              )}
              <p className="font-heading truncate text-2xl font-semibold italic text-white/95">
                Olá, {primeiroNome}
              </p>
              <div className="mt-2 h-[2px] w-44 bg-gradient-to-r from-[#EBA33C] to-transparent" />
            </div>

            <div
              aria-label="Perfil do usuário"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#EBA33C] bg-[#25232B] shadow-md"
            >
              <User className="h-9 w-9 fill-[#EBA33C] text-[#EBA33C]" />
            </div>
          </section>

          {!pronto ? (
            <p className="mt-8 text-sm text-white/60">Carregando a barbearia…</p>
          ) : passo === 'pronto' && confirmado ? (
            <section className="mt-8 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-[#EBA33C]">
                <CalendarCheck className="h-5 w-5" />
                <h1 className="text-lg font-semibold italic">Horário confirmado</h1>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#393640] p-4 shadow-md">
                <p className="text-base font-semibold text-white">{confirmado.servicoNome}</p>
                <p className="mt-1 text-sm text-white/75">
                  {confirmado.profissionalNome} · {formatarData(confirmado.data)} ·{' '}
                  {confirmado.horario}
                </p>
                <div className="my-3 h-px bg-white/10" />
                <p className="text-sm text-white/90">
                  {confirmado.clienteNome} · {formatarTelefone(confirmado.telefone)}
                </p>
                <p className="mt-1 text-xs text-[#EBA33C]">Status: {confirmado.status}</p>
              </div>

              <button
                type="button"
                onClick={novaReserva}
                className="w-full rounded-full bg-gradient-to-r from-[#EBA33C] to-[#C58A2B] px-6 py-3 text-sm font-semibold text-[#25232B] shadow-lg shadow-[#EBA33C]/25 transition hover:brightness-105"
              >
                Fazer outra reserva
              </button>

              <button
                type="button"
                onClick={() => setModalFinalizar(true)}
                className="w-full rounded-full border border-[#EBA33C]/50 bg-[#25232B] px-6 py-2.5 text-sm font-medium text-[#EBA33C] transition hover:bg-[#EBA33C]/10"
              >
                Finalizar reserva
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
                  className="mt-5 inline-flex items-center gap-1.5 self-start text-xs font-medium text-[#EBA33C] transition hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Voltar
                </button>
              )}

              {erro && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-2 text-xs text-amber-200"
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
                        <h2 className="text-lg font-medium italic text-[#EBA33C]">Serviços</h2>
                        {categoria !== 'Todos' && (
                          <span className="rounded-full border border-[#EBA33C]/40 bg-[#25232B] px-2 py-0.5 text-[11px] font-medium text-[#EBA33C]">
                            {categoria}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 border-b-2 border-dotted border-white/35" />
                    </div>

                    {/* Botão de filtro por categoria */}
                    <button
                      type="button"
                      onClick={() => setFiltroAberto((aberto) => !aberto)}
                      aria-label="Filtrar serviços por categoria"
                      aria-expanded={filtroAberto}
                      className={`mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                        filtroAberto || categoria !== 'Todos'
                          ? 'border-[#EBA33C] bg-[#EBA33C]/15 text-[#EBA33C]'
                          : 'border-white/10 bg-[#25232B] text-[#EBA33C] hover:border-[#EBA33C]/50'
                      }`}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                    </button>

                    <Scissors className="mb-0.5 h-6 w-6 -rotate-45 text-[#EBA33C]" />

                    {/* Menu compacto de categorias */}
                    {filtroAberto && (
                      <div
                        role="menu"
                        aria-label="Categorias de serviços"
                        className="absolute top-full right-0 z-30 mt-2 w-44 rounded-2xl border border-[#EBA33C]/35 bg-[#25232B]/95 p-1.5 shadow-xl backdrop-blur"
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
                                  ? 'bg-[#EBA33C] text-[#25232B]'
                                  : 'text-white/85 hover:bg-[#EBA33C]/15 hover:text-[#EBA33C]'
                              }`}
                            >
                              <span>{cat}</span>
                              {ativa && <CheckCircle2 className="h-3.5 w-3.5" />}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {servicosFiltrados.length === 0 ? (
                    <p className="text-sm text-white/60">
                      {carregandoServicos ? 'Carregando serviços…' : 'Nenhum serviço encontrado.'}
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
                            className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3.5 text-left shadow-md transition ${
                              selecionado
                                ? 'border-[#EBA33C] bg-[#393640] ring-1 ring-[#EBA33C]/60'
                                : 'border-white/5 bg-[#393640] hover:border-[#EBA33C]/50 hover:bg-[#393640]'
                            }`}
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center ${
                                selecionado ? 'text-[#EBA33C]' : 'text-white/80'
                              }`}
                            >
                              <Icone className="h-6 w-6 stroke-[1.5]" />
                            </div>
                            <span aria-hidden="true" className="h-9 w-[1.5px] bg-[#EBA33C]/60" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium italic text-white/95">
                                {item.nome}
                              </p>
                              <p className="mt-0.5 text-xs text-white/60">
                                {item.duracaoMinutos} min · {formatarPreco(item.preco)}
                              </p>
                            </div>
                            {selecionado && (
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#EBA33C]" />
                            )}
                          </button>
                        )
                      })}

                      {servicosRestantes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setPainelTodosServicos(true)}
                          className="mt-1 flex w-full items-center justify-center gap-2 rounded-full border border-[#EBA33C]/60 bg-[#25232B] px-4 py-3 text-xs font-semibold text-[#EBA33C] shadow-md transition hover:border-[#EBA33C] hover:bg-[#EBA33C]/15"
                        >
                          <span>
                            Ver todos os serviços (+{servicosRestantes.length})
                          </span>
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Endereço da barbearia */}
                  {endereco.trim() ? (
                    <div className="mt-5 rounded-2xl border border-[#EBA33C]/35 bg-[#25232B]/90 p-4 shadow-md">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EBA33C]/40 bg-[#393640] text-[#EBA33C]">
                          <MapPin className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold tracking-wide text-[#EBA33C] uppercase">
                            Localização
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-white/85">
                            {endereco}
                          </p>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#EBA33C] transition hover:underline"
                          >
                            <span>Abrir no Google Maps</span>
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
                      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-4 pb-4 backdrop-blur-sm sm:items-center sm:pb-0"
                    >
                      <div className="relative flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#EBA33C]/40 bg-[#393640] p-5 text-white shadow-2xl">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div>
                            <h3
                              id="titulo-todos-servicos"
                              className="text-base font-semibold italic text-[#EBA33C]"
                            >
                              Mais serviços
                            </h3>
                            <p className="text-xs text-white/60">
                              Escolha uma das opções abaixo para continuar.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPainelTodosServicos(false)}
                            aria-label="Fechar lista de serviços"
                            className="flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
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
                                className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3 text-left shadow-md transition ${
                                  selecionado
                                    ? 'border-[#EBA33C] bg-[#393640] ring-1 ring-[#EBA33C]/60'
                                    : 'border-white/5 bg-[#393640] hover:border-[#EBA33C]/50 hover:bg-[#393640]'
                                }`}
                              >
                                <div
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center ${
                                    selecionado ? 'text-[#EBA33C]' : 'text-white/80'
                                  }`}
                                >
                                  <Icone className="h-5 w-5 stroke-[1.5]" />
                                </div>
                                <span
                                  aria-hidden="true"
                                  className="h-8 w-[1.5px] bg-[#EBA33C]/60"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-medium italic text-white/95">
                                    {item.nome}
                                  </p>
                                  <p className="mt-0.5 text-xs text-white/60">
                                    {item.duracaoMinutos} min · {formatarPreco(item.preco)}
                                  </p>
                                </div>
                                {selecionado && (
                                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#EBA33C]" />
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
                    <h2 className="text-lg font-medium italic text-[#EBA33C]">Profissional</h2>
                    <p className="mt-0.5 text-xs text-white/65">{servico?.nome}</p>
                  </div>
                  {profissionais.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => escolherProfissional(item.id)}
                      className="flex w-full items-center gap-4 rounded-xl border border-white/5 bg-[#393640] px-4 py-3.5 text-left shadow-md transition hover:border-[#EBA33C]/50 hover:bg-[#393640]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EBA33C]/70 bg-[#25232B] text-[#EBA33C]">
                        <User className="h-4 w-4" />
                      </div>
                      <span aria-hidden="true" className="h-8 w-[1.5px] bg-[#EBA33C]/60" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium italic text-white/95">{item.nome}</p>
                        <p className="mt-0.5 text-xs text-white/60">Disponível para reservas</p>
                      </div>
                    </button>
                  ))}
                </section>
              )}

              {/* Etapa: Data e Horário */}
              {passo === 'horario' && (
                <section className="mt-5 flex flex-col gap-4">
                  <div>
                    <h2 className="text-lg font-medium italic text-[#EBA33C]">Data e horário</h2>
                    <p className="mt-0.5 text-xs text-white/65">
                      {servico?.nome} com {profissional?.nome} ({servico?.duracaoMinutos} min)
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-xs text-white/75">Escolha a data</span>
                    {carregandoDatas ? (
                      <p className="text-xs text-white/60">Buscando datas disponíveis…</p>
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
                                  ? 'border-[#EBA33C] bg-[#EBA33C] text-[#25232B] shadow-md shadow-[#EBA33C]/20'
                                  : 'border-white/10 bg-[#393640] text-white hover:border-[#EBA33C]/60'
                              }`}
                            >
                              <span className="text-sm font-semibold">{item.dataFormatada}</span>
                              <span
                                className={`mt-0.5 text-xs ${
                                  selecionada ? 'text-[#25232B]/85' : 'text-white/65'
                                }`}
                              >
                                {item.diaSemana}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-white/60">
                        Não há datas disponíveis para esse serviço e profissional no momento.
                      </p>
                    )}
                  </div>

                  {data ? (
                    <div ref={secaoHorariosRef} className="flex flex-col gap-2">
                      <span className="text-xs text-white/75">Horários disponíveis</span>
                      {carregandoHorarios ? (
                        <p className="text-xs text-white/60">Buscando horários…</p>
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
                                  ? 'border-[#EBA33C] bg-[#EBA33C] text-[#25232B]'
                                  : 'border-white/10 bg-[#393640] text-white hover:border-[#EBA33C]/60'
                              }`}
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-white/60">
                          Não há horário livre neste dia para esse serviço.
                        </p>
                      )}
                    </div>
                  ) : null}
                </section>
              )}

              {/* Etapa: Confirmar dados */}
              {passo === 'dados' && (
                <form className="mt-5 flex flex-col gap-3" onSubmit={confirmar}>
                  <div>
                    <h2 className="text-lg font-medium italic text-[#EBA33C]">Seus dados</h2>
                    <p className="mt-0.5 text-xs text-white/65">
                      {servico?.nome} com {profissional?.nome}, {data ? formatarData(data) : data}{' '}
                      às {horario}.
                    </p>
                  </div>

                  <label className="flex flex-col gap-1 text-xs text-white/75">
                    Nome
                    <input
                      value={nome}
                      onChange={(event) => setNome(event.target.value)}
                      autoComplete="name"
                      required
                      className="w-full rounded-xl border border-white/15 bg-[#25232B] px-3.5 py-2.5 text-sm text-white focus:border-[#EBA33C] focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs text-white/75">
                    Telefone
                    <input
                      value={telefone}
                      onChange={(event) => setTelefone(event.target.value)}
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="(24) 99817-9981"
                      required
                      className="w-full rounded-xl border border-white/15 bg-[#25232B] px-3.5 py-2.5 text-sm text-white focus:border-[#EBA33C] focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs text-white/75">
                    Observação
                    <textarea
                      value={observacoes}
                      onChange={(event) => setObservacoes(event.target.value)}
                      className="min-h-20 w-full rounded-xl border border-white/15 bg-[#25232B] px-3.5 py-2.5 text-sm text-white focus:border-[#EBA33C] focus:outline-none"
                    />
                  </label>

                  <button
                    type="submit"
                    className="mt-1 w-full rounded-full bg-gradient-to-r from-[#EBA33C] to-[#C58A2B] px-6 py-3 text-sm font-semibold text-[#25232B] shadow-lg shadow-[#EBA33C]/25 transition hover:brightness-105"
                  >
                    Confirmar agendamento
                  </button>
                </form>
              )}
            </>
          )}
        </main>

        {/* Janela (modal) para finalizar reserva após a confirmação */}
        {modalFinalizar && confirmado && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-finalizar"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          >
            <div className="relative w-full max-w-sm rounded-3xl border border-[#EBA33C]/35 bg-[#393640] p-6 text-white shadow-2xl">
              <button
                type="button"
                onClick={() => setModalFinalizar(false)}
                aria-label="Fechar janela"
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#EBA33C] bg-[#25232B] text-[#EBA33C] shadow-md">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

                <h2
                  id="titulo-modal-finalizar"
                  className="mt-4 text-xl font-semibold italic text-[#EBA33C]"
                >
                  Agendamento Confirmado!
                </h2>
                <p className="mt-1 text-xs text-white/70">
                  Tudo certo, {primeiroNome}. Seu horário está garantido.
                </p>
              </div>

              <div className="mt-5 space-y-2 rounded-2xl border border-white/10 bg-[#393640] p-4 text-sm text-white/90">
                <p>
                  <span className="font-semibold text-white">Serviço:</span>{' '}
                  {confirmado.servicoNome}
                </p>
                <p>
                  <span className="font-semibold text-white">Data:</span>{' '}
                  <span className="capitalize">{formatarData(confirmado.data)}</span>
                </p>
                <p>
                  <span className="font-semibold text-white">Horário:</span> {confirmado.horario}
                </p>
                <p>
                  <span className="font-semibold text-white">Cliente:</span>{' '}
                  {confirmado.clienteNome}
                </p>
                <p>
                  <span className="font-semibold text-white">Profissional:</span>{' '}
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
                  className="w-full rounded-full bg-gradient-to-r from-[#EBA33C] to-[#C58A2B] px-5 py-3 text-sm font-semibold text-[#25232B] shadow-lg shadow-[#EBA33C]/25 transition hover:brightness-105"
                >
                  Finalizar reserva
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalFinalizar(false)
                    router.push(rotas.consultar)
                  }}
                  className="w-full rounded-full border border-[#EBA33C]/50 bg-[#25232B] px-5 py-2.5 text-sm font-medium text-[#EBA33C] transition hover:bg-[#EBA33C]/10"
                >
                  Ver meus horários
                </button>

                <button
                  type="button"
                  onClick={novaReserva}
                  className="mt-1 text-xs text-white/60 transition hover:text-white"
                >
                  Fazer outra reserva
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
