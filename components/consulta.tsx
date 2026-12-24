'use client'

import { CalendarCheck, Clock, Home, Menu, RefreshCw, ShieldCheck, Star, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { BotoesCalendario } from '@/components/botoes-calendario'

import {
  cancelarReserva,
  consultarPorTelefone,
  listarAvaliacoesDoTelefone,
} from '@/app/acoes'
import { ModalAvaliacaoAtendimento } from '@/components/avaliacao-atendimento'
import { useIdioma } from '@/components/provedor-idioma'
import { SeletorIdioma } from '@/components/seletor-idioma'
import { FotoCliente } from '@/components/foto-cliente'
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

export function Consulta({
  barbearia = BARBEARIA_PADRAO_PUBLICA,
}: {
  barbearia?: BarbeariaPublica
}) {
  const { vitrine } = useIdioma()
  const v = vitrine
  const c = vitrine.consulta
  const rotas = rotasDaBarbearia(barbearia.slug)
  const router = useRouter()
  const chaveCliente = chaveStorageDaBarbearia(CHAVE_CLIENTE_INICIAL, barbearia.id)
  const itensMenu = [
    { href: rotas.inicio, rotulo: v.menu.inicio, icone: Home },
    { href: rotas.agendar, rotulo: v.menu.agendar, icone: CalendarCheck },
    { href: rotas.admin, rotulo: v.menu.administracao, icone: ShieldCheck },
  ]
  const [menuAberto, setMenuAberto] = useState(false)
  const [nomeUsuario, setNomeUsuario] = useState('')
  const [telefone, setTelefone] = useState('')
  const [buscou, setBuscou] = useState(false)
  const [lista, setLista] = useState<AgendamentoDetalhado[]>([])
  const [erro, setErro] = useState('')
  const [paraCancelar, setParaCancelar] = useState<AgendamentoDetalhado | null>(null)
  const [remarcarAposCancelar, setRemarcarAposCancelar] = useState(false)
  const [paraAvaliar, setParaAvaliar] = useState<AgendamentoDetalhado | null>(null)
  const [idsAvaliados, setIdsAvaliados] = useState<string[]>([])
  const [cancelando, setCancelando] = useState(false)
  const [politicaMulta, setPoliticaMulta] =
    useState<PoliticaMultaCancelamento>(POLITICA_MULTA_PADRAO)

  async function carregarAvaliacoes(telefoneConsulta: string) {
    try {
      const ids = await listarAvaliacoesDoTelefone(telefoneConsulta, barbearia.slug)
      setIdsAvaliados(ids)
    } catch {
      setIdsAvaliados([])
    }
  }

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
          .then(async (encontrados) => {
            setLista(encontrados)
            setBuscou(true)
            await carregarAvaliacoes(dados.telefone as string)
          })
          .catch(() => setErro(c.falha))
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
      await carregarAvaliacoes(telefone)
      if (!nomeUsuario && encontrados[0]?.clienteNome) {
        setNomeUsuario(encontrados[0].clienteNome)
      }
    } catch {
      setErro(c.falha)
    }
  }

  async function confirmarCancelamento() {
    if (!paraCancelar) return
    const alvo = paraCancelar
    const deveRemarcar = remarcarAposCancelar
    setCancelando(true)
    try {
      const ok = await cancelar(alvo.id)
      if (ok && deveRemarcar) {
        const qs = new URLSearchParams({
          servico: alvo.servicoId,
          profissional: alvo.profissionalId,
        })
        router.push(`${rotas.agendar}?${qs.toString()}`)
      }
    } finally {
      setCancelando(false)
      setParaCancelar(null)
      setRemarcarAposCancelar(false)
    }
  }

  async function cancelar(id: string): Promise<boolean> {
    const { dataAtual, horaAtual } = dataHoraLocalAtual()
    const resultado = await cancelarReserva(id, dataAtual, horaAtual, barbearia.slug, telefone)
    if (!resultado.ok) {
      setErro(resultado.mensagem)
      return false
    }
    setErro('')
    setLista(await consultarPorTelefone(telefone, barbearia.slug))
    return true
  }

  const nomeExibicao = nomeUsuario.trim() || lista[0]?.clienteNome || c.visitante
  const primeiroNome = nomeExibicao.split(/\s+/)[0]

  return (
    <div className="relative flex min-h-screen items-start justify-center bg-background px-4 py-6 text-foreground">
      <div className="relative flex min-h-[calc(100vh-3rem)] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-lg shadow-black/20">
        {/* Reflexo sutil diagonal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-white/[0.03] via-transparent to-black/10"
        />

        {/* Barra superior: Menu hambúrguer. A busca por telefone fica na seção Meus horários. */}
        <header className="relative z-20 flex items-center justify-between gap-3 px-6 pt-6 pb-3">
          <button
            type="button"
            onClick={() => setMenuAberto((aberto) => !aberto)}
            aria-label={menuAberto ? v.menu.fechar : v.menu.abrir}
            aria-expanded={menuAberto}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand-gold transition hover:bg-surface-elevated/70"
          >
            {menuAberto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          <SeletorIdioma />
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
          {/* Saudação com nome do usuário + ícone da foto do usuário */}
          <section className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              {barbearia.ficticia && (
                <span className="font-heading mb-1.5 inline-flex items-center rounded-full border border-brand-gold/40 bg-surface-subtle px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-brand-gold uppercase">
                  {v.inicio.demo}
                </span>
              )}
              <p className="font-heading truncate text-2xl font-semibold italic text-foreground">
                {c.ola.replace('{nome}', primeiroNome)}
              </p>
              <div className="mt-2 h-[1.5px] w-44 bg-gradient-to-r from-brand-gold/70 to-transparent" />
            </div>

            <FotoCliente nome={nomeUsuario} telefone={telefone} tamanho="lg" />
          </section>

          {/* Cabeçalho da seção Meus horários */}
          <section className="mt-7 flex flex-col">
            <div className="mb-4 flex items-end gap-2">
              <div className="flex-1">
                <h1 className="text-lg font-medium italic text-brand-gold">{c.titulo}</h1>
                <div className="mt-1 border-b border-dotted border-border" />
              </div>
              <Clock className="mb-0.5 h-5 w-5 text-brand-gold/85" />
            </div>

            <form className="mb-5 flex gap-2" onSubmit={buscar}>
              <input
                type="tel"
                inputMode="tel"
                value={telefone}
                onChange={(event) => setTelefone(event.target.value)}
                placeholder={c.placeholderTelefone}
                required
                className="flex-1 rounded-xl border border-input bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground placeholder:text-text-subtle focus:border-brand-gold/60 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-105"
              >
                {c.buscar}
              </button>
            </form>

            {erro && (
              <p
                role="alert"
                className="mb-4 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
              >
                {erro}
              </p>
            )}

            {buscou && lista.length === 0 ? (
              <p className="rounded-xl border border-border bg-surface-subtle p-4 text-center text-sm text-muted-foreground">
                {c.vazio}
              </p>
            ) : null}

            <div className="flex flex-col gap-3">
              {lista.map((item) => {
                const podeCancelar =
                  item.status === 'Agendado' && !horarioJaPassou(item.data, item.horario)
                const jaAvaliado = idsAvaliados.includes(item.id)
                const podeAvaliar = item.status === 'Concluído' && !jaAvaliado
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-border bg-surface-subtle p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-sm font-semibold italic text-foreground">
                        {item.servicoNome}
                      </h2>
                      <span className="rounded-full border border-brand-gold/30 bg-card px-2.5 py-0.5 text-xs font-medium text-brand-gold">
                        {item.status}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {item.profissionalNome} · {formatarData(item.data)} · {item.horario}
                    </p>

                    <div className="my-2.5 h-px bg-border" />

                    <p className="text-xs text-foreground/90">
                      {item.clienteNome} · {formatarTelefone(item.telefone)} ·{' '}
                      <span className="font-medium text-brand-gold">
                        {formatarPreco(item.preco)}
                      </span>
                    </p>

                    {item.observacoes ? (
                      <p className="mt-2 text-xs text-muted-foreground">{item.observacoes}</p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {podeCancelar ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setRemarcarAposCancelar(true)
                              setParaCancelar(item)
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-gold/35 bg-brand-gold/12 px-3 py-1.5 text-xs font-medium text-brand-gold transition hover:bg-brand-gold/20"
                          >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            Remarcar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRemarcarAposCancelar(false)
                              setParaCancelar(item)
                            }}
                            className="rounded-lg border border-red-400/35 bg-red-500/12 px-3 py-1.5 text-xs font-medium text-red-200 transition hover:bg-red-500/20"
                          >
                            {c.cancelar}
                          </button>
                          <BotoesCalendario
                            compacto
                            evento={{
                              titulo: `${item.servicoNome} — ${barbearia.nome}`,
                              data: item.data,
                              horario: item.horario,
                              duracaoMinutos: item.duracaoMinutos,
                              descricao: `${item.servicoNome} com ${item.profissionalNome}`,
                              local: barbearia.nome,
                            }}
                          />
                        </>
                      ) : (
                        <Link
                          href={`${rotas.agendar}?servico=${encodeURIComponent(item.servicoId)}&profissional=${encodeURIComponent(item.profissionalId)}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-gold/35 bg-brand-gold/12 px-3 py-1.5 text-xs font-medium text-brand-gold transition hover:bg-brand-gold/20"
                        >
                          <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Agendar novamente
                        </Link>
                      )}
                      {podeAvaliar ? (
                        <button
                          type="button"
                          onClick={() => setParaAvaliar(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-gold/35 bg-brand-gold/12 px-3 py-1.5 text-xs font-medium text-brand-gold transition hover:bg-brand-gold/20"
                        >
                          <Star className="h-3.5 w-3.5" aria-hidden="true" />
                          {c.avaliar}
                        </button>
                      ) : null}
                      {jaAvaliado ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground">
                          <Star className="h-3.5 w-3.5 fill-brand-gold/70 text-brand-gold/70" />
                          {c.jaAvaliado}
                        </span>
                      ) : null}
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        </main>

        {/* Rodapé com botão para voltar à tela de início */}
        <footer className="relative z-10 border-t border-border bg-surface-subtle/90 px-6 py-4 backdrop-blur-sm">
          <Link
            href={rotas.inicio}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-medium text-foreground shadow-sm transition hover:border-brand-gold/35 hover:bg-surface-elevated"
          >
            <Home className="h-4 w-4 text-brand-gold" />
            <span>{c.voltarInicio}</span>
          </Link>
        </footer>

        <ModalAvaliacaoAtendimento
          aberto={Boolean(paraAvaliar)}
          agendamento={paraAvaliar}
          barbeariaSlug={barbearia.slug}
          onFechar={() => setParaAvaliar(null)}
          onSalvo={(agendamentoId) => {
            setIdsAvaliados((atual) =>
              atual.includes(agendamentoId) ? atual : [...atual, agendamentoId],
            )
          }}
        />

        {/* Janela de confirmação antes de cancelar */}
        {paraCancelar && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-confirmar-cancelamento"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm"
          >
            <div className="relative w-full max-w-sm rounded-3xl border border-brand-gold/25 bg-card p-6 text-foreground shadow-xl shadow-black/25">
              <h2
                id="titulo-confirmar-cancelamento"
                className="text-xl font-semibold italic text-brand-gold"
              >
                {c.cancelarTitulo}
              </h2>
              <p className="mt-2 text-sm text-foreground/90">
                {c.cancelarDesc}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {paraCancelar.servicoNome} {c.com} {paraCancelar.profissionalNome} ·{' '}
                {formatarData(paraCancelar.data)} · {paraCancelar.horario}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{c.cancelarHint}</p>

              {politicaMulta.ativa &&
              dataParaDate(paraCancelar.data, paraCancelar.horario).getTime() - Date.now() <
                politicaMulta.horasAntecedencia * HORA_MS ? (
                <div
                  role="alert"
                  className="mt-3 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3.5 py-2.5 text-xs font-medium text-amber-200"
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
                  className="w-full rounded-full bg-red-500/80 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-500 disabled:opacity-60"
                >
                  {cancelando ? c.cancelando : c.simCancelar}
                </button>
                <button
                  type="button"
                  onClick={() => setParaCancelar(null)}
                  disabled={cancelando}
                  className="w-full rounded-full border border-border bg-surface-subtle px-5 py-2.5 text-sm font-medium text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated disabled:opacity-60"
                >
                  {c.manter}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
