'use client'

import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Home,
  Menu,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { carregarCatalogo, confirmarReserva, horariosParaData } from '@/app/acoes'
import { CHAVE_CLIENTE_INICIAL } from '@/components/pagina-inicial'
import type { AgendamentoDetalhado, Profissional, Servico } from '@/models/tipos'
import { formatarTelefone } from '@/utils/telefone'
import { dataHoraLocalAtual, formatarData, formatarPreco } from '@/utils/tempo'

type Passo = 'servico' | 'profissional' | 'horario' | 'dados' | 'pronto'

const ITENS_MENU = [
  { href: '/', rotulo: 'Início', icone: Home },
  { href: '/consultar', rotulo: 'Meus horários', icone: Clock },
  { href: '/admin', rotulo: 'Administração', icone: ShieldCheck },
]

function iconeDoServico(nomeServico: string) {
  const texto = nomeServico.toLowerCase()
  if (texto.includes('barba') || texto.includes('sobrancelha') || texto.includes('pigment')) {
    return Sparkles
  }
  return Scissors
}

export function Reserva() {
  const router = useRouter()
  const [pronto, setPronto] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [modalFinalizar, setModalFinalizar] = useState(false)
  const [busca, setBusca] = useState('')
  const [servicos, setServicos] = useState<Servico[]>([])
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [passo, setPasso] = useState<Passo>('servico')
  const [servicoId, setServicoId] = useState('')
  const [profissionalId, setProfissionalId] = useState('')
  const [data, setData] = useState('')
  const [horario, setHorario] = useState('')
  const [horarios, setHorarios] = useState<string[]>([])
  const [carregandoHorarios, setCarregandoHorarios] = useState(false)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [erro, setErro] = useState('')
  const [confirmado, setConfirmado] = useState<AgendamentoDetalhado | null>(null)

  useEffect(() => {
    carregarCatalogo()
      .then((catalogo) => {
        setServicos(catalogo.servicos)
        setProfissionais(catalogo.profissionais)
      })
      .catch(() => setErro('Não foi possível carregar os serviços. Atualize a página.'))
    try {
      const salvo = window.localStorage.getItem(CHAVE_CLIENTE_INICIAL)
      if (salvo) {
        const dados = JSON.parse(salvo) as { nome?: string; telefone?: string }
        if (dados.nome) setNome(dados.nome)
        if (dados.telefone) setTelefone(dados.telefone)
      }
    } catch {
      // ignora erro de leitura
    }
    setPronto(true)
  }, [])

  const servico = servicos.find((item) => item.id === servicoId)
  const profissional = profissionais.find((item) => item.id === profissionalId)
  const hoje = new Date()
  const dataMinima = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`

  const primeiroNome = nome.trim().split(/\s+/)[0] || 'visitante'

  const servicosFiltrados = servicos.filter((item) =>
    item.nome.toLowerCase().includes(busca.trim().toLowerCase()),
  )

  function escolherServico(id: string) {
    setServicoId(id)
    setHorario('')
    setErro('')
    setPasso('profissional')
  }

  function escolherProfissional(id: string) {
    setProfissionalId(id)
    setHorario('')
    setErro('')
    setPasso('horario')
  }

  async function buscarHorarios(dataEscolhida: string) {
    setCarregandoHorarios(true)
    try {
      const { dataAtual, horaAtual } = dataHoraLocalAtual()
      const livres = await horariosParaData({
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
  }

  async function confirmar(event: React.FormEvent) {
    event.preventDefault()
    const { dataAtual, horaAtual } = dataHoraLocalAtual()
    const resultado = await confirmarReserva({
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
    setConfirmado(resultado.valor)
    setPasso('pronto')
    setModalFinalizar(true)
    setErro('')
  }

  async function novaReserva() {
    setModalFinalizar(false)
    setPasso('servico')
    setServicoId('')
    setProfissionalId('')
    setData('')
    setHorario('')
    setHorarios([])
    setObservacoes('')
    setConfirmado(null)
    const catalogo = await carregarCatalogo()
    setServicos(catalogo.servicos)
    setProfissionais(catalogo.profissionais)
  }

  return (
    <div className="relative flex min-h-screen items-start justify-center bg-[#1b1922] px-4 py-6 text-white">
      <div className="relative flex min-h-[calc(100vh-3rem)] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#2e2b36] shadow-2xl">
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
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#e69b38] transition hover:bg-white/10"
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
              className="w-full rounded-full bg-white py-2 pr-10 pl-4 text-sm text-[#2e2b36] placeholder:text-[#2e2b36]/45 focus:outline-none focus:ring-2 focus:ring-[#e69b38]"
            />
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#2e2b36]/70"
            />
          </div>
        </header>

        {/* Menu suspenso */}
        {menuAberto && (
          <nav
            aria-label="Menu principal"
            className="relative z-20 mx-5 mb-2 rounded-2xl border border-[#e69b38]/30 bg-[#23202a]/95 p-2 shadow-lg backdrop-blur"
          >
            {ITENS_MENU.map((item) => {
              const Icone = item.icone
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuAberto(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/90 transition hover:bg-[#e69b38]/15 hover:text-[#f3b55a]"
                >
                  <Icone className="h-4 w-4 text-[#e69b38]" />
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
              <p className="truncate text-2xl font-medium italic text-white/95">
                Olá, {primeiroNome}
              </p>
              <div className="mt-2 h-[2px] w-44 bg-gradient-to-r from-[#e69b38] to-transparent" />
            </div>

            <div
              aria-label="Perfil do usuário"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#e69b38] bg-[#24212c] shadow-md"
            >
              <User className="h-9 w-9 fill-[#e69b38] text-[#e69b38]" />
            </div>
          </section>

          {!pronto ? (
            <p className="mt-8 text-sm text-white/60">Carregando a barbearia…</p>
          ) : passo === 'pronto' && confirmado ? (
            <section className="mt-8 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-[#e69b38]">
                <CalendarCheck className="h-5 w-5" />
                <h1 className="text-lg font-semibold italic">Horário confirmado</h1>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#3b3745] p-4 shadow-md">
                <p className="text-base font-semibold text-white">{confirmado.servicoNome}</p>
                <p className="mt-1 text-sm text-white/75">
                  {confirmado.profissionalNome} · {formatarData(confirmado.data)} ·{' '}
                  {confirmado.horario}
                </p>
                <div className="my-3 h-px bg-white/10" />
                <p className="text-sm text-white/90">
                  {confirmado.clienteNome} · {formatarTelefone(confirmado.telefone)}
                </p>
                <p className="mt-1 text-xs text-[#e69b38]">Status: {confirmado.status}</p>
              </div>

              <button
                type="button"
                onClick={novaReserva}
                className="w-full rounded-full bg-gradient-to-r from-[#e69b38] to-[#f0ad4e] px-6 py-3 text-sm font-semibold text-[#1b1922] shadow-lg shadow-[#e69b38]/25 transition hover:brightness-105"
              >
                Fazer outra reserva
              </button>

              <button
                type="button"
                onClick={() => setModalFinalizar(true)}
                className="w-full rounded-full border border-[#e69b38]/50 bg-[#23202a] px-6 py-2.5 text-sm font-medium text-[#e69b38] transition hover:bg-[#e69b38]/10"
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
                  className="mt-5 inline-flex items-center gap-1.5 self-start text-xs font-medium text-[#e69b38] transition hover:underline"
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
                  <div className="mb-4 flex items-end gap-2">
                    <div className="flex-1">
                      <h2 className="text-lg font-medium italic text-[#e69b38]">Serviços</h2>
                      <div className="mt-1 border-b-2 border-dotted border-white/35" />
                    </div>
                    <Scissors className="mb-0.5 h-6 w-6 -rotate-45 text-[#e69b38]" />
                  </div>

                  {servicosFiltrados.length === 0 ? (
                    <p className="text-sm text-white/60">Nenhum serviço encontrado.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {servicosFiltrados.map((item) => {
                        const Icone = iconeDoServico(item.nome)
                        const selecionado = item.id === servicoId
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => escolherServico(item.id)}
                            className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3.5 text-left shadow-md transition ${
                              selecionado
                                ? 'border-[#e69b38] bg-[#433e4e]'
                                : 'border-white/5 bg-[#3b3745] hover:border-[#e69b38]/50 hover:bg-[#433e4e]'
                            }`}
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center text-white/80">
                              <Icone className="h-6 w-6 stroke-[1.5]" />
                            </div>
                            <span aria-hidden="true" className="h-9 w-[1.5px] bg-[#e69b38]/60" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium italic text-white/95">
                                {item.nome}
                              </p>
                              <p className="mt-0.5 text-xs text-white/60">
                                {item.duracaoMinutos} min · {formatarPreco(item.preco)}
                              </p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* Etapa: Profissional */}
              {passo === 'profissional' && (
                <section className="mt-5 flex flex-col gap-3">
                  <div>
                    <h2 className="text-lg font-medium italic text-[#e69b38]">Profissional</h2>
                    <p className="mt-0.5 text-xs text-white/65">{servico?.nome}</p>
                  </div>
                  {profissionais.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => escolherProfissional(item.id)}
                      className="flex w-full items-center gap-4 rounded-xl border border-white/5 bg-[#3b3745] px-4 py-3.5 text-left shadow-md transition hover:border-[#e69b38]/50 hover:bg-[#433e4e]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e69b38]/70 bg-[#24212c] text-[#e69b38]">
                        <User className="h-4 w-4" />
                      </div>
                      <span aria-hidden="true" className="h-8 w-[1.5px] bg-[#e69b38]/60" />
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
                    <h2 className="text-lg font-medium italic text-[#e69b38]">Data e horário</h2>
                    <p className="mt-0.5 text-xs text-white/65">
                      {servico?.nome} com {profissional?.nome} ({servico?.duracaoMinutos} min)
                    </p>
                  </div>

                  <label className="flex flex-col gap-1.5 text-xs text-white/75">
                    Escolha a data
                    <input
                      type="date"
                      min={dataMinima}
                      value={data}
                      onChange={(event) => atualizarData(event.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#23202a] px-3.5 py-2.5 text-sm text-white focus:border-[#e69b38] focus:outline-none [color-scheme:dark]"
                    />
                  </label>

                  {data ? (
                    carregandoHorarios ? (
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
                                ? 'border-[#e69b38] bg-[#e69b38] text-[#1b1922]'
                                : 'border-white/10 bg-[#3b3745] text-white hover:border-[#e69b38]/60'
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
                    )
                  ) : null}
                </section>
              )}

              {/* Etapa: Confirmar dados */}
              {passo === 'dados' && (
                <form className="mt-5 flex flex-col gap-3" onSubmit={confirmar}>
                  <div>
                    <h2 className="text-lg font-medium italic text-[#e69b38]">Seus dados</h2>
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
                      className="w-full rounded-xl border border-white/15 bg-[#23202a] px-3.5 py-2.5 text-sm text-white focus:border-[#e69b38] focus:outline-none"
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
                      className="w-full rounded-xl border border-white/15 bg-[#23202a] px-3.5 py-2.5 text-sm text-white focus:border-[#e69b38] focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs text-white/75">
                    Observação
                    <textarea
                      value={observacoes}
                      onChange={(event) => setObservacoes(event.target.value)}
                      className="min-h-20 w-full rounded-xl border border-white/15 bg-[#23202a] px-3.5 py-2.5 text-sm text-white focus:border-[#e69b38] focus:outline-none"
                    />
                  </label>

                  <button
                    type="submit"
                    className="mt-1 w-full rounded-full bg-gradient-to-r from-[#e69b38] to-[#f0ad4e] px-6 py-3 text-sm font-semibold text-[#1b1922] shadow-lg shadow-[#e69b38]/25 transition hover:brightness-105"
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
            <div className="relative w-full max-w-sm rounded-3xl border border-[#e69b38]/35 bg-[#2e2b36] p-6 text-white shadow-2xl">
              <button
                type="button"
                onClick={() => setModalFinalizar(false)}
                aria-label="Fechar janela"
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#e69b38] bg-[#24212c] text-[#e69b38] shadow-md">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

                <h2
                  id="titulo-modal-finalizar"
                  className="mt-4 text-xl font-semibold italic text-[#e69b38]"
                >
                  Reserva confirmada!
                </h2>
                <p className="mt-1 text-xs text-white/70">
                  Tudo certo, {primeiroNome}. Seu horário está garantido.
                </p>
              </div>

              <div className="mt-5 rounded-2xl border border-white/10 bg-[#3b3745] p-4 text-sm">
                <p className="font-semibold text-white">{confirmado.servicoNome}</p>
                <p className="mt-1 text-xs text-white/75">
                  {confirmado.profissionalNome} · {formatarData(confirmado.data)} ·{' '}
                  {confirmado.horario}
                </p>
                <div className="my-2.5 h-px bg-white/10" />
                <p className="text-xs text-white/90">
                  {confirmado.clienteNome} · {formatarTelefone(confirmado.telefone)}
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setModalFinalizar(false)
                    router.push('/')
                  }}
                  className="w-full rounded-full bg-gradient-to-r from-[#e69b38] to-[#f0ad4e] px-5 py-3 text-sm font-semibold text-[#1b1922] shadow-lg shadow-[#e69b38]/25 transition hover:brightness-105"
                >
                  Finalizar reserva
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalFinalizar(false)
                    router.push('/consultar')
                  }}
                  className="w-full rounded-full border border-[#e69b38]/50 bg-[#23202a] px-5 py-2.5 text-sm font-medium text-[#e69b38] transition hover:bg-[#e69b38]/10"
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
