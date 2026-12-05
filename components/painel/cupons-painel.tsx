'use client'

import { Plus, Search, Ticket, X } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { Servico } from '@/models/tipos'
import { formatarDataCurta, formatarPreco } from '@/utils/tempo'

type TipoCupom = 'percentual' | 'fixo'

interface Cupom {
  id: string
  codigo: string
  tipo: TipoCupom
  valor: number
  minimoCompra: number | null
  descricao: string
  validoDe: string
  validoAte: string
  limiteTotal: number | null
  usosPorCliente: number | null
  servicoIds: string[]
  ativo: boolean
  criadoEm: string
}

const CHAVE_CUPONS = 'barbergold-cupons'

function lerCupons(barbeariaId: string): Cupom[] {
  if (typeof window === 'undefined') return []
  try {
    const bruto = window.localStorage.getItem(chaveStorageDaBarbearia(CHAVE_CUPONS, barbeariaId))
    if (!bruto) return []
    const parsed = JSON.parse(bruto) as Cupom[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function salvarCupons(barbeariaId: string, itens: Cupom[]) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_CUPONS, barbeariaId),
    JSON.stringify(itens),
  )
}

function SwitchToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: () => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        checked ? 'bg-brand-gold' : 'bg-muted',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
          checked && 'translate-x-5',
        )}
      />
    </button>
  )
}

export function CuponsPainel({
  barbeariaId,
  servicos = [],
}: {
  barbeariaId: string
  servicos?: Servico[]
}) {
  const baseId = useId()
  const [busca, setBusca] = useState('')
  const [cupons, setCupons] = useState<Cupom[]>([])
  const [aberto, setAberto] = useState(false)
  const [aviso, setAviso] = useState('')

  const [codigo, setCodigo] = useState('')
  const [tipo, setTipo] = useState<TipoCupom>('percentual')
  const [valor, setValor] = useState('')
  const [minimoCompra, setMinimoCompra] = useState('')
  const [descricao, setDescricao] = useState('')
  const [validoDe, setValidoDe] = useState('')
  const [validoAte, setValidoAte] = useState('')
  const [limiteTotal, setLimiteTotal] = useState('')
  const [usosPorCliente, setUsosPorCliente] = useState('')
  const [servicoIds, setServicoIds] = useState<string[]>([])
  const [ativo, setAtivo] = useState(true)

  const servicosAtivos = useMemo(() => servicos.filter((item) => item.ativo), [servicos])

  useEffect(() => {
    setCupons(lerCupons(barbeariaId))
  }, [barbeariaId])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return cupons
    return cupons.filter(
      (item) =>
        item.codigo.toLowerCase().includes(termo) ||
        item.descricao.toLowerCase().includes(termo),
    )
  }, [cupons, busca])

  function abrirNovo() {
    setAberto(true)
    setCodigo('')
    setTipo('percentual')
    setValor('')
    setMinimoCompra('')
    setDescricao('')
    setValidoDe('')
    setValidoAte('')
    setLimiteTotal('')
    setUsosPorCliente('')
    setServicoIds([])
    setAtivo(true)
    setAviso('')
  }

  function fechar() {
    setAberto(false)
    setAviso('')
  }

  function alternarServico(id: string) {
    setServicoIds((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    )
  }

  function criarCupom() {
    const codigoLimpo = codigo.trim().toUpperCase()
    const valorNum = Number(valor.replace(',', '.'))
    if (!codigoLimpo) {
      setAviso('Informe o código do cupom.')
      return
    }
    if (cupons.some((item) => item.codigo.toUpperCase() === codigoLimpo)) {
      setAviso('Já existe um cupom com este código.')
      return
    }
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setAviso(tipo === 'percentual' ? 'Informe o valor percentual.' : 'Informe o valor fixo.')
      return
    }
    if (tipo === 'percentual' && valorNum > 100) {
      setAviso('O percentual não pode passar de 100.')
      return
    }

    const minimo = minimoCompra.trim() ? Number(minimoCompra.replace(',', '.')) : null
    const limite = limiteTotal.trim() ? Math.max(1, Math.round(Number(limiteTotal) || 1)) : null
    const porCliente = usosPorCliente.trim()
      ? Math.max(1, Math.round(Number(usosPorCliente) || 1))
      : null

    if (minimo != null && (!Number.isFinite(minimo) || minimo < 0)) {
      setAviso('Informe um valor mínimo válido.')
      return
    }

    const novo: Cupom = {
      id: `cupom-${Date.now().toString(36)}`,
      codigo: codigoLimpo,
      tipo,
      valor: valorNum,
      minimoCompra: minimo,
      descricao: descricao.trim(),
      validoDe,
      validoAte,
      limiteTotal: limite,
      usosPorCliente: porCliente,
      servicoIds,
      ativo,
      criadoEm: new Date().toISOString(),
    }
    const proximos = [novo, ...cupons]
    setCupons(proximos)
    salvarCupons(barbeariaId, proximos)
    fechar()
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Cupons
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Crie códigos promocionais aplicáveis no agendamento público.
            </p>
          </div>
        </div>
        <Button type="button" onClick={abrirNovo}>
          <Plus className="h-4 w-4" />
          Novo cupom
        </Button>
      </header>

      <label className="relative block">
        <span className="sr-only">Buscar por código ou descrição</span>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Buscar por código ou descrição"
          className={cn(classeCampo, 'pl-9')}
        />
      </label>

      {filtrados.length === 0 ? (
        <div className="flex min-h-[14rem] items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle px-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            {cupons.length === 0
              ? 'Nenhum cupom cadastrado.'
              : 'Nenhum cupom encontrado para esta busca.'}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtrados.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div>
                <p className="font-mono text-sm font-semibold tracking-wide text-foreground">
                  {item.codigo}
                </p>
                {item.descricao ? (
                  <p className="mt-1 text-sm text-muted-foreground">{item.descricao}</p>
                ) : null}
                <p className="mt-2 text-sm text-foreground">
                  {item.tipo === 'percentual'
                    ? `${item.valor}%`
                    : formatarPreco(item.valor)}
                  {item.minimoCompra != null
                    ? ` · mín. ${formatarPreco(item.minimoCompra)}`
                    : ''}
                  {item.validoAte ? ` · até ${formatarDataCurta(item.validoAte)}` : ''}
                </p>
              </div>
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase',
                  item.ativo
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                {item.ativo ? 'Ativo' : 'Inativo'}
              </span>
            </li>
          ))}
        </ul>
      )}

      {aberto ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-titulo`}
          onClick={(event) => {
            if (event.target === event.currentTarget) fechar()
          }}
        >
          <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
              <h3
                id={`${baseId}-titulo`}
                className="font-heading text-lg font-bold text-foreground"
              >
                Novo cupom
              </h3>
              <button
                type="button"
                aria-label="Fechar"
                onClick={fechar}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-5">
              <div className="flex flex-col gap-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${baseId}-codigo`} className="text-sm font-medium">
                      Código
                    </label>
                    <input
                      id={`${baseId}-codigo`}
                      className={cn(classeCampo, 'mt-1 uppercase')}
                      value={codigo}
                      onChange={(event) => setCodigo(event.target.value.toUpperCase())}
                      placeholder="BEMVINDO20"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Tipo</p>
                    <div className="mt-1 inline-flex w-full rounded-lg border border-border p-1">
                      <button
                        type="button"
                        onClick={() => setTipo('percentual')}
                        className={cn(
                          'flex-1 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          tipo === 'percentual'
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        Percentual (%)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTipo('fixo')}
                        className={cn(
                          'flex-1 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          tipo === 'fixo'
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        Valor fixo
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${baseId}-valor`} className="text-sm font-medium">
                      {tipo === 'percentual' ? 'Valor (%)' : 'Valor (R$)'}
                    </label>
                    <input
                      id={`${baseId}-valor`}
                      className={cn(classeCampo, 'mt-1')}
                      inputMode="decimal"
                      value={valor}
                      onChange={(event) => setValor(event.target.value)}
                      placeholder={tipo === 'percentual' ? '20' : '30'}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-minimo`} className="text-sm font-medium">
                      Valor mínimo de compra (R$)
                    </label>
                    <input
                      id={`${baseId}-minimo`}
                      className={cn(classeCampo, 'mt-1')}
                      inputMode="decimal"
                      value={minimoCompra}
                      onChange={(event) => setMinimoCompra(event.target.value)}
                      placeholder="Sem mínimo"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor={`${baseId}-descricao`} className="text-sm font-medium">
                    Descrição (opcional)
                  </label>
                  <textarea
                    id={`${baseId}-descricao`}
                    rows={3}
                    className={cn(classeCampo, 'mt-1 min-h-[5rem] resize-y')}
                    value={descricao}
                    onChange={(event) => setDescricao(event.target.value)}
                    placeholder="Cupom de boas-vindas"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${baseId}-de`} className="text-sm font-medium">
                      Válido de
                    </label>
                    <input
                      id={`${baseId}-de`}
                      type="date"
                      className={cn(classeCampo, 'mt-1')}
                      value={validoDe}
                      onChange={(event) => setValidoDe(event.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-ate`} className="text-sm font-medium">
                      Válido até
                    </label>
                    <input
                      id={`${baseId}-ate`}
                      type="date"
                      className={cn(classeCampo, 'mt-1')}
                      value={validoAte}
                      onChange={(event) => setValidoAte(event.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${baseId}-limite`} className="text-sm font-medium">
                      Limite total de usos
                    </label>
                    <input
                      id={`${baseId}-limite`}
                      className={cn(classeCampo, 'mt-1')}
                      inputMode="numeric"
                      value={limiteTotal}
                      onChange={(event) => setLimiteTotal(event.target.value)}
                      placeholder="Ilimitado"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-por-cliente`} className="text-sm font-medium">
                      Usos por cliente
                    </label>
                    <input
                      id={`${baseId}-por-cliente`}
                      className={cn(classeCampo, 'mt-1')}
                      inputMode="numeric"
                      value={usosPorCliente}
                      onChange={(event) => setUsosPorCliente(event.target.value)}
                      placeholder="Ilimitado"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium">Restringir a serviços (opcional)</p>
                  <div className="mt-2 rounded-xl border border-border p-3">
                    {servicosAtivos.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Cadastre serviços no painel para restringir o cupom.
                      </p>
                    ) : (
                      <ul className="flex flex-col gap-2">
                        {servicosAtivos.map((servico) => (
                          <li key={servico.id}>
                            <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                              <input
                                type="checkbox"
                                checked={servicoIds.includes(servico.id)}
                                onChange={() => alternarServico(servico.id)}
                                className="size-4 rounded border-border"
                              />
                              {servico.nome}
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Vazio = aplica a todos os serviços.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-3 py-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Cupom ativo</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Clientes só podem aplicar cupons ativos.
                    </p>
                  </div>
                  <SwitchToggle
                    checked={ativo}
                    onChange={() => setAtivo((atual) => !atual)}
                    label="Cupom ativo"
                  />
                </div>

                {aviso ? (
                  <p role="alert" className="text-sm text-destructive">
                    {aviso}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border px-4 py-3 sm:px-5">
              <Button type="button" variant="outline" onClick={fechar}>
                Cancelar
              </Button>
              <Button type="button" onClick={criarCupom}>
                Criar cupom
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
