'use client'

import { MessageCircle, UserX } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, BarbeariaPublica } from '@/models/tipos'
import { formatarTelefone } from '@/utils/telefone'
import {
  CHAVE_CLIENTES_MANUAIS,
  CHAVE_CLIENTES_METADADOS,
  filtrarClientesSumidos,
  gerarLinkWhatsappSumido,
  montarListaClientes,
  type ClienteManual,
  type FaixaSumidos,
  type MetadadosCliente,
} from '@/utils/clientes'
import { formatarDataCurta } from '@/utils/tempo'

const FAIXAS: { id: FaixaSumidos; rotulo: string }[] = [
  { id: '30-59', rotulo: '30 a 59 dias' },
  { id: '60-89', rotulo: '60 a 89 dias' },
  { id: '90+', rotulo: '90 dias ou mais' },
]

const MINIMOS_VISITAS = [1, 2, 3, 5, 10]

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

export function SumidosClientes({
  agenda,
  barbearia,
}: {
  agenda: AgendamentoDetalhado[]
  barbearia: BarbeariaPublica
}) {
  const chaveManuais = chaveStorageDaBarbearia(CHAVE_CLIENTES_MANUAIS, barbearia.id)
  const chaveMetadados = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbearia.id)

  const [faixa, setFaixa] = useState<FaixaSumidos>('30-59')
  const [minimoVisitas, setMinimoVisitas] = useState(1)
  const [semHorarioMarcado, setSemHorarioMarcado] = useState(true)
  const [manuais, setManuais] = useState<ClienteManual[]>([])
  const [metadados, setMetadados] = useState<Record<string, MetadadosCliente>>({})

  useEffect(() => {
    setManuais(lerJson<ClienteManual[]>(chaveManuais, []))
    setMetadados(lerJson<Record<string, MetadadosCliente>>(chaveMetadados, {}))
  }, [chaveManuais, chaveMetadados])

  const todosClientes = useMemo(
    () => montarListaClientes(agenda, manuais, metadados),
    [agenda, manuais, metadados],
  )

  const sumidos = useMemo(
    () =>
      filtrarClientesSumidos(todosClientes, {
        faixa,
        minimoVisitas,
        semHorarioMarcado,
      }),
    [todosClientes, faixa, minimoVisitas, semHorarioMarcado],
  )

  const sumidosSemFiltroHorario = useMemo(
    () =>
      filtrarClientesSumidos(todosClientes, {
        faixa,
        minimoVisitas,
        semHorarioMarcado: false,
      }),
    [todosClientes, faixa, minimoVisitas],
  )

  const mensagemVazia = (() => {
    if (semHorarioMarcado && sumidosSemFiltroHorario.length > 0) {
      return 'Ninguém nesta faixa sem horário marcado. Desligue “Sem horário marcado” para ver quem já tem horário.'
    }
    return 'Ninguém nesta faixa com os filtros atuais. Ajuste o período ou o mínimo de visitas.'
  })()

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Clientes <span className="mx-1 text-muted-foreground/60">/</span> Sumidos
        </p>
        <div className="mt-3 min-w-0">
          <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">Sumidos</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Clientes que já vieram e não voltam há um tempo. Chame de volta pelo WhatsApp.
          </p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">
            Sem vir há
            <select
              value={faixa}
              onChange={(event) => setFaixa(event.target.value as FaixaSumidos)}
              className={classeCampo}
              aria-label="Período sem vir"
            >
              {FAIXAS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.rotulo}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Mínimo de visitas
            <select
              value={minimoVisitas}
              onChange={(event) => setMinimoVisitas(Number(event.target.value))}
              className={classeCampo}
              aria-label="Mínimo de visitas"
            >
              {MINIMOS_VISITAS.map((valor) => (
                <option key={valor} value={valor}>
                  {valor} {valor === 1 ? 'visita' : 'visitas'}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col justify-end gap-1 rounded-lg border border-border bg-surface-subtle px-3 py-2 sm:col-span-2 lg:col-span-1">
            <label className="inline-flex items-start gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={semHorarioMarcado}
                onChange={(event) => setSemHorarioMarcado(event.target.checked)}
                className="mt-0.5 size-4 rounded border-border"
              />
              <span>
                Sem horário marcado
                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                  Esconde quem já tem horário na agenda
                </span>
              </span>
            </label>
          </div>
        </div>
      </header>

      {sumidos.length === 0 ? (
        <section className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
            <UserX className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
            Nenhum cliente sumido nesta faixa
          </h3>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">{mensagemVazia}</p>
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {sumidos.length}{' '}
            {sumidos.length === 1 ? 'cliente sumido' : 'clientes sumidos'} nos filtros atuais
          </p>
          {sumidos.map((cliente) => (
            <article
              key={cliente.telefone}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-sm font-semibold text-foreground">{cliente.nome}</h3>
                  <span
                    className={cn(
                      'rounded-full border border-brand-gold/30 bg-brand-gold/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand-gold',
                    )}
                  >
                    {cliente.diasSemVir} dias sem vir
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatarTelefone(cliente.telefone)}
                  {' · '}
                  Última visita em {formatarDataCurta(cliente.dataUltimaVisita)}
                  {' · '}
                  {cliente.totalConcluidos}{' '}
                  {cliente.totalConcluidos === 1 ? 'visita' : 'visitas'}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Último serviço: {cliente.ultimoServico}
                </p>
              </div>
              {cliente.telefone ? (
                <a
                  href={gerarLinkWhatsappSumido(cliente, cliente.diasSemVir, barbearia.nome)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-sm font-semibold text-white hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Chamar no WhatsApp
                </a>
              ) : null}
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
