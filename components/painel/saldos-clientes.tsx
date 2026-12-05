'use client'

import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, Profissional } from '@/models/tipos'
import { apenasDigitos } from '@/utils/telefone'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

type SaldoCliente = {
  telefone: string
  nome: string
  /** Positivo = crédito do cliente; negativo = dívida com o negócio. */
  saldo: number
  profissionalId?: string | null
  atualizadoEm: string
}

const CHAVE_SALDOS = 'barbergold-saldos-clientes'
const CHAVE_VENDA_FIADA = 'barbergold-venda-fiada'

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
    // ignora
  }
}

function haFechamentoIncompleto(agenda: AgendamentoDetalhado[], hoje: string): boolean {
  const limite = dataParaDate(hoje)
  limite.setDate(limite.getDate() - 90)
  const inicio = dataLocal(limite)
  return agenda.some(
    (item) =>
      item.status === 'Concluído' &&
      item.data >= inicio &&
      item.data <= hoje &&
      Number(item.preco || 0) < 0,
  )
}

export function SaldosClientes({
  agenda,
  profissionais,
  barbeariaId,
}: {
  agenda: AgendamentoDetalhado[]
  profissionais: Profissional[]
  barbeariaId: string
}) {
  const hoje = dataLocal()
  const chaveSaldos = chaveStorageDaBarbearia(CHAVE_SALDOS, barbeariaId)
  const chaveFiada = chaveStorageDaBarbearia(CHAVE_VENDA_FIADA, barbeariaId)

  const [saldos, setSaldos] = useState<SaldoCliente[]>([])
  const [vendaFiada, setVendaFiada] = useState(false)
  const [busca, setBusca] = useState('')
  const [profissionalId, setProfissionalId] = useState('todos')

  useEffect(() => {
    setSaldos(lerJson<SaldoCliente[]>(chaveSaldos, []))
    try {
      setVendaFiada(window.localStorage.getItem(chaveFiada) === '1')
    } catch {
      setVendaFiada(false)
    }
  }, [chaveSaldos, chaveFiada])

  function alternarVendaFiada() {
    const proximo = !vendaFiada
    setVendaFiada(proximo)
    try {
      window.localStorage.setItem(chaveFiada, proximo ? '1' : '0')
    } catch {
      // ignora
    }
  }

  const profissionaisAtivos = useMemo(
    () => profissionais.filter((pro) => pro.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [profissionais],
  )

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    const digitos = apenasDigitos(busca)
    return saldos
      .filter((item) => item.saldo !== 0)
      .filter((item) => {
        if (profissionalId !== 'todos' && item.profissionalId !== profissionalId) return false
        if (!termo && !digitos) return true
        const nomeOk = item.nome.toLowerCase().includes(termo)
        const telOk = digitos.length > 0 && apenasDigitos(item.telefone).includes(digitos)
        return nomeOk || telOk
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [saldos, busca, profissionalId])

  const devido = useMemo(
    () =>
      saldos.filter((item) => item.saldo < 0).reduce((soma, item) => soma + Math.abs(item.saldo), 0),
    [saldos],
  )
  const credito = useMemo(
    () => saldos.filter((item) => item.saldo > 0).reduce((soma, item) => soma + item.saldo, 0),
    [saldos],
  )
  const liquido = credito - devido
  const fechouFaltando = haFechamentoIncompleto(agenda, hoje)

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Saldos dos clientes
        </p>
        <h2 className="mt-3 font-heading text-lg font-bold tracking-tight text-foreground">
          Saldos dos clientes
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Quem deve ao negócio e quem tem crédito para usar, cliente por cliente.
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-sm font-bold tracking-tight text-foreground">
                Venda fiada
              </h3>
              <span
                className={cn(
                  'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium',
                  vendaFiada
                    ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800'
                    : 'border-border bg-surface-subtle text-muted-foreground',
                )}
              >
                {vendaFiada ? 'Ligada' : 'Desligada'}
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Permite fechar atendimento com valor em aberto. O cliente fica devendo ao negócio.
              Use com cuidado: a dívida aparece aqui e precisa ser cobrada depois.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={vendaFiada}
            aria-label="Alternar venda fiada"
            onClick={alternarVendaFiada}
            className={cn(
              'relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              vendaFiada ? 'bg-brand-gold' : 'bg-muted',
            )}
          >
            <span
              className={cn(
                'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
                vendaFiada && 'translate-x-5',
              )}
            />
          </button>
        </div>

        <p
          className={cn(
            'mt-3 rounded-lg border px-3 py-2 text-sm',
            fechouFaltando
              ? 'border-amber-500/30 bg-amber-50 text-amber-950'
              : 'border-sky-500/20 bg-sky-50 text-sky-950',
          )}
        >
          {fechouFaltando
            ? 'Houve atendimento fechado com valor em aberto nos últimos 90 dias: revise a venda fiada.'
            : 'Nenhum atendimento fechou faltando dinheiro nos últimos 90 dias: pode deixar desligada.'}
        </p>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Devido ao negócio</p>
            <p className="mt-1 text-lg font-semibold tracking-tight text-red-600">
              {formatarPreco(devido)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Crédito dos clientes</p>
            <p className="mt-1 text-lg font-semibold tracking-tight text-foreground">
              {formatarPreco(credito)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Saldo líquido</p>
            <p
              className={cn(
                'mt-1 text-lg font-semibold tracking-tight',
                liquido < 0 ? 'text-red-600' : 'text-foreground',
              )}
            >
              {formatarPreco(liquido)}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Buscar por nome ou telefone</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Buscar por nome ou telefone"
              className={`${classeCampo} pl-9`}
            />
          </label>
          <label className="sm:w-56">
            <span className="sr-only">Filtrar por profissional</span>
            <select
              value={profissionalId}
              onChange={(event) => setProfissionalId(event.target.value)}
              className={classeCampo}
            >
              <option value="todos">Todos os profissionais</option>
              {profissionaisAtivos.map((pro) => (
                <option key={pro.id} value={pro.id}>
                  {pro.nome}
                </option>
              ))}
            </select>
          </label>
        </div>

        {filtrados.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-border bg-surface-subtle px-4 py-10 text-center text-sm text-muted-foreground">
            Nenhum cliente com saldo em aberto. O crédito aparece aqui quando sobra troco ou alguém
            recarrega; com a venda fiada ligada, a dívida também.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
            {filtrados.map((item) => (
              <li
                key={item.telefone}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.nome}</p>
                  <p className="text-xs text-muted-foreground">{item.telefone}</p>
                </div>
                <p
                  className={cn(
                    'text-sm font-semibold',
                    item.saldo < 0 ? 'text-red-600' : 'text-emerald-700',
                  )}
                >
                  {item.saldo < 0 ? 'Deve ' : 'Crédito '}
                  {formatarPreco(Math.abs(item.saldo))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
