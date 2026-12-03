'use client'

import { CalendarCheck, Clock, Home, Menu, ShieldCheck, User, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { cancelarReserva, consultarPorTelefone } from '@/app/acoes'
import { CHAVE_CLIENTE_INICIAL } from '@/components/pagina-inicial'
import {
  BARBEARIA_PADRAO_PUBLICA,
  chaveStorageDaBarbearia,
  rotasDaBarbearia,
} from '@/lib/tenant'
import type { AgendamentoDetalhado, BarbeariaPublica } from '@/models/tipos'
import {
  lerPoliticaMulta,
  POLITICA_MULTA_PADRAO,
  type PoliticaMultaCancelamento,
} from '@/utils/politica-multa'
import { formatarTelefone } from '@/utils/telefone'
import {
  dataHoraLocalAtual,
  dataParaDate,
  formatarData,
  formatarPreco,
  horarioJaPassou,
} from '@/utils/tempo'

const HORA_MS = 60 * 60 * 1000

const MSG_FALHA = 'Não foi possível consultar agora. Tente de novo em instantes.'

export function Consulta({
  barbearia = BARBEARIA_PADRAO_PUBLICA,
}: {
  barbearia?: BarbeariaPublica
}) {
  const rotas = rotasDaBarbearia(barbearia.slug)
  const chaveCliente = chaveStorageDaBarbearia(CHAVE_CLIENTE_INICIAL, barbearia.id)
  const itensMenu = [
    { href: rotas.inicio, rotulo: 'Início', icone: Home },
    { href: rotas.agendar, rotulo: 'Agendar horário', icone: CalendarCheck },
    { href: rotas.admin, rotulo: 'Administração', icone: ShieldCheck },
  ]
  const [menuAberto, setMenuAberto] = useState(false)
  const [nomeUsuario, setNomeUsuario] = useState('')
  const [telefone, setTelefone] = useState('')
  const [buscou, setBuscou] = useState(false)
  const [lista, setLista] = useState<AgendamentoDetalhado[]>([])
  const [erro, setErro] = useState('')
  const [paraCancelar, setParaCancelar] = useState<AgendamentoDetalhado | null>(null)
  const [cancelando, setCancelando] = useState(false)
  const [politicaMulta, setPoliticaMulta] =
    useState<PoliticaMultaCancelamento>(POLITICA_MULTA_PADRAO)

  useEffect(() => {
    setPoliticaMulta(lerPoliticaMulta(barbearia.id))
  }, [barbearia.id])

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(chaveCliente)
      if (!salvo) return
      const dados = JSON.parse(salvo) as { nome?: string; telefone?: string }
      if (dados.nome) setNomeUsuario(dados.nome)
      if (dados.telefone) {
        setTelefone(dados.telefone)
        consultarPorTelefone(dados.telefone, barbearia.slug)
          .then((encontrados) => {
            setLista(encontrados)
            setBuscou(true)
          })
          .catch(() => setErro(MSG_FALHA))
      }
    } catch {
      // ignora erro de leitura
    }
  }, [barbearia.slug, chaveCliente])

  useEffect(() => {
    if (!paraCancelar) return
    function aoPressionarTecla(event: KeyboardEvent) {
      if (event.key === 'Escape' && !cancelando) setParaCancelar(null)
    }
    window.addEventListener('keydown', aoPressionarTecla)
    return () => window.removeEventListener('keydown', aoPressionarTecla)
  }, [paraCancelar, cancelando])

  async function buscar(event: React.FormEvent) {
    event.preventDefault()
    setErro('')
    try {
      const encontrados = await consultarPorTelefone(telefone, barbearia.slug)
      setLista(encontrados)
      setBuscou(true)
      if (!nomeUsuario && encontrados[0]?.clienteNome) {
        setNomeUsuario(encontrados[0].clienteNome)
      }
    } catch {
      setErro(MSG_FALHA)
    }
  }

  async function confirmarCancelamento() {
    if (!paraCancelar) return
    setCancelando(true)
    try {
      await cancelar(paraCancelar.id)
    } finally {
      setCancelando(false)
      setParaCancelar(null)
    }
  }

  async function cancelar(id: string) {
    const { dataAtual, horaAtual } = dataHoraLocalAtual()
    const resultado = await cancelarReserva(id, dataAtual, horaAtual, barbearia.slug, telefone)
    if (!resultado.ok) {
      setErro(resultado.mensagem)
      return
    }
    setErro('')
    setLista(await consultarPorTelefone(telefone, barbearia.slug))
  }

  const nomeExibicao = nomeUsuario.trim() || lista[0]?.clienteNome || 'visitante'
  const primeiroNome = nomeExibicao.split(/\s+/)[0]

  return (
    <div className="relative flex min-h-screen items-start justify-center bg-[#25232B] px-4 py-6 text-white">
      <div className="relative flex min-h-[calc(100vh-3rem)] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#393640] shadow-2xl">
        {/* Reflexo sutil diagonal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.06] via-transparent to-black/25"
        />

        {/* Barra superior: Menu hambúrguer. A busca por telefone fica na seção Meus horários. */}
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
          {/* Saudação com nome do usuário + ícone da foto do usuário */}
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

          {/* Cabeçalho da seção Meus horários */}
          <section className="mt-7 flex flex-col">
            <div className="mb-4 flex items-end gap-2">
              <div className="flex-1">
                <h1 className="text-lg font-medium italic text-[#EBA33C]">Meus horários</h1>
                <div className="mt-1 border-b-2 border-dotted border-white/35" />
              </div>
              <Clock className="mb-0.5 h-5 w-5 text-[#EBA33C]" />
            </div>

            <form className="mb-5 flex gap-2" onSubmit={buscar}>
              <input
                type="tel"
                inputMode="tel"
                value={telefone}
                onChange={(event) => setTelefone(event.target.value)}
                placeholder="Informe o telefone usado na reserva"
                required
                className="flex-1 rounded-xl border border-white/15 bg-[#25232B] px-3.5 py-2.5 text-sm text-white placeholder:text-white/45 focus:border-[#EBA33C] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-[#EBA33C] to-[#C58A2B] px-4 py-2.5 text-sm font-semibold text-[#25232B] shadow-md shadow-[#EBA33C]/20 transition hover:brightness-105"
              >
                Consultar
              </button>
            </form>

            {erro && (
              <p
                role="alert"
                className="mb-4 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-2 text-xs text-amber-200"
              >
                {erro}
              </p>
            )}

            {buscou && lista.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-[#393640]/60 p-4 text-center text-sm text-white/70">
                Nenhum agendamento encontrado com esse telefone.
              </p>
            ) : null}

            <div className="flex flex-col gap-3">
              {lista.map((item) => {
                const podeCancelar =
                  item.status === 'Agendado' && !horarioJaPassou(item.data, item.horario)
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-white/10 bg-[#393640] p-4 shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-sm font-semibold italic text-white/95">
                        {item.servicoNome}
                      </h2>
                      <span className="rounded-full border border-[#EBA33C]/40 bg-[#25232B] px-2.5 py-0.5 text-xs font-medium text-[#EBA33C]">
                        {item.status}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-white/75">
                      {item.profissionalNome} · {formatarData(item.data)} · {item.horario}
                    </p>

                    <div className="my-2.5 h-px bg-white/10" />

                    <p className="text-xs text-white/85">
                      {item.clienteNome} · {formatarTelefone(item.telefone)} ·{' '}
                      <span className="font-medium text-[#EBA33C]">
                        {formatarPreco(item.preco)}
                      </span>
                    </p>

                    {item.observacoes ? (
                      <p className="mt-2 text-xs text-white/65">{item.observacoes}</p>
                    ) : null}

                    {podeCancelar ? (
                      <button
                        type="button"
                        onClick={() => setParaCancelar(item)}
                        className="mt-3 rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-200 transition hover:bg-red-500/25"
                      >
                        Cancelar horário
                      </button>
                    ) : null}
                  </article>
                )
              })}
            </div>
          </section>
        </main>

        {/* Rodapé com botão para voltar à tela de início */}
        <footer className="relative z-10 border-t border-white/10 bg-[#25232B]/85 px-6 py-4 backdrop-blur">
          <Link
            href={rotas.inicio}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#EBA33C]/60 bg-[#393640] px-4 py-3 text-sm font-medium text-[#EBA33C] shadow-md transition hover:border-[#EBA33C] hover:bg-[#EBA33C]/15"
          >
            <Home className="h-4 w-4" />
            <span>Voltar ao início</span>
          </Link>
        </footer>

        {/* Janela de confirmação antes de cancelar */}
        {paraCancelar && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-confirmar-cancelamento"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          >
            <div className="relative w-full max-w-sm rounded-3xl border border-[#EBA33C]/35 bg-[#393640] p-6 text-white shadow-2xl">
              <h2
                id="titulo-confirmar-cancelamento"
                className="text-xl font-semibold italic text-[#EBA33C]"
              >
                Confirmar cancelamento?
              </h2>
              <p className="mt-2 text-sm text-white/80">
                {paraCancelar.servicoNome} com {paraCancelar.profissionalNome} em{' '}
                {formatarData(paraCancelar.data)} às {paraCancelar.horario}.
              </p>
              <p className="mt-1 text-xs text-white/60">Esse horário ficará livre para outros clientes.</p>

              {politicaMulta.ativa &&
              dataParaDate(paraCancelar.data, paraCancelar.horario).getTime() - Date.now() <
                politicaMulta.horasAntecedencia * HORA_MS ? (
                <div
                  role="alert"
                  className="mt-3 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-xs font-medium text-amber-200"
                >
                  Atenção, sujeito a pagar {politicaMulta.percentual}% do valor do serviço no próximo
                  atendimento!
                </div>
              ) : null}

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={confirmarCancelamento}
                  disabled={cancelando}
                  className="w-full rounded-full bg-red-500/80 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-red-500 disabled:opacity-60"
                >
                  {cancelando ? 'Cancelando…' : 'Sim, cancelar horário'}
                </button>
                <button
                  type="button"
                  onClick={() => setParaCancelar(null)}
                  disabled={cancelando}
                  className="w-full rounded-full border border-[#EBA33C]/50 bg-[#25232B] px-5 py-2.5 text-sm font-medium text-[#EBA33C] transition hover:bg-[#EBA33C]/10 disabled:opacity-60"
                >
                  Não, voltar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
