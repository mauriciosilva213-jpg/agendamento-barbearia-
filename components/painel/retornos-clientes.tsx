'use client'

import { MessageCircle, RefreshCw, Scissors, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, BarbeariaPublica } from '@/models/tipos'
import { formatarTelefone } from '@/utils/telefone'
import {
  CHAVE_CLIENTES_MANUAIS,
  CHAVE_CLIENTES_METADADOS,
  CHAVE_SERVICOS_RETORNO_IDEAL,
  filtrarClientesRetorno,
  gerarLinkWhatsappRetornoIdeal,
  lerIntervalosRetornoIdeal,
  listarServicosSemRetornoIdeal,
  montarListaClientes,
  normalizarDiasRetornoIdeal,
  type ClienteManual,
  type MetadadosCliente,
  type PeriodoRetorno,
} from '@/utils/clientes'
import { formatarDataCurta } from '@/utils/tempo'
import { calcularRitmoClientes, montarLinkWhatsappRitmo } from '@/utils/ritmo-cliente'

const PERIODOS: { id: PeriodoRetorno; rotulo: string }[] = [
  { id: 15, rotulo: '15 dias' },
  { id: 30, rotulo: '30 dias' },
  { id: 60, rotulo: '60 dias' },
]

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

function gravarJson(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // O painel segue mesmo se o navegador bloquear o armazenamento.
  }
}

export function RetornosClientes({
  agenda,
  barbearia,
}: {
  agenda: AgendamentoDetalhado[]
  barbearia: BarbeariaPublica
}) {
  const chaveManuais = chaveStorageDaBarbearia(CHAVE_CLIENTES_MANUAIS, barbearia.id)
  const chaveMetadados = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbearia.id)
  const chaveRetornos = chaveStorageDaBarbearia(CHAVE_SERVICOS_RETORNO_IDEAL, barbearia.id)

  const [periodo, setPeriodo] = useState<PeriodoRetorno>(30)
  const [manuais, setManuais] = useState<ClienteManual[]>([])
  const [metadados, setMetadados] = useState<Record<string, MetadadosCliente>>({})
  const [intervalos, setIntervalos] = useState<Record<string, number>>({})
  const [completarAberto, setCompletarAberto] = useState(false)
  const [servicoSelecionado, setServicoSelecionado] = useState('')
  const [diasTexto, setDiasTexto] = useState('30')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    setManuais(lerJson<ClienteManual[]>(chaveManuais, []))
    setMetadados(lerJson<Record<string, MetadadosCliente>>(chaveMetadados, {}))
    setIntervalos(lerIntervalosRetornoIdeal(lerJson<Record<string, unknown>>(chaveRetornos, {})))
  }, [chaveManuais, chaveMetadados, chaveRetornos])

  const todosClientes = useMemo(
    () => montarListaClientes(agenda, manuais, metadados),
    [agenda, manuais, metadados],
  )

  const retornos = useMemo(
    () => filtrarClientesRetorno(todosClientes, intervalos, periodo),
    [todosClientes, intervalos, periodo],
  )

  const semRetornoIdeal = useMemo(
    () => listarServicosSemRetornoIdeal(todosClientes, intervalos),
    [todosClientes, intervalos],
  )

  const clientesRitmo = useMemo(() => calcularRitmoClientes(agenda), [agenda])

  function salvarRetornoIdeal() {
    const dias = normalizarDiasRetornoIdeal(diasTexto)
    if (!servicoSelecionado || dias === null) {
      setAviso('Escolha um serviço e informe o retorno ideal em dias.')
      return
    }

    const proximos = {
      ...intervalos,
      [servicoSelecionado]: dias,
    }
    setIntervalos(proximos)
    gravarJson(chaveRetornos, proximos)
    setAviso('Retorno ideal salvo para este serviço.')
    setCompletarAberto(false)
    setServicoSelecionado('')
    setDiasTexto('30')
  }

  const rotuloPeriodo =
    PERIODOS.find((item) => item.id === periodo)?.rotulo.toLowerCase() ?? 'período'

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Clientes <span className="mx-1 text-muted-foreground/60">/</span> Retornos
        </p>
        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
              Retornos
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Clientes na hora de voltar, pelo retorno ideal de cada serviço. Chame pelo WhatsApp
              para marcar.
            </p>
          </div>
          <label className="flex w-full flex-col gap-1 text-sm lg:w-56">
            Retorno nos próximos
            <select
              value={periodo}
              onChange={(event) => setPeriodo(Number(event.target.value) as PeriodoRetorno)}
              className={classeCampo}
              aria-label="Retorno nos próximos"
            >
              {PERIODOS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.rotulo}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <section className="rounded-xl border border-brand-gold/30 bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand-gold" />
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Retorno inteligente pelo ritmo de cada cliente
              </h3>
              <span className="rounded-full bg-brand-gold/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-brand-gold uppercase">
                Novo
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Calculado automaticamente pelo histórico de cada cliente recorrente (2+ visitas). O
              link do WhatsApp já leva direto para agendar o mesmo serviço e barbeiro.
            </p>
          </div>
          {clientesRitmo.length > 0 ? (
            <span className="rounded-full bg-brand-gold/15 px-2.5 py-0.5 text-xs font-semibold text-brand-gold">
              {clientesRitmo.length} no momento ideal
            </span>
          ) : null}
        </div>

        {clientesRitmo.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
            Nenhum cliente recorrente está na janela de retorno hoje. Assim que clientes tiverem 2
            ou mais visitas e se aproximarem do seu intervalo médio, eles aparecem aqui.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2.5">
            {clientesRitmo.slice(0, 15).map((item) => {
              const linkWa = montarLinkWhatsappRitmo(item, barbearia.nome, barbearia.slug)
              const selo =
                item.urgencia === 'na-hora'
                  ? { texto: 'Na janela ideal', cor: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' }
                  : item.urgencia === 'atrasado'
                    ? { texto: 'Passou do ritmo', cor: 'bg-amber-500/15 text-amber-400 border-amber-500/30' }
                    : { texto: 'Em breve', cor: 'bg-sky-500/15 text-sky-400 border-sky-500/30' }

              return (
                <li
                  key={item.chave}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">{item.nome}</span>
                      <span className={cn('rounded-full border px-2 py-0.5 text-[11px] font-medium', selo.cor)}>
                        {selo.texto}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Volta a cada <strong className="text-foreground">~{item.ritmoMedioDias} dias</strong>{' '}
                      · último corte há <strong className="text-foreground">{item.diasDesdeUltimo} dias</strong>{' '}
                      ({formatarDataCurta(item.ultimaData)})
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.ultimoServico} com {item.ultimoProfissional} · {formatarTelefone(item.telefone)}
                    </p>
                  </div>

                  {linkWa ? (
                    <a
                      href={linkWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Chamar no WhatsApp
                    </a>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {aviso ? (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
        >
          {aviso}
        </p>
      ) : null}

      {semRetornoIdeal.length > 0 ? (
        <article className="rounded-xl border border-brand-gold/30 bg-brand-gold/10 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {semRetornoIdeal.length}{' '}
                {semRetornoIdeal.length === 1
                  ? 'serviço ainda sem retorno ideal'
                  : 'serviços ainda sem retorno ideal'}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Preencha o intervalo de retorno do serviço para incluir esses clientes na lista.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCompletarAberto((atual) => !atual)}
            >
              <Scissors className="h-4 w-4" />
              Preencher retorno
            </Button>
          </div>

          {completarAberto ? (
            <div className="mt-4 grid gap-3 border-t border-brand-gold/20 pt-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]">
              <label className="flex flex-col gap-1 text-sm">
                Serviço
                <select
                  value={servicoSelecionado}
                  onChange={(event) => setServicoSelecionado(event.target.value)}
                  className={classeCampo}
                >
                  <option value="">Selecione</option>
                  {semRetornoIdeal.map((servico) => (
                    <option key={servico.id} value={servico.id}>
                      {servico.nome}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Retorno ideal (dias)
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={diasTexto}
                  onChange={(event) => setDiasTexto(event.target.value)}
                  className={classeCampo}
                />
              </label>
              <div className="flex items-end">
                <Button type="button" className="w-full sm:w-auto" onClick={salvarRetornoIdeal}>
                  Salvar intervalo
                </Button>
              </div>
            </div>
          ) : null}
        </article>
      ) : null}

      {retornos.length === 0 ? (
        <section className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
            <RefreshCw className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
            Ninguém com retorno nesse período
          </h3>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Só entra aqui serviço com o retorno ideal preenchido.
          </p>
          {semRetornoIdeal.length > 0 ? (
            <Button type="button" className="mt-5" onClick={() => setCompletarAberto(true)}>
              Preencher retorno ideal
            </Button>
          ) : null}
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {retornos.length}{' '}
            {retornos.length === 1 ? 'retorno' : 'retornos'} nos próximos {rotuloPeriodo}
          </p>
          {retornos.map((cliente) => (
            <article
              key={`${cliente.telefone}-${cliente.servicoRetornoId}-${cliente.dataRetornoIdeal}`}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-sm font-semibold text-foreground">
                    {cliente.nome}
                  </h3>
                  <span
                    className={cn(
                      'rounded-full border border-brand-gold/30 bg-brand-gold/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand-gold',
                    )}
                  >
                    Retorno em {formatarDataCurta(cliente.dataRetornoIdeal)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatarTelefone(cliente.telefone)}
                  {cliente.email ? ` · ${cliente.email}` : ''}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {cliente.servicoRetorno}
                  {' · '}
                  Último atendimento em {formatarDataCurta(cliente.dataUltimaVisita)}
                  {cliente.profissionalNome ? ` · ${cliente.profissionalNome}` : ''}
                  {' · '}
                  retorno ideal a cada {cliente.diasRetornoIdeal}{' '}
                  {cliente.diasRetornoIdeal === 1 ? 'dia' : 'dias'}
                </p>
              </div>
              {cliente.telefone ? (
                <a
                  href={gerarLinkWhatsappRetornoIdeal(cliente, barbearia.nome)}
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
