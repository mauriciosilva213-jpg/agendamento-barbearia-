'use client'

import {
  Bell,
  CheckCircle2,
  ExternalLink,
  History,
  MessageCircle,
  RefreshCw,
  Rocket,
  Settings2,
  Sparkles,
  Star,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  dispararConvitesRetornoAdmin,
  dispararLembretesAdmin,
  listarConfirmacoesWhatsappAdmin,
  registrarConfirmacaoHorarioAdmin,
  registrarRespostaConviteAdmin,
  statusAutomacaoWhatsappAdmin,
  type ConfirmacaoWhatsappAdmin,
} from '@/app/acoes'
import {
  LINK_TARIFAS_META_DOCS,
  LINK_TARIFAS_META_PT,
} from '@/constants/whatsapp-meta'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, StatusAutomacaoWhatsapp } from '@/models/tipos'
import {
  gerarLinkWhatsapp,
  gerarLinkWhatsappLembrete,
  montarListaClientes,
  montarMensagemConviteProximoCorte,
  somarDias,
} from '@/utils/clientes'
import {
  idsAgendamentosAvaliadosLocais,
  simularPesquisasSatisfacao,
} from '@/utils/avaliacoes'
import { dataLocal, formatarData, formatarDataCurta, formatarPreco, horarioJaPassou } from '@/utils/tempo'
import { apenasDigitos, formatarTelefone } from '@/utils/telefone'
import {
  lerHistoricoWhatsapp,
  lerRotinasWhatsapp,
  linkWhatsappMensagem,
  montarMensagemConfirmacaoHorario,
  montarMensagemPesquisaSatisfacao,
  registrarEnvioWhatsapp,
  rotinasWhatsappPadrao,
  salvarRotinasWhatsapp,
  type HistoricoEnvioWhatsapp,
  type RotinasWhatsapp,
} from '@/utils/whatsapp-rotinas'

type AbaWhatsapp = 'rotinas' | 'enviar' | 'confirmacoes' | 'automacao' | 'historico'

const ABAS: { id: AbaWhatsapp; rotulo: string }[] = [
  { id: 'rotinas', rotulo: 'Rotinas' },
  { id: 'enviar', rotulo: 'Enviar' },
  { id: 'confirmacoes', rotulo: 'Confirmações' },
  { id: 'automacao', rotulo: 'Automação' },
  { id: 'historico', rotulo: 'Histórico' },
]

function formatarQuando(iso: string | null | undefined): string {
  if (!iso) return 'Ainda não houve disparo'
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

function BadgeEstado({ ok, rotulo }: { ok: boolean; rotulo: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold',
        ok ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-800',
      )}
    >
      {rotulo}
    </span>
  )
}

function linkReenvioConvite(
  telefone: string,
  nome: string,
  ultimoServico: string | null,
  ultimaVisitaData: string | null,
  nomeBarbearia: string,
): string {
  const digitos = apenasDigitos(telefone)
  const numeroComDdi = digitos.startsWith('55') ? digitos : `55${digitos}`
  const texto = encodeURIComponent(
    montarMensagemConviteProximoCorte(
      {
        nome,
        ultimoServico: ultimoServico || 'corte de cabelo',
        ultimaData: ultimaVisitaData || undefined,
      },
      nomeBarbearia,
    ),
  )
  return `https://wa.me/${numeroComDdi}?text=${texto}`
}

export function WhatsappPainel({
  agenda,
  nomeBarbearia,
  barbeariaId,
  barbeariaSlug,
  onAbrirLembretes,
  onAtualizarAgenda,
}: {
  agenda: AgendamentoDetalhado[]
  nomeBarbearia: string
  barbeariaId: string
  barbeariaSlug: string
  onAbrirLembretes?: () => void
  onAtualizarAgenda?: () => Promise<void> | void
}) {
  const agora = useMemo(() => new Date(), [])
  const hoje = dataLocal(agora)
  const [aba, setAba] = useState<AbaWhatsapp>('enviar')
  const [status, setStatus] = useState<StatusAutomacaoWhatsapp | null>(null)
  const [rotinas, setRotinas] = useState<RotinasWhatsapp>(rotinasWhatsappPadrao)
  const [historico, setHistorico] = useState<HistoricoEnvioWhatsapp[]>([])
  const [confirmacoes, setConfirmacoes] = useState<ConfirmacaoWhatsappAdmin[]>([])
  const [carregandoStatus, setCarregandoStatus] = useState(false)
  const [executando, setExecutando] = useState<'lembretes' | 'convites' | null>(null)
  const [filtroResposta, setFiltroResposta] = useState<'todas' | '1' | '2' | 'pendente'>('todas')
  const [registrandoTelefone, setRegistrandoTelefone] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const [tickAvaliacoes, setTickAvaliacoes] = useState(0)

  const carregarStatus = useCallback(async () => {
    setCarregandoStatus(true)
    setAviso('')
    try {
      const [resultado, confs] = await Promise.all([
        statusAutomacaoWhatsappAdmin(barbeariaSlug),
        listarConfirmacoesWhatsappAdmin(barbeariaSlug),
      ])
      if (!resultado.ok) {
        setAviso(resultado.mensagem)
      } else {
        setStatus(resultado.valor)
      }
      if (confs.ok) setConfirmacoes(confs.valor)
    } finally {
      setCarregandoStatus(false)
    }
  }, [barbeariaSlug])

  useEffect(() => {
    setRotinas(lerRotinasWhatsapp(barbeariaId))
    setHistorico(lerHistoricoWhatsapp(barbeariaId))
    void carregarStatus()
  }, [barbeariaId, carregarStatus])

  const proximos = useMemo(
    () =>
      agenda
        .filter(
          (item) => item.status === 'Agendado' && !horarioJaPassou(item.data, item.horario, agora),
        )
        .sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario))
        .slice(0, 20),
    [agenda, agora],
  )

  const idsConfirmados = useMemo(
    () =>
      new Set(
        confirmacoes
          .filter((item) => item.status === 'confirmado')
          .map((item) => item.agendamentoId),
      ),
    [confirmacoes],
  )

  const aConfirmar = proximos.filter((item) => !idsConfirmados.has(item.id))
  const intervaloDias = status?.intervaloConviteDias ?? 15

  const convitesRetorno = useMemo(() => {
    const clientes = montarListaClientes(agenda)
    const alvo = somarDias(hoje, -intervaloDias)
    return clientes
      .filter((cliente) => {
        if (cliente.bloqueado || !cliente.ativo) return false
        if (cliente.ultimaData !== alvo) return false
        const temFuturo = agenda.some(
          (item) =>
            item.telefone === cliente.telefone &&
            item.status === 'Agendado' &&
            item.data >= hoje,
        )
        return !temFuturo
      })
      .slice(0, 12)
  }, [agenda, hoje, intervaloDias])

  function salvarRotinasLocais(proxima: RotinasWhatsapp) {
    setRotinas(proxima)
    salvarRotinasWhatsapp(barbeariaId, proxima)
    setAviso('Rotinas salvas neste dispositivo.')
  }

  const pendentesPesquisa = useMemo(() => {
    void tickAvaliacoes
    const avaliados = idsAgendamentosAvaliadosLocais(barbeariaId)
    return agenda
      .filter(
        (item) =>
          item.status === 'Concluído' &&
          Boolean(item.telefone) &&
          !avaliados.has(item.id),
      )
      .sort((a, b) => b.data.localeCompare(a.data) || b.horario.localeCompare(a.horario))
      .slice(0, 12)
  }, [agenda, barbeariaId, tickAvaliacoes])

  function registrarAbertura(
    tipo: HistoricoEnvioWhatsapp['tipo'],
    item: {
      telefone: string
      clienteNome: string
      agendamentoId?: string
      resumo: string
    },
    canal: HistoricoEnvioWhatsapp['canal'] = 'wa.me',
  ) {
    const registro = registrarEnvioWhatsapp(barbeariaId, {
      tipo,
      telefone: item.telefone,
      clienteNome: item.clienteNome,
      agendamentoId: item.agendamentoId,
      canal,
      resumo: item.resumo,
    })
    setHistorico((atual) => [registro, ...atual].slice(0, 300))
  }

  function simularPesquisas() {
    const resultado = simularPesquisasSatisfacao(barbeariaId, agenda, 3)
    for (const avaliacao of resultado.respondidas) {
      registrarAbertura(
        'satisfacao',
        {
          telefone: avaliacao.telefone || '00000000000',
          clienteNome: avaliacao.clienteNome,
          agendamentoId: avaliacao.agendamentoId,
          resumo: `Simulação · nota ${avaliacao.nota} · ${avaliacao.comentario.slice(0, 40)}`,
        },
        'simulacao',
      )
    }
    setTickAvaliacoes((n) => n + 1)
    setAviso(
      resultado.enviadas === 0
        ? 'Nada para simular.'
        : `${resultado.enviadas} pesquisa(s) simulada(s). Veja em Clientes → Avaliações.`,
    )
  }

  async function executarLembretes() {
    setExecutando('lembretes')
    setAviso('')
    try {
      const resultado = await dispararLembretesAdmin(barbeariaSlug)
      if (!resultado.ok) {
        setAviso(resultado.mensagem)
        return
      }
      setAviso(
        `Lembretes: ${resultado.valor.enviados} enviados, ${resultado.valor.falhas} falhas, ${resultado.valor.totalElegiveis} elegíveis.`,
      )
      await carregarStatus()
    } finally {
      setExecutando(null)
    }
  }

  async function executarConvites() {
    setExecutando('convites')
    setAviso('')
    try {
      const resultado = await dispararConvitesRetornoAdmin(barbeariaSlug)
      if (!resultado.ok) {
        setAviso(resultado.mensagem)
        return
      }
      setAviso(
        `Convites: ${resultado.valor.enviados} enviados, ${resultado.valor.falhas} falhas, ${resultado.valor.totalElegiveis} elegíveis.`,
      )
      await carregarStatus()
    } finally {
      setExecutando(null)
    }
  }

  async function marcarResposta(telefone: string, resposta: '1' | '2') {
    setRegistrandoTelefone(telefone)
    setAviso('')
    try {
      const resultado = await registrarRespostaConviteAdmin({
        telefone,
        resposta,
        barbeariaSlug,
      })
      if (!resultado.ok) {
        setAviso(resultado.mensagem)
        return
      }
      setAviso(
        resposta === '1'
          ? `${resultado.valor.clienteNome} marcado como confirmou interesse.`
          : `${resultado.valor.clienteNome} marcado como não confirma.`,
      )
      await carregarStatus()
    } finally {
      setRegistrandoTelefone(null)
    }
  }

  async function marcarConfirmacao(
    agendamentoId: string,
    statusConf: 'confirmado' | 'cancelado_pedido' | 'remarcar',
  ) {
    const resultado = await registrarConfirmacaoHorarioAdmin({
      agendamentoId,
      status: statusConf,
      barbeariaSlug,
    })
    if (!resultado.ok) {
      setAviso(resultado.mensagem)
      return
    }
    setAviso(
      statusConf === 'confirmado'
        ? 'Horário confirmado.'
        : statusConf === 'cancelado_pedido'
          ? 'Horário cancelado pelo pedido do cliente.'
          : 'Pedido de remarcação registrado.',
    )
    await carregarStatus()
    await onAtualizarAgenda?.()
  }

  const convitesFiltrados = useMemo(() => {
    const lista = status?.convites ?? []
    if (filtroResposta === '1') return lista.filter((item) => item.resposta === '1')
    if (filtroResposta === '2') return lista.filter((item) => item.resposta === '2')
    if (filtroResposta === 'pendente') return lista.filter((item) => !item.resposta)
    return lista
  }, [filtroResposta, status?.convites])

  return (
    <div className="flex flex-col gap-4">
      <header className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-brand-gold uppercase">
          Relacionamento
        </p>
        <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">
          WhatsApp
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Rotinas, envio manual, confirmação por conversa (CONFIRMO / CANCELAR / REMARCAR) e
          automação no servidor.
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Seções do WhatsApp"
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {ABAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            onClick={() => setAba(item.id)}
            className={cn(
              'shrink-0 border-b-2 px-3 py-2 text-sm font-semibold',
              aba === item.id
                ? 'border-brand-gold text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      {aviso ? (
        <p role="status" className="rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm">
          {aviso}
        </p>
      ) : null}

      {aba === 'rotinas' ? (
        <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
              <Settings2 className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-heading text-base font-semibold">Rotinas ativas</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Preferências locais do painel. A automação no servidor também exige WhatsApp API e
                notificações da barbearia ligadas.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {(
              [
                {
                  key: 'lembretesAtivos' as const,
                  titulo: 'Lembretes de horário',
                  detalhe: 'Avisar o cliente antes do atendimento.',
                },
                {
                  key: 'confirmacaoAtiva' as const,
                  titulo: 'Confirmação por conversa',
                  detalhe: 'Cliente responde CONFIRMO, CANCELAR ou REMARCAR.',
                },
                {
                  key: 'retornoAtivo' as const,
                  titulo: 'Convite de retorno',
                  detalhe: `Sugerir novo corte após ${intervaloDias} dias.`,
                },
                {
                  key: 'pesquisaSatisfacaoAtiva' as const,
                  titulo: 'Pesquisa de satisfação',
                  detalhe: 'Pedir nota de 1 a 5 após o atendimento concluído.',
                },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3"
              >
                <span>
                  <span className="block text-sm font-semibold text-foreground">{item.titulo}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{item.detalhe}</span>
                </span>
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--brand-gold-premium,#EBA33C)]"
                  checked={rotinas[item.key]}
                  onChange={(event) =>
                    salvarRotinasLocais({ ...rotinas, [item.key]: event.target.checked })
                  }
                />
              </label>
            ))}
          </div>

          <label className="mt-4 flex max-w-xs flex-col gap-1 text-sm">
            Antecedência preferida (horas)
            <input
              className={classeCampo}
              type="number"
              min={1}
              max={168}
              value={rotinas.antecedenciaHoras}
              onChange={(event) =>
                salvarRotinasLocais({
                  ...rotinas,
                  antecedenciaHoras: Number(event.target.value) || 24,
                })
              }
            />
            <span className="text-xs text-muted-foreground">
              No servidor, a antecedência efetiva ainda segue LEMBRETE_ANTECEDENCIA_HORAS.
            </span>
          </label>

          {onAbrirLembretes ? (
            <Button type="button" variant="outline" className="mt-4" onClick={onAbrirLembretes}>
              <Bell className="h-4 w-4" />
              Editar textos dos lembretes
            </Button>
          ) : null}
        </section>
      ) : null}

      {aba === 'enviar' ? (
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-heading text-base font-semibold">Lembrete / confirmação</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Abre o WhatsApp com a mensagem pronta. Com confirmação ativa, o texto pede
                    CONFIRMO / CANCELAR / REMARCAR.
                  </p>
                </div>
              </div>
            </div>

            {proximos.length === 0 ? (
              <p className="mt-4 rounded-lg border border-border bg-surface-subtle px-4 py-5 text-sm text-muted-foreground">
                Não há agendamentos futuros.
              </p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {proximos.map((item) => {
                  const mensagem = rotinas.confirmacaoAtiva
                    ? montarMensagemConfirmacaoHorario({
                        clienteNome: item.clienteNome,
                        servicoNome: item.servicoNome,
                        profissionalNome: item.profissionalNome,
                        dataBr: formatarDataCurta(item.data),
                        horario: item.horario,
                        nomeBarbearia,
                      })
                    : null
                  const href = mensagem
                    ? linkWhatsappMensagem(item.telefone, mensagem)
                    : gerarLinkWhatsappLembrete(item, nomeBarbearia, barbeariaId)
                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-4"
                    >
                      <div>
                        <p className="font-heading text-sm font-semibold text-foreground">
                          {item.clienteNome}
                          {idsConfirmados.has(item.id) ? (
                            <span className="ml-2 text-xs font-semibold text-emerald-700">
                              confirmado
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {formatarTelefone(item.telefone)} · {item.servicoNome} ·{' '}
                          {item.profissionalNome}
                        </p>
                        <p className="mt-1 text-sm text-foreground">
                          {formatarDataCurta(item.data)} às {item.horario} ·{' '}
                          {formatarPreco(item.preco)}
                        </p>
                      </div>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          registrarAbertura(
                            rotinas.confirmacaoAtiva ? 'confirmacao' : 'lembrete',
                            {
                              telefone: item.telefone,
                              clienteNome: item.clienteNome,
                              agendamentoId: item.id,
                              resumo: `${item.servicoNome} · ${formatarDataCurta(item.data)} ${item.horario}`,
                            },
                          )
                        }
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground transition hover:bg-muted"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Abrir WhatsApp
                      </a>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {rotinas.retornoAtivo ? (
            <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <h3 className="font-heading text-base font-semibold">
                Convite de retorno ({intervaloDias} dias)
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Clientes cujo último atendimento concluído foi há {intervaloDias} dias.
              </p>
              <p className="mt-2 rounded-lg border border-brand-gold/25 bg-brand-gold/5 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                Se o texto tiver oferta ou promoção, a Meta pode classificar como{' '}
                <strong className="text-foreground">marketing</strong> (tarifa maior, cobrada à
                parte). Prefira tom operacional se quiser custo de utilidade.
              </p>
              {convitesRetorno.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">Ninguém elegível hoje.</p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {convitesRetorno.map((cliente) => (
                    <li
                      key={cliente.telefone}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-4"
                    >
                      <div>
                        <p className="font-heading text-sm font-semibold">{cliente.nome}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {formatarTelefone(cliente.telefone)} · último: {cliente.ultimoServico}
                        </p>
                      </div>
                      <a
                        href={gerarLinkWhatsapp(cliente, nomeBarbearia)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          registrarAbertura('retorno', {
                            telefone: cliente.telefone,
                            clienteNome: cliente.nome,
                            resumo: `Retorno · ${cliente.ultimoServico}`,
                          })
                        }
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Convidar
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {rotinas.pesquisaSatisfacaoAtiva ? (
            <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
                    <Star className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-heading text-base font-semibold">
                      Pesquisa de satisfação
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Após o status Concluído, envie a nota 1–5 pelo WhatsApp. A resposta
                      simulada aparece em Clientes → Avaliações.
                    </p>
                  </div>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={simularPesquisas}>
                  <Sparkles className="h-4 w-4" />
                  Simular fictícios
                </Button>
              </div>

              {pendentesPesquisa.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Nenhum atendimento concluído aguardando pesquisa. Use “Simular fictícios”
                  para montar um exemplo.
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {pendentesPesquisa.map((item) => {
                    const mensagem = montarMensagemPesquisaSatisfacao({
                      clienteNome: item.clienteNome,
                      servicoNome: item.servicoNome,
                      profissionalNome: item.profissionalNome,
                      dataBr: formatarData(item.data),
                      nomeBarbearia,
                    })
                    const link = linkWhatsappMensagem(item.telefone, mensagem)
                    return (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-4"
                      >
                        <div>
                          <p className="font-heading text-sm font-semibold">
                            {item.clienteNome}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {item.servicoNome} · {item.profissionalNome} ·{' '}
                            {formatarDataCurta(item.data)}
                          </p>
                        </div>
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            registrarAbertura('satisfacao', {
                              telefone: item.telefone,
                              clienteNome: item.clienteNome,
                              agendamentoId: item.id,
                              resumo: `Pesquisa · ${item.servicoNome}`,
                            })
                          }
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold"
                        >
                          <ExternalLink className="h-4 w-4" />
                          Enviar pesquisa
                        </a>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          ) : null}
        </div>
      ) : null}

      {aba === 'confirmacoes' ? (
        <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-heading text-base font-semibold">Confirmação de horários</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Respostas via webhook ou registro manual no painel. CANCELAR desmarca o horário.
              </p>
            </div>
          </div>

          <h4 className="mt-5 text-sm font-semibold text-foreground">
            Ainda sem confirmação ({aConfirmar.length})
          </h4>
          {aConfirmar.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Nenhum horário pendente.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {aConfirmar.slice(0, 12).map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {item.clienteNome} · {formatarDataCurta(item.data)} {item.horario}
                    </p>
                    <p className="text-xs text-muted-foreground">{item.servicoNome}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void marcarConfirmacao(item.id, 'confirmado')}
                    >
                      Confirmar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void marcarConfirmacao(item.id, 'remarcar')}
                    >
                      Remarcar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void marcarConfirmacao(item.id, 'cancelado_pedido')}
                    >
                      Cancelar
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <h4 className="mt-6 text-sm font-semibold text-foreground">
            Histórico de respostas ({confirmacoes.length})
          </h4>
          {confirmacoes.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Nenhuma resposta registrada ainda.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {confirmacoes.slice(0, 20).map((item) => (
                <li
                  key={`${item.agendamentoId}-${item.criadoEm}`}
                  className="rounded-lg border border-border/70 px-3 py-2 text-sm"
                >
                  <p className="font-medium text-foreground">
                    {item.clienteNome} · {item.status.replace('_', ' ')}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatarDataCurta(item.dataAgendamento)} {item.horario} · {item.origem} ·{' '}
                    {formatarQuando(item.criadoEm)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {aba === 'automacao' ? (
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-heading text-base font-semibold">Automação (cron)</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Status da API/webhook e do último disparo no servidor.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={carregandoStatus || executando !== null}
                onClick={() => void carregarStatus()}
              >
                <RefreshCw className={cn('h-3.5 w-3.5', carregandoStatus && 'animate-spin')} />
                Atualizar
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <BadgeEstado
                ok={Boolean(status?.whatsappConfigurado)}
                rotulo={
                  status?.whatsappConfigurado
                    ? 'WhatsApp API/webhook ok'
                    : 'WhatsApp não configurado'
                }
              />
              <BadgeEstado
                ok={Boolean(status?.cronSecretConfigurado)}
                rotulo={
                  status?.cronSecretConfigurado ? 'CRON_SECRET ok' : 'CRON_SECRET ausente'
                }
              />
              <BadgeEstado
                ok={Boolean(status?.notificacoesBarbeariaAtivas)}
                rotulo={
                  status?.notificacoesBarbeariaAtivas
                    ? 'Notificações da barbearia ON'
                    : 'Notificações da barbearia OFF'
                }
              />
              <BadgeEstado
                ok
                rotulo={`Lembrete: ${status?.antecedenciaLembreteHoras ?? 24}h antes`}
              />
            </div>

            <div className="mt-4 rounded-xl border border-border bg-surface-subtle/70 p-3">
              <h4 className="text-sm font-semibold text-foreground">Checklist de produção</h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Confirmação automática na conversa fica disponível quando a integração Meta estiver
                ativa neste ambiente.
              </p>
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className={cn(
                      'mt-0.5 h-4 w-4 shrink-0',
                      status?.whatsappConfigurado ? 'text-brand-gold' : 'text-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    Meta Cloud API / webhook (`WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` ou
                    `WHATSAPP_WEBHOOK_URL`)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className={cn(
                      'mt-0.5 h-4 w-4 shrink-0',
                      status?.cronSecretConfigurado ? 'text-brand-gold' : 'text-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <span>`CRON_SECRET` no ambiente (Vercel / servidor) para disparos automáticos</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className={cn(
                      'mt-0.5 h-4 w-4 shrink-0',
                      status?.notificacoesBarbeariaAtivas
                        ? 'text-brand-gold'
                        : 'text-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <span>Notificações da barbearia ativadas na plataforma</span>
                </li>
              </ul>
              <div className="mt-3 rounded-lg border border-brand-gold/30 bg-brand-gold/5 px-3 py-2.5">
                <p className="text-xs font-bold tracking-wide text-brand-gold uppercase">
                  Importante · tarifas Meta
                </p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-foreground">
                  Assinatura BarberGold ≠ fatura Meta. A Meta cobra a barbearia por mensagem
                  entregue.
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                  <li>
                    <strong className="text-foreground">Utilidade:</strong> lembretes e
                    confirmações de horário (uso recomendado).
                  </li>
                  <li>
                    <strong className="text-foreground">Marketing:</strong> campanhas e ofertas —
                    tarifa própria, em geral bem mais alta.
                  </li>
                </ul>
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  <a
                    href={LINK_TARIFAS_META_PT}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-brand-gold hover:underline"
                  >
                    Tabela Meta (pt-BR)
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a
                    href={LINK_TARIFAS_META_DOCS}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-brand-gold hover:underline"
                  >
                    Documentação oficial
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={executando !== null || !status?.whatsappConfigurado}
                onClick={() => void executarLembretes()}
              >
                <Rocket className="h-3.5 w-3.5" />
                {executando === 'lembretes' ? 'Executando…' : 'Rodar lembretes agora'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={executando !== null || !status?.whatsappConfigurado}
                onClick={() => void executarConvites()}
              >
                <Rocket className="h-3.5 w-3.5" />
                {executando === 'convites' ? 'Executando…' : 'Rodar convites agora'}
              </Button>
            </div>

            {!status?.whatsappConfigurado ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Sem API, use a aba Enviar (wa.me). A automação na conversa só entra em produção com
                Meta Cloud API (ou webhook) + CRON_SECRET + notificações da barbearia.
              </p>
            ) : null}
          </section>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h3 className="font-heading text-base font-semibold">Respostas 1 / 2 dos convites</h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {(
                [
                  { id: 'todas', rotulo: `Todas (${status?.totalConvitesBarbearia ?? 0})` },
                  { id: '1', rotulo: `Confirmou (${status?.respostasConfirmar ?? 0})` },
                  { id: '2', rotulo: `Não confirmou (${status?.respostasNaoConfirmar ?? 0})` },
                  { id: 'pendente', rotulo: `Aguardando (${status?.aguardandoResposta ?? 0})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFiltroResposta(item.id)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-semibold',
                    filtroResposta === item.id
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-surface-subtle',
                  )}
                >
                  {item.rotulo}
                </button>
              ))}
            </div>

            {convitesFiltrados.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">Nenhum convite neste filtro.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {convitesFiltrados.map((item) => (
                  <li
                    key={`${item.barbeariaId}-${item.telefone}`}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-4"
                  >
                    <div>
                      <p className="font-heading text-sm font-semibold">{item.clienteNome}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatarTelefone(item.telefone)}
                        {item.ultimoServico ? ` · ${item.ultimoServico}` : ''}
                      </p>
                    </div>
                    {!item.resposta ? (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={registrandoTelefone === item.telefone}
                          onClick={() => void marcarResposta(item.telefone, '1')}
                        >
                          Marcar 1
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={registrandoTelefone === item.telefone}
                          onClick={() => void marcarResposta(item.telefone, '2')}
                        >
                          Marcar 2
                        </Button>
                        <a
                          href={linkReenvioConvite(
                            item.telefone,
                            item.clienteNome,
                            item.ultimoServico,
                            item.ultimaVisitaData,
                            nomeBarbearia,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Reenviar
                        </a>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {aba === 'historico' ? (
        <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
              <History className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-heading text-base font-semibold">Histórico de aberturas</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Envios manuais registrados neste dispositivo ao abrir o WhatsApp.
              </p>
            </div>
          </div>
          {historico.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Nenhum envio manual ainda.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {historico.slice(0, 40).map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-border/70 px-3 py-2 text-sm"
                >
                  <p className="font-medium text-foreground">
                    {item.clienteNome} · {item.tipo}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatarTelefone(item.telefone)} · {item.resumo} ·{' '}
                    {formatarQuando(item.criadoEm)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  )
}
