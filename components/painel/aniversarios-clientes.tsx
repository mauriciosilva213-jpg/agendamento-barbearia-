'use client'

import { Cake, MessageCircle, UserRoundPen } from 'lucide-react'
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
  filtrarAniversariantes,
  formatarDataNascimento,
  gerarLinkWhatsappAniversario,
  montarListaClientes,
  normalizarDataNascimento,
  type ClienteManual,
  type MetadadosCliente,
  type PeriodoAniversario,
} from '@/utils/clientes'

const PERIODOS: { id: PeriodoAniversario; rotulo: string }[] = [
  { id: 'este-mes', rotulo: 'Este mês' },
  { id: 'proximo-mes', rotulo: 'Próximo mês' },
  { id: 'proximos-7-dias', rotulo: 'Próximos 7 dias' },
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

export function AniversariosClientes({
  agenda,
  barbearia,
}: {
  agenda: AgendamentoDetalhado[]
  barbearia: BarbeariaPublica
}) {
  const chaveManuais = chaveStorageDaBarbearia(CHAVE_CLIENTES_MANUAIS, barbearia.id)
  const chaveMetadados = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbearia.id)

  const [periodo, setPeriodo] = useState<PeriodoAniversario>('este-mes')
  const [manuais, setManuais] = useState<ClienteManual[]>([])
  const [metadados, setMetadados] = useState<Record<string, MetadadosCliente>>({})
  const [completarAberto, setCompletarAberto] = useState(false)
  const [telefoneSelecionado, setTelefoneSelecionado] = useState('')
  const [dataNascimento, setDataNascimento] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    setManuais(lerJson<ClienteManual[]>(chaveManuais, []))
    setMetadados(lerJson<Record<string, MetadadosCliente>>(chaveMetadados, {}))
  }, [chaveManuais, chaveMetadados])

  const todosClientes = useMemo(
    () => montarListaClientes(agenda, manuais, metadados),
    [agenda, manuais, metadados],
  )

  const aniversariantes = useMemo(
    () => filtrarAniversariantes(todosClientes, periodo),
    [todosClientes, periodo],
  )

  const semNascimento = useMemo(
    () => todosClientes.filter((cliente) => !cliente.dataNascimento),
    [todosClientes],
  )

  function salvarNascimento() {
    const telefone = telefoneSelecionado.replace(/\D/g, '')
    const data = normalizarDataNascimento(dataNascimento)
    if (!telefone || !data) {
      setAviso('Escolha um cliente e informe uma data de nascimento válida.')
      return
    }

    const proximos = {
      ...metadados,
      [telefone]: {
        ...(metadados[telefone] ?? {}),
        dataNascimento: data,
      },
    }
    setMetadados(proximos)
    gravarJson(chaveMetadados, proximos)
    setAviso('Data de nascimento salva neste cadastro.')
    setCompletarAberto(false)
    setTelefoneSelecionado('')
    setDataNascimento('')
  }

  const rotuloPeriodo =
    PERIODOS.find((item) => item.id === periodo)?.rotulo.toLowerCase() ?? 'período'

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Clientes <span className="mx-1 text-muted-foreground/60">/</span> Aniversários
        </p>
        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
              Aniversários
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Clientes que fazem aniversário no período. Mande os parabéns pelo WhatsApp.
            </p>
          </div>
          <label className="flex w-full flex-col gap-1 text-sm lg:w-56">
            Período
            <select
              value={periodo}
              onChange={(event) => setPeriodo(event.target.value as PeriodoAniversario)}
              className={classeCampo}
              aria-label="Período dos aniversários"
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

      {aviso ? (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
        >
          {aviso}
        </p>
      ) : null}

      {semNascimento.length > 0 ? (
        <article className="rounded-xl border border-brand-gold/30 bg-brand-gold/10 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {semNascimento.length}{' '}
                {semNascimento.length === 1
                  ? 'cliente ainda sem data de nascimento'
                  : 'clientes ainda sem data de nascimento'}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Só entra na lista de aniversários quem tem a data no cadastro desta unidade.
              </p>
            </div>
            <Button type="button" variant="outline" onClick={() => setCompletarAberto((atual) => !atual)}>
              <UserRoundPen className="h-4 w-4" />
              Completar cadastro
            </Button>
          </div>

          {completarAberto ? (
            <div className="mt-4 grid gap-3 border-t border-brand-gold/20 pt-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]">
              <label className="flex flex-col gap-1 text-sm">
                Cliente
                <select
                  value={telefoneSelecionado}
                  onChange={(event) => setTelefoneSelecionado(event.target.value)}
                  className={classeCampo}
                >
                  <option value="">Selecione</option>
                  {semNascimento.map((cliente) => (
                    <option key={cliente.telefone} value={cliente.telefone}>
                      {cliente.nome} · {formatarTelefone(cliente.telefone)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Data de nascimento
                <input
                  type="date"
                  value={dataNascimento}
                  onChange={(event) => setDataNascimento(event.target.value)}
                  className={classeCampo}
                />
              </label>
              <div className="flex items-end">
                <Button type="button" className="w-full sm:w-auto" onClick={salvarNascimento}>
                  Salvar data
                </Button>
              </div>
            </div>
          ) : null}
        </article>
      ) : null}

      {aniversariantes.length === 0 ? (
        <section className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
            <Cake className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
            Ninguém faz aniversário nesse período
          </h3>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Só entra aqui quem tem a data de nascimento no cadastro.
          </p>
          {semNascimento.length > 0 ? (
            <Button
              type="button"
              className="mt-5"
              onClick={() => setCompletarAberto(true)}
            >
              Completar cadastro
            </Button>
          ) : null}
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {aniversariantes.length}{' '}
            {aniversariantes.length === 1 ? 'aniversariante' : 'aniversariantes'} em {rotuloPeriodo}
          </p>
          {aniversariantes.map((cliente) => (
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
                    {formatarDataNascimento(cliente.dataNascimento ?? '')}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatarTelefone(cliente.telefone)}
                  {cliente.email ? ` · ${cliente.email}` : ''}
                </p>
              </div>
              {cliente.telefone ? (
                <a
                  href={gerarLinkWhatsappAniversario(cliente, barbearia.nome)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-sm font-semibold text-white hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Parabenizar no WhatsApp
                </a>
              ) : null}
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
