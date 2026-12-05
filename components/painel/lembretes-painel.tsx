'use client'

import { MessageCircle } from 'lucide-react'

import type { AgendamentoDetalhado } from '@/models/tipos'
import { gerarLinkWhatsappLembrete } from '@/utils/clientes'
import { formatarDataCurta, formatarPreco, horarioJaPassou } from '@/utils/tempo'
import { formatarTelefone } from '@/utils/telefone'

export function LembretesPainel({
  agenda,
  nomeBarbearia,
}: {
  agenda: AgendamentoDetalhado[]
  nomeBarbearia: string
}) {
  const agora = new Date()
  const proximos = agenda
    .filter((item) => item.status === 'Agendado' && !horarioJaPassou(item.data, item.horario, agora))
    .sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario))

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Lembretes manuais usam os agendamentos futuros desta conta. O botão abre o WhatsApp com a
        mensagem preenchida. Este painel não liga nem desliga um envio automático.
      </p>

      {proximos.length === 0 ? (
        <p className="rounded-xl border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          Não há agendamentos futuros para lembrar. Quando um cliente marcar um horário, ele aparece
          aqui.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {proximos.map((item) => (
            <li key={item.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-base font-semibold">{item.clienteNome}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatarTelefone(item.telefone)} · {item.servicoNome} · {item.profissionalNome}
                  </p>
                  <p className="mt-1 text-sm">
                    {formatarDataCurta(item.data)} às {item.horario} · {formatarPreco(item.preco)}
                  </p>
                </div>
                <a
                  href={gerarLinkWhatsappLembrete(item, nomeBarbearia)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 text-sm font-semibold text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Enviar lembrete
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
