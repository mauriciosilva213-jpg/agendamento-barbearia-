'use client'

import { ExternalLink, MessageCircle } from 'lucide-react'
import { useMemo } from 'react'

import { Button } from '@/components/ui/button'
import type { AgendamentoDetalhado } from '@/models/tipos'
import {
  gerarLinkWhatsapp,
  gerarLinkWhatsappLembrete,
  montarListaClientes,
  somarDias,
} from '@/utils/clientes'
import { dataLocal, formatarDataCurta, formatarPreco, horarioJaPassou } from '@/utils/tempo'
import { formatarTelefone } from '@/utils/telefone'

export function WhatsappPainel({
  agenda,
  nomeBarbearia,
  barbeariaId,
  onAbrirLembretes,
}: {
  agenda: AgendamentoDetalhado[]
  nomeBarbearia: string
  barbeariaId: string
  onAbrirLembretes?: () => void
}) {
  const agora = useMemo(() => new Date(), [])
  const hoje = dataLocal(agora)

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

  const convitesRetorno = useMemo(() => {
    const clientes = montarListaClientes(agenda)
    const alvo = somarDias(hoje, -15)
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
  }, [agenda, hoje])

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
          Envio manual pelo WhatsApp Web/App (<span className="font-medium text-foreground">wa.me</span>
          ). Os disparos automáticos (cron) usam API/webhook e rodam no servidor.
        </p>
      </header>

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
          Convite de retorno (15 dias)
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Clientes cujo último atendimento concluído foi há 15 dias. Abre o WhatsApp com a pergunta
          1/2.
        </p>

        {convitesRetorno.length === 0 ? (
          <p className="mt-4 rounded-lg border border-border bg-surface-subtle px-4 py-5 text-sm text-muted-foreground">
            Ninguém elegível hoje para o convite de 15 dias.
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
