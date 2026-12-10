'use client'

import { Download } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { Profissional, Servico } from '@/models/tipos'
import { EVENTO_ACERTO_EQUIPE } from '@/utils/acerto-equipe'
import {
  CHAVE_COMISSAO_ACERTO,
  CHAVE_REGRAS_COMISSAO,
  EVENTO_CAIXA_FLUXO,
} from '@/utils/caixa-fluxo'
import { formatarPreco } from '@/utils/tempo'

type AbaComissao = 'servico' | 'profissional' | 'faixas' | 'base'

type RegrasComissao = {
  padrao: number | null
  porServico: Record<string, number | null>
  porProfissional: Record<string, number | null>
  base: 'bruto' | 'liquido'
}

const OPCOES_PCT: Array<{ valor: number | null; rotulo: string }> = [
  { valor: null, rotulo: 'Sem comissão' },
  { valor: 30, rotulo: '30%' },
  { valor: 40, rotulo: '40%' },
  { valor: 50, rotulo: '50%' },
  { valor: 60, rotulo: '60%' },
  { valor: 70, rotulo: '70%' },
]

const ABAS: { id: AbaComissao; rotulo: string }[] = [
  { id: 'servico', rotulo: 'Por serviço' },
  { id: 'profissional', rotulo: 'Por profissional' },
  { id: 'faixas', rotulo: 'Faixas' },
  { id: 'base', rotulo: 'Base de cálculo' },
]

function regrasVazias(): RegrasComissao {
  return { padrao: null, porServico: {}, porProfissional: {}, base: 'bruto' }
}

function lerRegras(chave: string): RegrasComissao {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return regrasVazias()
    const dados = JSON.parse(bruto) as Partial<RegrasComissao>
    return {
      padrao: typeof dados.padrao === 'number' ? dados.padrao : null,
      porServico: dados.porServico ?? {},
      porProfissional: dados.porProfissional ?? {},
      base: dados.base === 'liquido' ? 'liquido' : 'bruto',
    }
  } catch {
    return regrasVazias()
  }
}

export function Comissionamento({
  servicos,
  profissionais,
  barbeariaId,
}: {
  servicos: Servico[]
  profissionais: Profissional[]
  barbeariaId: string
}) {
  const chave = chaveStorageDaBarbearia(CHAVE_REGRAS_COMISSAO, barbeariaId)
  const chaveAcerto = chaveStorageDaBarbearia(CHAVE_COMISSAO_ACERTO, barbeariaId)

  const [aba, setAba] = useState<AbaComissao>('servico')
  const [regras, setRegras] = useState<RegrasComissao>(regrasVazias)
  const [padraoRascunho, setPadraoRascunho] = useState<string>('null')
  const [aviso, setAviso] = useState('')

  const servicosAtivos = useMemo(
    () => servicos.filter((s) => s.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [servicos],
  )
  const profissionaisAtivos = useMemo(
    () =>
      profissionais.filter((p) => p.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [profissionais],
  )

  useEffect(() => {
    const salvas = lerRegras(chave)
    setRegras(salvas)
    setPadraoRascunho(salvas.padrao === null ? 'null' : String(salvas.padrao))
  }, [chave])

  function persistir(proximas: RegrasComissao) {
    setRegras(proximas)
    try {
      window.localStorage.setItem(chave, JSON.stringify(proximas))
      if (proximas.padrao !== null) {
        window.localStorage.setItem(chaveAcerto, String(proximas.padrao))
      }
      window.dispatchEvent(
        new CustomEvent(EVENTO_CAIXA_FLUXO, { detail: { barbeariaId } }),
      )
      window.dispatchEvent(
        new CustomEvent(EVENTO_ACERTO_EQUIPE, { detail: { barbeariaId } }),
      )
    } catch {
      // ignora
    }
  }

  function salvarPadrao() {
    const valor = padraoRascunho === 'null' ? null : Number(padraoRascunho)
    const proximas = { ...regras, padrao: Number.isFinite(valor as number) ? (valor as number) : null }
    persistir(proximas)
    setAviso(
      proximas.padrao === null
        ? 'Padrão removido. Serviços sem regra ficam sem comissão.'
        : `Comissão padrão de ${proximas.padrao}% salva.`,
    )
  }

  function atualizarServico(id: string, valorTexto: string) {
    const valor = valorTexto === 'null' ? null : Number(valorTexto)
    persistir({
      ...regras,
      porServico: { ...regras.porServico, [id]: Number.isFinite(valor as number) ? (valor as number) : null },
    })
  }

  function atualizarProfissional(id: string, valorTexto: string) {
    const valor = valorTexto === 'null' ? null : Number(valorTexto)
    persistir({
      ...regras,
      porProfissional: {
        ...regras.porProfissional,
        [id]: Number.isFinite(valor as number) ? (valor as number) : null,
      },
    })
  }

  function exportarCsv() {
    const linhas = [
      ['Tipo', 'Nome', 'Comissao (%)'].join(';'),
      ['Padrao', 'Equipe', regras.padrao === null ? '' : String(regras.padrao)].join(';'),
      ...servicosAtivos.map((servico) => {
        const regra = regras.porServico[servico.id]
        const efetiva = regra === undefined ? regras.padrao : regra
        return ['Servico', servico.nome, efetiva === null || efetiva === undefined ? '' : String(efetiva)].join(';')
      }),
      ...profissionaisAtivos.map((pro) => {
        const regra = regras.porProfissional[pro.id]
        return ['Profissional', pro.nome, regra === null || regra === undefined ? '' : String(regra)].join(';')
      }),
    ]
    const blob = new Blob([`\uFEFF${linhas.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'regras-comissao.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAviso('Regras exportadas em CSV.')
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Comissionamento
        </p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
              Regras de comissão
            </h2>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={exportarCsv}>
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
        </div>

        <div
          role="tablist"
          aria-label="Tipos de regra de comissão"
          className="mt-4 flex gap-1 overflow-x-auto border-b border-border"
        >
          {ABAS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aba === item.id}
              onClick={() => setAba(item.id)}
              className={cn(
                'shrink-0 border-b-2 px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                aba === item.id
                  ? 'border-brand-gold text-brand-gold'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        <p className="mt-3 text-sm text-muted-foreground">
          A regra do serviço vale para toda a equipe. Quem tiver regra própria fica com ela. A
          comissão de produto vendido fica no cadastro de cada produto, em Estoque.
        </p>

        {aviso ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
          >
            {aviso}
          </p>
        ) : null}
      </header>

      {aba === 'servico' ? (
        <>
          <section className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <h3 className="font-heading text-sm font-semibold text-foreground">Comissão padrão</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Vale para quem executa, em todo serviço sem regra própria, inclusive nos que você
                  criar depois.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={padraoRascunho}
                  onChange={(event) => setPadraoRascunho(event.target.value)}
                  className={cn(classeCampo, 'w-40')}
                  aria-label="Comissão padrão"
                >
                  <option value="null">Sem padrão</option>
                  {OPCOES_PCT.filter((o) => o.valor !== null).map((opcao) => (
                    <option key={String(opcao.valor)} value={String(opcao.valor)}>
                      {opcao.rotulo}
                    </option>
                  ))}
                </select>
                <Button type="button" onClick={salvarPadrao}>
                  Salvar
                </Button>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Como começar — escolha a % que você paga a quem executa na maioria dos serviços. Ela
              vale para todo serviço sem regra própria.
            </p>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold text-foreground">Serviços</h3>
            {servicosAtivos.length === 0 ? (
              <p className="mt-6 py-6 text-center text-sm text-muted-foreground">
                Nenhum serviço ativo nesta conta.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {servicosAtivos.map((servico) => {
                  const atual =
                    regras.porServico[servico.id] === undefined
                      ? 'herdar'
                      : regras.porServico[servico.id] === null
                        ? 'null'
                        : String(regras.porServico[servico.id])
                  return (
                    <li
                      key={servico.id}
                      className="flex flex-col gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{servico.nome}</p>
                        <p className="text-xs text-muted-foreground">
                          {servico.duracaoMinutos} min · {formatarPreco(servico.preco)}
                        </p>
                      </div>
                      <select
                        value={atual === 'herdar' ? 'herdar' : atual}
                        onChange={(event) => {
                          const v = event.target.value
                          if (v === 'herdar') {
                            const { [servico.id]: _, ...resto } = regras.porServico
                            persistir({ ...regras, porServico: resto })
                            return
                          }
                          atualizarServico(servico.id, v)
                        }}
                        className={cn(classeCampo, 'sm:w-48')}
                        aria-label={`Comissão de ${servico.nome}`}
                      >
                        <option value="herdar">
                          {regras.padrao === null ? 'Sem comissão' : `Padrão (${regras.padrao}%)`}
                        </option>
                        {OPCOES_PCT.map((opcao) => (
                          <option
                            key={`${servico.id}-${String(opcao.valor)}`}
                            value={opcao.valor === null ? 'null' : String(opcao.valor)}
                          >
                            {opcao.rotulo}
                          </option>
                        ))}
                      </select>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      ) : null}

      {aba === 'profissional' ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold text-foreground">Por profissional</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Regra própria substitui o padrão e a regra do serviço.
          </p>
          {profissionaisAtivos.length === 0 ? (
            <p className="mt-6 py-6 text-center text-sm text-muted-foreground">
              Nenhum profissional ativo nesta conta.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {profissionaisAtivos.map((pro) => {
                const atual =
                  regras.porProfissional[pro.id] === undefined
                    ? 'herdar'
                    : regras.porProfissional[pro.id] === null
                      ? 'null'
                      : String(regras.porProfissional[pro.id])
                return (
                  <li
                    key={pro.id}
                    className="flex flex-col gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <p className="font-medium text-foreground">{pro.nome}</p>
                    <select
                      value={atual}
                      onChange={(event) => {
                        const v = event.target.value
                        if (v === 'herdar') {
                          const { [pro.id]: _, ...resto } = regras.porProfissional
                          persistir({ ...regras, porProfissional: resto })
                          return
                        }
                        atualizarProfissional(pro.id, v)
                      }}
                      className={cn(classeCampo, 'sm:w-48')}
                      aria-label={`Comissão de ${pro.nome}`}
                    >
                      <option value="herdar">Usar regra do serviço</option>
                      {OPCOES_PCT.map((opcao) => (
                        <option
                          key={`${pro.id}-${String(opcao.valor)}`}
                          value={opcao.valor === null ? 'null' : String(opcao.valor)}
                        >
                          {opcao.rotulo}
                        </option>
                      ))}
                    </select>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ) : null}

      {aba === 'faixas' ? (
        <section className="flex min-h-[14rem] flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-center">
          <h3 className="font-heading text-lg font-bold text-foreground">Faixas de comissão</h3>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Faixas por volume (ex.: acima de R$ 5.000 sobe a %) entram na próxima etapa desta conta.
          </p>
        </section>
      ) : null}

      {aba === 'base' ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold text-foreground">Base de cálculo</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Taxa da maquininha não entra na comissão quando a base é o valor bruto do serviço.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                { id: 'bruto', rotulo: 'Valor bruto do serviço' },
                { id: 'liquido', rotulo: 'Valor líquido (após taxas)' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => persistir({ ...regras, base: item.id })}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  regras.base === item.id
                    ? 'bg-foreground text-background'
                    : 'border border-border bg-surface-subtle text-muted-foreground hover:text-foreground',
                )}
              >
                {item.rotulo}
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
