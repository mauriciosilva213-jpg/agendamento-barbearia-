'use client'

import {
  ArrowDownRight,
  Gift,
  Plus,
  Save,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import {
  configFidelidadePadrao,
  criarIdFidelidade,
  lerConfigFidelidade,
  lerNiveisFidelidade,
  lerRecompensasFidelidade,
  lerResgatesFidelidade,
  montarContasFidelidade,
  niveisFidelidadePadrao,
  resgatarRecompensaFidelidade,
  salvarConfigFidelidade,
  salvarNiveisFidelidade,
  salvarRecompensasFidelidade,
  type ConfigFidelidade,
  type ModoPontuacao,
  type NivelFidelidade,
  type RecompensaFidelidade,
  type ResgateFidelidade,
} from '@/utils/fidelidade'
import { formatarTelefone } from '@/utils/telefone'
import { formatarPreco } from '@/utils/tempo'

type AbaFidelidade = 'clientes' | 'recompensas' | 'niveis' | 'resgates'

const ABAS: { id: AbaFidelidade; rotulo: string }[] = [
  { id: 'clientes', rotulo: 'Clientes' },
  { id: 'recompensas', rotulo: 'Recompensas' },
  { id: 'niveis', rotulo: 'Níveis' },
  { id: 'resgates', rotulo: 'Resgates' },
]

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

export function FidelidadePainel({
  barbeariaId,
  agenda = [],
}: {
  barbeariaId: string
  agenda?: AgendamentoDetalhado[]
}) {
  const baseId = useId()
  const [aba, setAba] = useState<AbaFidelidade>('clientes')
  const [config, setConfig] = useState<ConfigFidelidade>(configFidelidadePadrao)
  const [busca, setBusca] = useState('')
  const [recompensas, setRecompensas] = useState<RecompensaFidelidade[]>([])
  const [niveis, setNiveis] = useState<NivelFidelidade[]>(niveisFidelidadePadrao)
  const [resgates, setResgates] = useState<ResgateFidelidade[]>([])
  const [criando, setCriando] = useState(false)
  const [resgatandoTelefone, setResgatandoTelefone] = useState<string | null>(null)
  const [recompensaResgateId, setRecompensaResgateId] = useState('')
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [pontos, setPontos] = useState('10')
  const [descontoReais, setDescontoReais] = useState('')
  const [aviso, setAviso] = useState('')
  const [avisoConfig, setAvisoConfig] = useState('')

  const ativo = config.ativo

  function recarregar() {
    setConfig(lerConfigFidelidade(barbeariaId))
    setRecompensas(lerRecompensasFidelidade(barbeariaId))
    setNiveis(lerNiveisFidelidade(barbeariaId))
    setResgates(lerResgatesFidelidade(barbeariaId))
  }

  useEffect(() => {
    recarregar()
  }, [barbeariaId])

  const contas = useMemo(
    () =>
      montarContasFidelidade({
        agenda,
        config,
        resgates,
        niveis,
      }),
    [agenda, config, resgates, niveis],
  )

  const contasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return contas
    return contas.filter(
      (item) =>
        item.nome.toLowerCase().includes(termo) ||
        item.telefone.replace(/\D/g, '').includes(termo.replace(/\D/g, '')),
    )
  }, [contas, busca])

  const pontosEmitidos = contas.reduce((acc, item) => acc + item.pontosGanhos, 0)
  const pontosResgatados = contas.reduce((acc, item) => acc + item.pontosResgatados, 0)
  const totalResgates = resgates.length
  const pctResgatado =
    pontosEmitidos > 0 ? Math.round((pontosResgatados / pontosEmitidos) * 100) : 0

  function atualizarConfig(parcial: Partial<ConfigFidelidade>) {
    setConfig((atual) => ({ ...atual, ...parcial }))
    setAvisoConfig('')
  }

  function alternarPrograma() {
    const proxima = { ...config, ativo: !config.ativo }
    setConfig(proxima)
    salvarConfigFidelidade(barbeariaId, proxima)
  }

  function salvarConfiguracoes() {
    salvarConfigFidelidade(barbeariaId, config)
    setAvisoConfig('Configurações salvas.')
  }

  function abrirRecompensa() {
    setAba('recompensas')
    setCriando(true)
    setNome('')
    setDescricao('')
    setPontos('10')
    setDescontoReais('')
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
      id: criarIdFidelidade('rec'),
      nome: nomeLimpo,
      descricao: descricao.trim(),
      pontos: pts,
      descontoReais: descontoReais ? Math.max(0, Number(descontoReais.replace(',', '.')) || 0) : 0,
      criadoEm: new Date().toISOString(),
    }
    const proximas = [nova, ...recompensas]
    setRecompensas(proximas)
    salvarRecompensasFidelidade(barbeariaId, proximas)
    setCriando(false)
  }

  function excluirRecompensa(id: string) {
    const proximas = recompensas.filter((item) => item.id !== id)
    setRecompensas(proximas)
    salvarRecompensasFidelidade(barbeariaId, proximas)
  }

  function salvarNiveis() {
    const limpos = [...niveis]
      .map((item) => ({
        ...item,
        nome: item.nome.trim() || 'Nível',
        pontosMinimos: Math.max(0, Math.round(item.pontosMinimos) || 0),
      }))
      .sort((a, b) => a.pontosMinimos - b.pontosMinimos)
    setNiveis(limpos)
    salvarNiveisFidelidade(barbeariaId, limpos)
    setAvisoConfig('Níveis salvos.')
  }

  function confirmarResgate(telefone: string, clienteNome: string, pontosDisponiveis: number) {
    const recompensa = recompensas.find((item) => item.id === recompensaResgateId)
    if (!recompensa) {
      setAviso('Escolha uma recompensa.')
      return
    }
    const resultado = resgatarRecompensaFidelidade(barbeariaId, {
      telefone,
      clienteNome,
      recompensa,
      pontosDisponiveis,
      origem: 'painel',
    })
    if (!resultado.ok) {
      setAviso(resultado.mensagem)
      return
    }
    setResgates(lerResgatesFidelidade(barbeariaId))
    setResgatandoTelefone(null)
    setRecompensaResgateId('')
    setAviso(`Resgate registrado: ${recompensa.nome}.`)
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
                ativo ? 'bg-emerald-50 text-emerald-700' : 'bg-muted text-muted-foreground',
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
            Pontos por atendimento concluído, recompensas, níveis e resgate no painel ou no
            Terminal.
          </p>
        </div>
        <Button type="button" variant={ativo ? 'outline' : 'default'} onClick={alternarPrograma}>
          {ativo ? 'Desativar programa' : 'Ativar programa'}
        </Button>
      </header>

      {aviso ? (
        <p
          role="status"
          className="rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
        >
          {aviso}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          titulo="Contas ativas"
          valor={String(contas.length)}
          detalhe="clientes com histórico"
          tom="verde"
          icone={<Users className="h-4 w-4" aria-hidden="true" />}
        />
        <MetricCard
          titulo="Pontos emitidos"
          valor={String(pontosEmitidos)}
          detalhe={
            config.modoPontuacao === 'visita' ? '1 por visita (modo atual)' : 'conforme valor gasto'
          }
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
          detalhe="histórico registrado"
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
            Saldo atual = pontos ganhos − resgates.
          </p>

          <label className="relative mt-4 block">
            <span className="sr-only">Buscar por nome ou telefone</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Buscar por nome ou telefone..."
              className={cn(classeCampo, 'pl-9')}
            />
          </label>

          {!ativo ? (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Ative o programa para começar a emitir pontos nos atendimentos concluídos.
            </p>
          ) : null}

          {contasFiltradas.length === 0 ? (
            <div className="mt-4 flex min-h-[12rem] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle px-4 py-10 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 font-heading text-sm font-semibold text-foreground">
                Nenhuma conta de fidelidade
              </p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Contas aparecem quando houver atendimentos concluídos.
              </p>
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {contasFiltradas.map((conta) => (
                <li
                  key={conta.id}
                  className="rounded-xl border border-border bg-surface-subtle px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-heading text-sm font-semibold text-foreground">
                        {conta.nome}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatarTelefone(conta.telefone)} · {conta.tier} · {conta.visitas}{' '}
                        {conta.visitas === 1 ? 'visita' : 'visitas'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-brand-gold">
                        {conta.pontos} {conta.pontos === 1 ? 'ponto' : 'pontos'}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={!ativo || recompensas.length === 0 || conta.pontos <= 0}
                        onClick={() => {
                          setResgatandoTelefone(conta.telefone)
                          setRecompensaResgateId(recompensas[0]?.id ?? '')
                          setAviso('')
                        }}
                      >
                        Resgatar
                      </Button>
                    </div>
                  </div>

                  {resgatandoTelefone === conta.telefone ? (
                    <div className="mt-3 grid gap-2 border-t border-border/70 pt-3 sm:grid-cols-[1fr_auto_auto]">
                      <select
                        className={classeCampo}
                        value={recompensaResgateId}
                        onChange={(event) => setRecompensaResgateId(event.target.value)}
                      >
                        {recompensas.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.nome} · {item.pontos} pts
                            {item.descontoReais
                              ? ` · ${formatarPreco(item.descontoReais)}`
                              : ''}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          confirmarResgate(conta.telefone, conta.nome, conta.pontos)
                        }
                      >
                        Confirmar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setResgatandoTelefone(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : null}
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
                Defina o benefício e, se quiser, um desconto em R$ para o Terminal.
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
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-heading text-sm font-semibold text-foreground">
                      {item.nome}
                    </h4>
                    <button
                      type="button"
                      className="rounded-md p-1 text-muted-foreground hover:text-destructive"
                      aria-label={`Excluir ${item.nome}`}
                      onClick={() => excluirRecompensa(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {item.descricao ? (
                    <p className="mt-1 text-sm text-muted-foreground">{item.descricao}</p>
                  ) : null}
                  <p className="mt-2 text-sm font-semibold text-brand-gold">
                    {item.pontos} {item.pontos === 1 ? 'ponto' : 'pontos'}
                    {item.descontoReais
                      ? ` · desconto ${formatarPreco(item.descontoReais)}`
                      : ''}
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
          className="rounded-xl border border-border bg-card p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-heading text-base font-semibold text-foreground">Níveis</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                O tier do cliente sobe conforme o saldo atual de pontos.
              </p>
            </div>
            <Button type="button" size="sm" onClick={salvarNiveis}>
              <Save className="h-4 w-4" />
              Salvar níveis
            </Button>
          </div>
          <ul className="mt-4 flex flex-col gap-2">
            {niveis.map((nivel, indice) => (
              <li
                key={nivel.id}
                className="grid gap-2 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-[1fr_8rem]"
              >
                <input
                  className={classeCampo}
                  value={nivel.nome}
                  onChange={(event) =>
                    setNiveis((atual) =>
                      atual.map((item, i) =>
                        i === indice ? { ...item, nome: event.target.value } : item,
                      ),
                    )
                  }
                />
                <input
                  className={classeCampo}
                  type="number"
                  min={0}
                  value={nivel.pontosMinimos}
                  onChange={(event) =>
                    setNiveis((atual) =>
                      atual.map((item, i) =>
                        i === indice
                          ? { ...item, pontosMinimos: Number(event.target.value) || 0 }
                          : item,
                      ),
                    )
                  }
                  aria-label={`Pontos mínimos de ${nivel.nome}`}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {aba === 'resgates' ? (
        <section
          id={`${baseId}-painel-resgates`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-resgates`}
          className="rounded-xl border border-border bg-card p-4 sm:p-5"
        >
          <h3 className="font-heading text-base font-semibold text-foreground">Resgates</h3>
          {resgates.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Quando houver resgates no painel ou no Terminal, o histórico aparece aqui.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {resgates.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {item.clienteNome} · {item.recompensaNome}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatarTelefone(item.telefone)} · {item.origem} ·{' '}
                      {new Date(item.criadoEm).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <p className="font-semibold text-brand-gold">−{item.pontos} pts</p>
                </li>
              ))}
            </ul>
          )}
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
          </div>
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold">
            <Settings2 className="h-4 w-4" aria-hidden="true" />
          </span>
        </header>

        <article className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <h4 className="font-heading text-base font-semibold text-foreground">
            Regras de pontuação
          </h4>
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
                    pontosPorReal: Math.max(
                      0,
                      Number(event.target.value.replace(',', '.')) || 0,
                    ),
                  })
                }
              />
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
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-subtle px-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Assinantes do clube acumulam pontos
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Preferência guardada para quando o clube estiver ativo.
              </p>
            </div>
            <SwitchToggle
              checked={config.pontosClube}
              onChange={() => atualizarConfig({ pontosClube: !config.pontosClube })}
              label="Assinantes do clube acumulam pontos"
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
                Preferência salva para a próxima etapa de indicação.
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
              <label className="flex flex-col gap-1 text-sm">
                Nome
                <input
                  className={classeCampo}
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  placeholder="Ex.: Corte grátis"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Descrição
                <input
                  className={classeCampo}
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                  placeholder="Opcional"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Pontos para resgate
                <input
                  className={classeCampo}
                  inputMode="numeric"
                  value={pontos}
                  onChange={(event) => setPontos(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Desconto no Terminal (R$)
                <input
                  className={classeCampo}
                  inputMode="decimal"
                  value={descontoReais}
                  onChange={(event) => setDescontoReais(event.target.value)}
                  placeholder="0"
                />
              </label>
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
