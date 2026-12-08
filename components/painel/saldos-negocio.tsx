'use client'

import { ArrowLeftRight, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { dataLocal, formatarPreco } from '@/utils/tempo'

type ContaSaldo = {
  id: string
  nome: string
  tipo: 'banco' | 'caixa'
  saldo: number
  ativa: boolean
  criadoEm: string
}

type ContaPagarReceber = {
  valor: number
  vencimento: string
  status: string
  escopo?: string
  tipo?: string
}

const CHAVE_SALDOS = 'barbergold-saldos-contas'
const CHAVE_CONTAS = 'barbergold-contas-negocio'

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

export function SaldosNegocio({
  agenda,
  barbeariaId,
}: {
  agenda: AgendamentoDetalhado[]
  barbeariaId: string
}) {
  const chaveSaldos = chaveStorageDaBarbearia(CHAVE_SALDOS, barbeariaId)
  const chaveContas = chaveStorageDaBarbearia(CHAVE_CONTAS, barbeariaId)
  const hoje = dataLocal()

  const [contas, setContas] = useState<ContaSaldo[]>([])
  const [contasFluxo, setContasFluxo] = useState<ContaPagarReceber[]>([])
  const [formAberto, setFormAberto] = useState(false)
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<'banco' | 'caixa'>('banco')
  const [saldoInicial, setSaldoInicial] = useState('0')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    setContas(lerJson<ContaSaldo[]>(chaveSaldos, []))
    setContasFluxo(lerJson<ContaPagarReceber[]>(chaveContas, []))
  }, [chaveSaldos, chaveContas])

  const ativas = useMemo(() => contas.filter((c) => c.ativa), [contas])
  const nasContas = ativas.filter((c) => c.tipo === 'banco').reduce((s, c) => s + c.saldo, 0)
  const noCaixa = ativas.filter((c) => c.tipo === 'caixa').reduce((s, c) => s + c.saldo, 0)

  const aReceber = contasFluxo
    .filter(
      (c) =>
        (c.escopo ?? 'negocio') === 'negocio' &&
        c.tipo === 'receber' &&
        c.status !== 'paga' &&
        c.vencimento >= hoje,
    )
    .reduce((s, c) => s + Number(c.valor || 0), 0)

  const previstoAgenda = agenda
    .filter((item) => item.status === 'Agendado' && item.data >= hoje)
    .reduce((s, item) => s + Number(item.preco || 0), 0)

  const previsto = nasContas + noCaixa + aReceber + previstoAgenda

  function salvarConta() {
    const saldo = Number(saldoInicial.replace(',', '.'))
    if (!nome.trim() || !Number.isFinite(saldo)) {
      setAviso('Informe o nome e o saldo inicial da conta.')
      return
    }
    const nova: ContaSaldo = {
      id: `saldo-${Date.now()}`,
      nome: nome.trim(),
      tipo,
      saldo,
      ativa: true,
      criadoEm: new Date().toISOString(),
    }
    const proximas = [...contas, nova]
    setContas(proximas)
    gravarJson(chaveSaldos, proximas)
    setFormAberto(false)
    setNome('')
    setSaldoInicial('0')
    setAviso(`Conta “${nova.nome}” criada.`)
  }

  function transferir() {
    if (ativas.length < 2) {
      setAviso('Para transferir, o negócio precisa de duas contas ativas.')
      return
    }
    setAviso('Escolha origem e destino na próxima etapa de transferências.')
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Saldos
        </p>
        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">Saldos</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Onde está o dinheiro do negócio hoje.
            </p>
          </div>
          <div className="flex flex-col items-stretch gap-1 sm:items-end">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={transferir}
                disabled={ativas.length < 2}
              >
                <ArrowLeftRight className="h-4 w-4" />
                Transferir
              </Button>
              <Button type="button" size="sm" onClick={() => setFormAberto(true)}>
                <Plus className="h-4 w-4" />
                Nova conta
              </Button>
            </div>
            {ativas.length < 2 ? (
              <p className="text-xs text-muted-foreground">
                Para transferir, o negócio precisa de duas contas ativas.
              </p>
            ) : null}
          </div>
        </div>

        {aviso ? (
          <p role="status" className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm">
            {aviso}
          </p>
        ) : null}

        {formAberto ? (
          <div className="mt-4 grid gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1 text-sm">
              Nome
              <input
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                className={classeCampo}
                placeholder="Ex.: Caixa da loja, Conta PJ"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Tipo
              <select
                value={tipo}
                onChange={(event) => setTipo(event.target.value as 'banco' | 'caixa')}
                className={classeCampo}
              >
                <option value="banco">Conta bancária</option>
                <option value="caixa">Caixa / gaveta</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Saldo inicial (R$)
              <input
                type="number"
                step="0.01"
                value={saldoInicial}
                onChange={(event) => setSaldoInicial(event.target.value)}
                className={classeCampo}
              />
            </label>
            <div className="flex flex-wrap items-end gap-2">
              <Button type="button" onClick={salvarConta}>
                Salvar
              </Button>
              <Button type="button" variant="outline" onClick={() => setFormAberto(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : null}
      </header>

      <section className="grid gap-0 overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-2 xl:grid-cols-4">
        {[
          { rotulo: 'Nas contas', valor: nasContas },
          { rotulo: 'A receber', valor: aReceber },
          { rotulo: 'No caixa', valor: noCaixa },
          { rotulo: 'Previsto', valor: previsto },
        ].map((item, index) => (
          <div
            key={item.rotulo}
            className={
              index === 0
                ? 'p-4'
                : 'border-t border-border p-4 sm:border-t-0 sm:border-l xl:border-l'
            }
          >
            <p className="text-sm text-muted-foreground">{item.rotulo}</p>
            <p className="mt-2 font-heading text-2xl font-bold text-foreground">
              {formatarPreco(item.valor)}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-heading text-sm font-semibold text-foreground">
          Contas ativas · {ativas.length}
        </h3>
        {ativas.length === 0 ? (
          <p className="mt-6 py-6 text-center text-sm text-muted-foreground">
            Nenhuma conta cadastrada. Crie a primeira com “Nova conta”.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {ativas.map((conta) => (
              <li
                key={conta.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-foreground">{conta.nome}</p>
                  <p className="text-xs text-muted-foreground">
                    {conta.tipo === 'caixa' ? 'Caixa / gaveta' : 'Conta bancária'}
                  </p>
                </div>
                <p className="font-semibold">{formatarPreco(conta.saldo)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
