'use client'

import { ExternalLink, MessageCircle, RefreshCw, Rocket } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  dispararConvitesRetornoAdmin,
  dispararLembretesAdmin,
  registrarRespostaConviteAdmin,
  statusAutomacaoWhatsappAdmin,
} from '@/app/acoes'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, StatusAutomacaoWhatsapp } from '@/models/tipos'
import {
  gerarLinkWhatsapp,
  gerarLinkWhatsappLembrete,
  montarListaClientes,
  montarMensagemConviteProximoCorte,
  somarDias,
} from '@/utils/clientes'
import { dataLocal, formatarDataCurta, formatarPreco, horarioJaPassou } from '@/utils/tempo'
import { apenasDigitos, formatarTelefone } from '@/utils/telefone'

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
        ok
          ? 'bg-emerald-500/15 text-emerald-300'
          : 'bg-amber-500/15 text-amber-200',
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
}: {
  agenda: AgendamentoDetalhado[]
  nomeBarbearia: string
  barbeariaId: string
  barbeariaSlug: string
  onAbrirLembretes?: () => void
}) {
  const agora = useMemo(() => new Date(), [])
  const hoje = dataLocal(agora)
  const [status, setStatus] = useState<StatusAutomacaoWhatsapp | null>(null)
  const [carregandoStatus, setCarregandoStatus] = useState(false)
  const [executando, setExecutando] = useState<'lembretes' | 'convites' | null>(null)
  const [filtroResposta, setFiltroResposta] = useState<'todas' | '1' | '2' | 'pendente'>('todas')
  const [registrandoTelefone, setRegistrandoTelefone] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')

  const carregarStatus = useCallback(async () => {
    setCarregandoStatus(true)
    setAviso('')
    try {
      const resultado = await statusAutomacaoWhatsappAdmin(barbeariaSlug)
      if (!resultado.ok) {
        setAviso(resultado.mensagem)
        return
      }
      setStatus(resultado.valor)
    } finally {
      setCarregandoStatus(false)
    }
  }, [barbeariaSlug])

  useEffect(() => {
    void carregarStatus()
  }, [carregarStatus])

  const proximos = useMemo(
    () =>
      agenda
        .filter(
          (item) => item.status === 'Agendado' && !horarioJaPassou(item.data, item.horario, agora),
        )
        .sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario))
        .slice(0, 12),
    [agenda, agora],
  )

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
          Envio manual pelo WhatsApp Web/App (
          <span className="font-medium text-foreground">wa.me</span>
          ). Acompanhe também o status dos disparos automáticos (cron).
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-heading text-base font-semibold text-foreground">
              Automação (cron)
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Status da configuração e do último disparo no servidor.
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
            ok
            rotulo={`Lembrete: ${status?.antecedenciaLembreteHoras ?? 24}h antes`}
          />
          <BadgeEstado ok rotulo={`Convite: a cada ${intervaloDias} dias`} />
        </div>

        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface-subtle px-3 py-3">
            <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Último cron de lembretes
            </dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {formatarQuando(status?.ultimoLembreteCron?.executadoEm)}
            </dd>
            {status?.ultimoLembreteCron ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Enviados: {String(status.ultimoLembreteCron.resumo.enviados ?? 0)} · Falhas:{' '}
                {String(status.ultimoLembreteCron.resumo.falhas ?? 0)} · Elegíveis:{' '}
                {String(status.ultimoLembreteCron.resumo.totalElegiveis ?? 0)}
              </p>
            ) : null}
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle px-3 py-3">
            <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Último cron de convites
            </dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {formatarQuando(status?.ultimoConviteCron?.executadoEm)}
            </dd>
            {status?.ultimoConviteCron ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Enviados: {String(status.ultimoConviteCron.resumo.enviados ?? 0)} · Falhas:{' '}
                {String(status.ultimoConviteCron.resumo.falhas ?? 0)} · Elegíveis:{' '}
                {String(status.ultimoConviteCron.resumo.totalElegiveis ?? 0)}
              </p>
            ) : null}
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle px-3 py-3">
            <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Último convite desta barbearia
            </dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {formatarQuando(status?.ultimoConviteBarbeariaEm)}
            </dd>
            <p className="mt-1 text-xs text-muted-foreground">
              Total: {status?.totalConvitesBarbearia ?? 0} · Confirmou (1):{' '}
              {status?.respostasConfirmar ?? 0} · Não confirmou (2):{' '}
              {status?.respostasNaoConfirmar ?? 0} · Aguardando:{' '}
              {status?.aguardandoResposta ?? 0}
            </p>
          </div>
        </dl>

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

        {aviso ? (
          <p role="status" className="mt-3 text-sm text-muted-foreground">
            {aviso}
          </p>
        ) : null}
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="font-heading text-base font-semibold text-foreground">
          Respostas 1 / 2 dos convites
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Quem confirmou interesse, quem não quis e quem ainda não respondeu. Dá para registrar
          manualmente quando a resposta veio pelo WhatsApp fora do webhook.
        </p>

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
                'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                filtroResposta === item.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface-subtle text-foreground hover:border-primary/40',
              )}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        {convitesFiltrados.length === 0 ? (
          <p className="mt-4 rounded-lg border border-border bg-surface-subtle px-4 py-5 text-sm text-muted-foreground">
            Nenhum convite neste filtro ainda.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {convitesFiltrados.map((item) => {
              const estado =
                item.resposta === '1'
                  ? { rotulo: 'Confirmou (1)', classe: 'bg-emerald-500/15 text-emerald-300' }
                  : item.resposta === '2'
                    ? { rotulo: 'Não confirmou (2)', classe: 'bg-rose-500/15 text-rose-300' }
                    : { rotulo: 'Aguardando', classe: 'bg-amber-500/15 text-amber-200' }
              return (
                <li
                  key={`${item.barbeariaId}-${item.telefone}`}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-foreground">
                        {item.clienteNome}
                      </p>
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-[0.7rem] font-semibold',
                          estado.classe,
                        )}
                      >
                        {estado.rotulo}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatarTelefone(item.telefone)}
                      {item.ultimoServico ? ` · ${item.ultimoServico}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Enviado: {formatarQuando(item.ultimoEnvioEm)}
                      {item.respondidoEm
                        ? ` · Respondido: ${formatarQuando(item.respondidoEm)}`
                        : ''}
                      {item.ultimaVisitaData
                        ? ` · Última visita: ${formatarDataCurta(item.ultimaVisitaData)}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!item.resposta ? (
                      <>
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
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition hover:bg-muted"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Reenviar
                        </a>
                      </>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Lembrete manual da agenda
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Abre o WhatsApp com a mensagem pronta para o cliente confirmar o horário.
              </p>
            </div>
          </div>
          {onAbrirLembretes ? (
            <Button type="button" variant="outline" size="sm" onClick={onAbrirLembretes}>
              Editar modelos
            </Button>
          ) : null}
        </div>

        {proximos.length === 0 ? (
          <p className="mt-4 rounded-lg border border-border bg-surface-subtle px-4 py-5 text-sm text-muted-foreground">
            Não há agendamentos futuros. Quando houver horário marcado, o atalho aparece aqui.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {proximos.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-4"
              >
                <div>
                  <p className="font-heading text-sm font-semibold text-foreground">
                    {item.clienteNome}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatarTelefone(item.telefone)} · {item.servicoNome} · {item.profissionalNome}
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {formatarDataCurta(item.data)} às {item.horario} · {formatarPreco(item.preco)}
                  </p>
                </div>
                <a
                  href={gerarLinkWhatsappLembrete(item, nomeBarbearia, barbeariaId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Abrir WhatsApp
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="font-heading text-base font-semibold text-foreground">
          Convite de retorno ({intervaloDias} dias)
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Clientes cujo último atendimento concluído foi há {intervaloDias} dias. Abre o WhatsApp
          com a pergunta 1/2.
        </p>

        {convitesRetorno.length === 0 ? (
          <p className="mt-4 rounded-lg border border-border bg-surface-subtle px-4 py-5 text-sm text-muted-foreground">
            Ninguém elegível hoje para o convite de {intervaloDias} dias.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {convitesRetorno.map((cliente) => (
              <li
                key={cliente.telefone}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-4"
              >
                <div>
                  <p className="font-heading text-sm font-semibold text-foreground">
                    {cliente.nome}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatarTelefone(cliente.telefone)} · último: {cliente.ultimoServico}
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {formatarDataCurta(cliente.ultimaData)} às {cliente.ultimoHorario}
                  </p>
                </div>
                <a
                  href={gerarLinkWhatsapp(cliente, nomeBarbearia)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Convidar no WhatsApp
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
