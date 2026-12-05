'use client'

import {
  ArrowDownRight,
  Gift,
  Plus,
  Save,
  Search,
  Settings2,
  Sparkles,
  Star,
  UserPlus,
  Users,
} from 'lucide-react'
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { formatarTelefone } from '@/utils/telefone'

type AbaFidelidade = 'clientes' | 'recompensas' | 'niveis' | 'resgates'
type ModoPontuacao = 'valor' | 'visita'

interface ContaFidelidade {
  id: string
  nome: string
  telefone: string
  email: string
  pontos: number
  tier: string
}

interface RecompensaFidelidade {
  id: string
  nome: string
  descricao: string
  pontos: number
  criadoEm: string
}

const ABAS: { id: AbaFidelidade; rotulo: string }[] = [
  { id: 'clientes', rotulo: 'Clientes' },
  { id: 'recompensas', rotulo: 'Recompensas' },
  { id: 'niveis', rotulo: 'Níveis' },
  { id: 'resgates', rotulo: 'Resgates' },
]

const CHAVE_PROGRAMA = 'barbergold-fidelidade-programa'
const CHAVE_RECOMPENSAS = 'barbergold-fidelidade-recompensas'

interface ConfigFidelidade {
  ativo: boolean
  modoPontuacao: ModoPontuacao
  pontosPorReal: number
  expiracaoDias: string
  pontosClube: boolean
  indicacao: boolean
}

function configPadrao(): ConfigFidelidade {
  return {
    ativo: false,
    modoPontuacao: 'valor',
    pontosPorReal: 1,
    expiracaoDias: '',
    pontosClube: true,
    indicacao: false,
  }
}

function MetricCard({
  titulo,
  valor,
  detalhe,
  icone,
  tom,
}: {
  titulo: string
  valor: string
  detalhe: ReactNode
  icone: ReactNode
  tom: 'verde' | 'azul' | 'laranja'
}) {
  const fundo =
    tom === 'verde'
      ? 'bg-emerald-50 text-emerald-700'
      : tom === 'laranja'
        ? 'bg-orange-50 text-orange-700'
        : 'bg-brand-gold/15 text-brand-gold'

  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{titulo}</p>
        <span className={cn('inline-flex size-8 items-center justify-center rounded-full', fundo)}>
          {icone}
        </span>
      </div>
      <p className="mt-3 font-heading text-2xl font-bold tracking-tight text-foreground">{valor}</p>
      <div className="mt-1 text-xs text-muted-foreground">{detalhe}</div>
    </article>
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

function lerConfig(barbeariaId: string): ConfigFidelidade {
  const padrao = configPadrao()
  if (typeof window === 'undefined') return padrao
  try {
    const bruto = window.localStorage.getItem(chaveStorageDaBarbearia(CHAVE_PROGRAMA, barbeariaId))
    if (!bruto) return padrao
    if (bruto === '1' || bruto === '0') {
      return { ...padrao, ativo: bruto === '1' }
    }
    const parsed = JSON.parse(bruto) as Partial<ConfigFidelidade>
    return {
      ativo: parsed.ativo === true,
      modoPontuacao: parsed.modoPontuacao === 'visita' ? 'visita' : 'valor',
      pontosPorReal: Math.max(0, Number(parsed.pontosPorReal) || 1),
      expiracaoDias: parsed.expiracaoDias ?? '',
      pontosClube: parsed.pontosClube !== false,
      indicacao: parsed.indicacao === true,
    }
  } catch {
    return padrao
  }
}

function salvarConfig(barbeariaId: string, config: ConfigFidelidade) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_PROGRAMA, barbeariaId),
    JSON.stringify(config),
  )
}

function lerRecompensas(barbeariaId: string): RecompensaFidelidade[] {
  if (typeof window === 'undefined') return []
  try {
    const bruto = window.localStorage.getItem(
      chaveStorageDaBarbearia(CHAVE_RECOMPENSAS, barbeariaId),
    )
    if (!bruto) return []
    const parsed = JSON.parse(bruto) as RecompensaFidelidade[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function salvarRecompensas(barbeariaId: string, itens: RecompensaFidelidade[]) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_RECOMPENSAS, barbeariaId),
    JSON.stringify(itens),
  )
}

export function FidelidadePainel({
  barbeariaId,
  agenda = [],
}: {
  barbeariaId: string
  agenda?: AgendamentoDetalhado[]
}) {
  const baseId = useId()
  const [aba, setAba] = useState<AbaFidelidade>('clientes')
  const [config, setConfig] = useState<ConfigFidelidade>(configPadrao)
  const [busca, setBusca] = useState('')
  const [recompensas, setRecompensas] = useState<RecompensaFidelidade[]>([])
  const [criando, setCriando] = useState(false)
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [pontos, setPontos] = useState('10')
  const [aviso, setAviso] = useState('')
  const [avisoConfig, setAvisoConfig] = useState('')

  const ativo = config.ativo

  useEffect(() => {
    setConfig(lerConfig(barbeariaId))
    setRecompensas(lerRecompensas(barbeariaId))
  }, [barbeariaId])

  const contas = useMemo<ContaFidelidade[]>(() => {
    const mapa = new Map<string, ContaFidelidade>()
    for (const item of agenda) {
      if (item.status !== 'Concluído') continue
      const telefone = item.telefone.replace(/\D/g, '')
      if (!telefone) continue
      const atual = mapa.get(telefone)
      if (atual) {
        atual.pontos += 1
      } else {
        mapa.set(telefone, {
          id: telefone,
          nome: item.clienteNome,
          telefone: item.telefone,
          email: '',
          pontos: 1,
          tier: 'Bronze',
        })
      }
    }
    return Array.from(mapa.values()).sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome))
  }, [agenda])

  const contasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return contas
    return contas.filter(
      (item) =>
        item.nome.toLowerCase().includes(termo) ||
        item.telefone.replace(/\D/g, '').includes(termo.replace(/\D/g, '')) ||
        item.email.toLowerCase().includes(termo),
    )
  }, [contas, busca])

  const pontosEmitidos = contas.reduce((acc, item) => acc + item.pontos, 0)
  const pontosResgatados = 0
  const totalResgates = 0
  const pctResgatado =
    pontosEmitidos > 0 ? Math.round((pontosResgatados / pontosEmitidos) * 100) : 0

  function atualizarConfig(parcial: Partial<ConfigFidelidade>) {
    setConfig((atual) => ({ ...atual, ...parcial }))
    setAvisoConfig('')
  }

  function alternarPrograma() {
    atualizarConfig({ ativo: !config.ativo })
  }

  function salvarConfiguracoes() {
    salvarConfig(barbeariaId, config)
    setAvisoConfig('Configurações salvas.')
  }

  function abrirRecompensa() {
    setAba('recompensas')
    setCriando(true)
    setNome('')
    setDescricao('')
    setPontos('10')
    setAviso('')
  }

  function salvarRecompensa() {
    const nomeLimpo = nome.trim()
    const pts = Math.max(1, Math.round(Number(pontos) || 1))
    if (!nomeLimpo) {
      setAviso('Informe o nome da recompensa.')
      return
    }
    const nova: RecompensaFidelidade = {
      id: `rec-${Date.now().toString(36)}`,
      nome: nomeLimpo,
      descricao: descricao.trim(),
      pontos: pts,
      criadoEm: new Date().toISOString(),
    }
    const proximas = [nova, ...recompensas]
    setRecompensas(proximas)
    salvarRecompensas(barbeariaId, proximas)
    setCriando(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-brand-gold uppercase">
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            Programa de Fidelidade
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Fidelidade
            </h2>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                ativo
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  ativo ? 'bg-emerald-500' : 'bg-muted-foreground',
                )}
              />
              {ativo ? 'Ativo' : 'Inativo'}
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Acompanhe pontos, recompensas e a fidelidade dos seus clientes.
          </p>
        </div>
        <Button type="button" variant={ativo ? 'outline' : 'default'} onClick={alternarPrograma}>
          {ativo ? 'Desativar programa' : 'Ativar programa'}
        </Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          titulo="Contas ativas"
          valor={String(contas.length)}
          detalhe={`de ${contas.length} total`}
          tom="verde"
          icone={<Users className="h-4 w-4" aria-hidden="true" />}
        />
        <MetricCard
          titulo="Pontos emitidos"
          valor={String(pontosEmitidos)}
          detalhe="pontos totais"
          tom="azul"
          icone={<Sparkles className="h-4 w-4" aria-hidden="true" />}
        />
        <MetricCard
          titulo="Pontos resgatados"
          valor={String(pontosResgatados)}
          detalhe={
            <span className="inline-flex items-center gap-1 text-red-600">
              <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              {pctResgatado}% do total
            </span>
          }
          tom="verde"
          icone={<ArrowDownRight className="h-4 w-4" aria-hidden="true" />}
        />
        <MetricCard
          titulo="Resgates"
          valor={String(totalResgates)}
          detalhe="—"
          tom="laranja"
          icone={<Gift className="h-4 w-4" aria-hidden="true" />}
        />
      </div>

      <div
        role="tablist"
        aria-label="Seções de fidelidade"
        className="inline-flex w-fit flex-wrap gap-1 rounded-full border border-border bg-card p-1"
      >
        {ABAS.map((item) => {
          const selecionada = aba === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${baseId}-aba-${item.id}`}
              aria-selected={selecionada}
              aria-controls={`${baseId}-painel-${item.id}`}
              onClick={() => setAba(item.id)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                selecionada
                  ? 'bg-muted text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.rotulo}
            </button>
          )
        })}
      </div>

      {aba === 'clientes' ? (
        <section
          id={`${baseId}-painel-clientes`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-clientes`}
          className="rounded-xl border border-border bg-card p-4 sm:p-5"
        >
          <h3 className="font-heading text-base font-semibold text-foreground">
            Contas de fidelidade
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Saldo de pontos e tier de cada cliente.
          </p>

          <label className="relative mt-4 block">
            <span className="sr-only">Buscar por nome, telefone ou email</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Buscar por nome, telefone ou email..."
              className={cn(classeCampo, 'pl-9')}
            />
          </label>

          {contasFiltradas.length === 0 ? (
            <div className="mt-4 flex min-h-[12rem] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle px-4 py-10 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 font-heading text-sm font-semibold text-foreground">
                Nenhuma conta de fidelidade
              </p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Contas serão criadas automaticamente quando clientes completarem agendamentos.
              </p>
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {contasFiltradas.map((conta) => (
                <li
                  key={conta.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3"
                >
                  <div>
                    <p className="font-heading text-sm font-semibold text-foreground">{conta.nome}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatarTelefone(conta.telefone)} · {conta.tier}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-brand-gold">
                    {conta.pontos} {conta.pontos === 1 ? 'ponto' : 'pontos'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {aba === 'recompensas' ? (
        <section
          id={`${baseId}-painel-recompensas`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-recompensas`}
          className="rounded-xl border border-border bg-card p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-heading text-base font-semibold text-foreground">Recompensas</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Benefícios que o cliente pode resgatar com pontos.
              </p>
            </div>
            <Button type="button" size="sm" onClick={abrirRecompensa}>
              <Plus className="h-4 w-4" />
              Nova recompensa
            </Button>
          </div>

          {recompensas.length === 0 ? (
            <div className="mt-4 flex min-h-[10rem] items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle px-4 py-8 text-center">
              <p className="text-sm text-muted-foreground">Nenhuma recompensa cadastrada.</p>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {recompensas.map((item) => (
                <li key={item.id} className="rounded-xl border border-border bg-surface-subtle p-4">
                  <h4 className="font-heading text-sm font-semibold text-foreground">{item.nome}</h4>
                  {item.descricao ? (
                    <p className="mt-1 text-sm text-muted-foreground">{item.descricao}</p>
                  ) : null}
                  <p className="mt-2 text-sm font-semibold text-brand-gold">
                    {item.pontos} {item.pontos === 1 ? 'ponto' : 'pontos'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {aba === 'niveis' ? (
        <section
          id={`${baseId}-painel-niveis`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-niveis`}
          className="rounded-xl border border-border bg-card px-4 py-10 text-center"
        >
          <h3 className="font-heading text-base font-semibold text-foreground">Níveis</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Defina tiers como Bronze, Prata e Ouro conforme o saldo de pontos dos clientes.
          </p>
        </section>
      ) : null}

      {aba === 'resgates' ? (
        <section
          id={`${baseId}-painel-resgates`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-resgates`}
          className="rounded-xl border border-border bg-card px-4 py-10 text-center"
        >
          <h3 className="font-heading text-base font-semibold text-foreground">Resgates</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Quando houver resgates, o histórico aparece aqui.
          </p>
        </section>
      ) : null}

      <section className="mt-2 flex flex-col gap-4 border-t border-border pt-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Configuração
            </p>
            <h3 className="mt-1 font-heading text-xl font-bold tracking-tight text-foreground">
              Regras do programa
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Como pontos são calculados, expirados e promovidos.
            </p>
          </div>
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold">
            <Settings2 className="h-4 w-4" aria-hidden="true" />
          </span>
        </header>

        <article className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
              <Star className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Ativar programa de fidelidade
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Quando ativado, clientes acumulam pontos em cada agendamento concluído.
              </p>
            </div>
          </div>
          <SwitchToggle
            checked={config.ativo}
            onChange={alternarPrograma}
            label="Ativar programa de fidelidade"
          />
        </article>

        <article className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <h4 className="font-heading text-base font-semibold text-foreground">
            Regras de pontuação
          </h4>
          <p className="mt-1 text-sm text-muted-foreground">
            Defina como os pontos são calculados e quanto tempo duram.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${baseId}-modo`} className="text-sm font-medium">
                Modo de pontuação
              </label>
              <select
                id={`${baseId}-modo`}
                className={cn(classeCampo, 'mt-1')}
                value={config.modoPontuacao}
                onChange={(event) =>
                  atualizarConfig({ modoPontuacao: event.target.value as ModoPontuacao })
                }
              >
                <option value="valor">Por valor gasto (R$)</option>
                <option value="visita">Por visita concluída</option>
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                Define como os pontos são calculados.
              </p>
            </div>
            <div>
              <label htmlFor={`${baseId}-pontos-real`} className="text-sm font-medium">
                {config.modoPontuacao === 'valor' ? 'Pontos por R$ 1,00' : 'Pontos por visita'}
              </label>
              <input
                id={`${baseId}-pontos-real`}
                className={cn(classeCampo, 'mt-1')}
                inputMode="decimal"
                value={String(config.pontosPorReal)}
                onChange={(event) =>
                  atualizarConfig({
                    pontosPorReal: Math.max(0, Number(event.target.value.replace(',', '.')) || 0),
                  })
                }
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {config.modoPontuacao === 'valor'
                  ? 'Ex: 1 = cliente ganha 1 ponto por real gasto.'
                  : 'Ex: 10 = cliente ganha 10 pontos por visita concluída.'}
              </p>
            </div>
          </div>

          <div className="mt-3">
            <label htmlFor={`${baseId}-expiracao`} className="text-sm font-medium">
              Expiração de pontos (dias)
            </label>
            <input
              id={`${baseId}-expiracao`}
              className={cn(classeCampo, 'mt-1')}
              inputMode="numeric"
              value={config.expiracaoDias}
              onChange={(event) => atualizarConfig({ expiracaoDias: event.target.value })}
              placeholder="Sem expiração"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Deixe em branco para pontos que não expiram.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-subtle px-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Assinantes do clube acumulam pontos em franquia coberta
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Mesmo em serviços cobertos pelo clube, o cliente ganha pontos sobre o preço de
                tabela.
              </p>
            </div>
            <SwitchToggle
              checked={config.pontosClube}
              onChange={() => atualizarConfig({ pontosClube: !config.pontosClube })}
              label="Assinantes do clube acumulam pontos em franquia coberta"
            />
          </div>
        </article>

        <article className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Programa de indicação</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Clientes podem indicar amigos e ambos ganham pontos quando o indicado completa o
                primeiro agendamento.
              </p>
            </div>
          </div>
          <SwitchToggle
            checked={config.indicacao}
            onChange={() => atualizarConfig({ indicacao: !config.indicacao })}
            label="Programa de indicação"
          />
        </article>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {avisoConfig ? (
            <p role="status" className="text-sm text-emerald-700">
              {avisoConfig}
            </p>
          ) : null}
          <Button type="button" onClick={salvarConfiguracoes}>
            <Save className="h-4 w-4" />
            Salvar configurações
          </Button>
        </div>
      </section>

      {criando ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-dialog-titulo`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setCriando(false)
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-xl">
            <h3
              id={`${baseId}-dialog-titulo`}
              className="font-heading text-lg font-bold text-foreground"
            >
              Nova recompensa
            </h3>
            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label htmlFor={`${baseId}-nome`} className="text-sm font-medium">
                  Nome
                </label>
                <input
                  id={`${baseId}-nome`}
                  className={cn(classeCampo, 'mt-1')}
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  placeholder="Ex.: Corte grátis"
                />
              </div>
              <div>
                <label htmlFor={`${baseId}-desc`} className="text-sm font-medium">
                  Descrição
                </label>
                <input
                  id={`${baseId}-desc`}
                  className={cn(classeCampo, 'mt-1')}
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                  placeholder="Opcional"
                />
              </div>
              <div>
                <label htmlFor={`${baseId}-pontos`} className="text-sm font-medium">
                  Pontos para resgate
                </label>
                <input
                  id={`${baseId}-pontos`}
                  className={cn(classeCampo, 'mt-1')}
                  inputMode="numeric"
                  value={pontos}
                  onChange={(event) => setPontos(event.target.value)}
                />
              </div>
              {aviso ? (
                <p role="alert" className="text-sm text-destructive">
                  {aviso}
                </p>
              ) : null}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCriando(false)}>
                Cancelar
              </Button>
              <Button type="button" onClick={salvarRecompensa}>
                Salvar
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
