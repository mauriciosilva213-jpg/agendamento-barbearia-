'use client'

import { Download, Plus, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { Profissional } from '@/models/tipos'
import { formatarPreco } from '@/utils/tempo'

type MetaProfissional = {
  profissionalId: string
  profissionalNome: string
  mes: string // YYYY-MM
  valor: number
  atualizadoEm: string
}

const CHAVE_METAS = 'barbergold-metas-equipe'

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

function mesAtual(agora = new Date()): string {
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}`
}

function rotuloMes(mesIso: string): string {
  const [ano, mes] = mesIso.split('-').map(Number)
  const nome = new Date(ano, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long' })
  return nome
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return 'BG'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
}

export function MetasEquipe({
  profissionais,
  barbeariaId,
}: {
  profissionais: Profissional[]
  barbeariaId: string
}) {
  const chave = chaveStorageDaBarbearia(CHAVE_METAS, barbeariaId)
  const mesHoje = mesAtual()

  const [metas, setMetas] = useState<MetaProfissional[]>([])
  const [filtroMes, setFiltroMes] = useState<'todos' | string>(mesHoje)
  const [filtroProfissional, setFiltroProfissional] = useState('todos')
  const [formAberto, setFormAberto] = useState(false)
  const [profissionalForm, setProfissionalForm] = useState('')
  const [mesForm, setMesForm] = useState(mesHoje)
  const [valorForm, setValorForm] = useState('')
  const [aviso, setAviso] = useState('')

  const ativos = useMemo(
    () => profissionais.filter((item) => item.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [profissionais],
  )

  useEffect(() => {
    setMetas(lerJson<MetaProfissional[]>(chave, []))
  }, [chave])

  const mesesDisponiveis = useMemo(() => {
    const set = new Set<string>([mesHoje])
    for (const meta of metas) set.add(meta.mes)
    return Array.from(set).sort().reverse()
  }, [metas, mesHoje])

  const mesReferencia = filtroMes === 'todos' ? mesHoje : filtroMes

  const metasDoMes = useMemo(
    () => metas.filter((meta) => meta.mes === mesReferencia),
    [metas, mesReferencia],
  )

  const metaEquipe = metasDoMes.reduce((soma, meta) => soma + meta.valor, 0)
  const comMeta = metasDoMes.length
  const media = comMeta > 0 ? metaEquipe / comMeta : null

  const lista = useMemo(() => {
    return ativos
      .filter((pro) => filtroProfissional === 'todos' || pro.id === filtroProfissional)
      .map((pro) => {
        const meta = metasDoMes.find((item) => item.profissionalId === pro.id) ?? null
        return { profissional: pro, meta }
      })
  }, [ativos, filtroProfissional, metasDoMes])

  function persistir(proximas: MetaProfissional[]) {
    setMetas(proximas)
    gravarJson(chave, proximas)
  }

  function abrirNovaMeta(profissionalId?: string) {
    setProfissionalForm(profissionalId || ativos[0]?.id || '')
    setMesForm(filtroMes === 'todos' ? mesHoje : filtroMes)
    setValorForm('')
    setFormAberto(true)
  }

  function salvarMeta() {
    const pro = ativos.find((item) => item.id === profissionalForm)
    const valor = Number(valorForm.replace(',', '.'))
    if (!pro || !mesForm || !Number.isFinite(valor) || valor <= 0) {
      setAviso('Escolha o profissional e um valor de meta válido.')
      return
    }
    const semDuplicata = metas.filter(
      (meta) => !(meta.profissionalId === pro.id && meta.mes === mesForm),
    )
    const nova: MetaProfissional = {
      profissionalId: pro.id,
      profissionalNome: pro.nome,
      mes: mesForm,
      valor,
      atualizadoEm: new Date().toISOString(),
    }
    persistir([...semDuplicata, nova])
    setFormAberto(false)
    setFiltroMes(mesForm)
    setAviso(`Meta de ${formatarPreco(valor)} salva para ${pro.nome}.`)
  }

  function exportar() {
    const linhas = [
      ['Profissional', 'Mes', 'Meta (R$)'].join(';'),
      ...metas
        .filter((meta) => filtroMes === 'todos' || meta.mes === filtroMes)
        .filter((meta) => filtroProfissional === 'todos' || meta.profissionalId === filtroProfissional)
        .map((meta) =>
          [meta.profissionalNome, meta.mes, meta.valor.toFixed(2).replace('.', ',')].join(';'),
        ),
    ]
    if (linhas.length === 1) {
      setAviso('Não há metas para exportar com os filtros atuais.')
      return
    }
    const blob = new Blob([`\uFEFF${linhas.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `metas-${filtroMes}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAviso('Metas exportadas em CSV.')
  }

  function montarComAjuda() {
    if (ativos.length === 0) {
      setAviso('Cadastre profissionais antes de montar metas.')
      return
    }
    const sugerido = 3000
    const mesAlvo = filtroMes === 'todos' ? mesHoje : filtroMes
    const proximas = [...metas]
    for (const pro of ativos) {
      const idx = proximas.findIndex((m) => m.profissionalId === pro.id && m.mes === mesAlvo)
      const nova: MetaProfissional = {
        profissionalId: pro.id,
        profissionalNome: pro.nome,
        mes: mesAlvo,
        valor: sugerido,
        atualizadoEm: new Date().toISOString(),
      }
      if (idx >= 0) proximas[idx] = nova
      else proximas.push(nova)
    }
    persistir(proximas)
    setFiltroMes(mesAlvo)
    setAviso(`Sugestão aplicada: ${formatarPreco(sugerido)} por profissional em ${rotuloMes(mesAlvo)}. Ajuste o que precisar.`)
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Metas
        </p>

        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">Metas</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A meta do mês de cada profissional, por tipo de venda.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={exportar}>
              <Download className="h-4 w-4" />
              Exportar
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={montarComAjuda}>
              <Sparkles className="h-4 w-4" />
              Montar com ajuda
            </Button>
            <Button type="button" size="sm" onClick={() => abrirNovaMeta()}>
              <Plus className="h-4 w-4" />
              Nova meta
            </Button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:max-w-xl">
          <label className="flex flex-col gap-1 text-sm">
            Mês
            <select
              value={filtroMes}
              onChange={(event) => setFiltroMes(event.target.value)}
              className={classeCampo}
              aria-label="Filtrar mês das metas"
            >
              <option value="todos">Todos os meses</option>
              {mesesDisponiveis.map((mes) => (
                <option key={mes} value={mes}>
                  {rotuloMes(mes)} de {mes.slice(0, 4)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Profissional
            <select
              value={filtroProfissional}
              onChange={(event) => setFiltroProfissional(event.target.value)}
              className={classeCampo}
              aria-label="Filtrar profissional das metas"
            >
              <option value="todos">Todos os profissionais</option>
              {ativos.map((pro) => (
                <option key={pro.id} value={pro.id}>
                  {pro.nome}
                </option>
              ))}
            </select>
          </label>
        </div>

        {aviso ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
          >
            {aviso}
          </p>
        ) : null}

        {formAberto ? (
          <div className="mt-4 grid gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1 text-sm">
              Profissional
              <select
                value={profissionalForm}
                onChange={(event) => setProfissionalForm(event.target.value)}
                className={classeCampo}
              >
                {ativos.map((pro) => (
                  <option key={pro.id} value={pro.id}>
                    {pro.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Mês
              <input
                type="month"
                value={mesForm}
                onChange={(event) => setMesForm(event.target.value)}
                className={classeCampo}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Meta (R$)
              <input
                type="number"
                min="1"
                step="0.01"
                value={valorForm}
                onChange={(event) => setValorForm(event.target.value)}
                className={classeCampo}
              />
            </label>
            <div className="flex flex-wrap items-end gap-2">
              <Button type="button" onClick={salvarMeta}>
                Salvar meta
              </Button>
              <Button type="button" variant="outline" onClick={() => setFormAberto(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : null}
      </header>

      <section className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3">
        <div>
          <p className="text-sm text-muted-foreground">Meta da equipe</p>
          <p className="mt-1 font-heading text-2xl font-bold text-foreground">
            {formatarPreco(metaEquipe)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">em {rotuloMes(mesReferencia)}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Com meta</p>
          <p className="mt-1 font-heading text-2xl font-bold text-foreground">
            {comMeta} de {ativos.length || 0}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">profissionais</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Média</p>
          <p className="mt-1 font-heading text-2xl font-bold text-foreground">
            {media === null ? '—' : formatarPreco(media)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">entre quem tem meta</p>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-heading text-sm font-semibold text-foreground">Por profissional</h3>
        {lista.length === 0 ? (
          <p className="mt-8 py-8 text-center text-sm text-muted-foreground">
            Nenhum profissional ativo nesta conta.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {lista.map(({ profissional, meta }) => (
              <li
                key={profissional.id}
                className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground">
                    {iniciais(profissional.nome)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{profissional.nome}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                          meta
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-brand-gold/15 text-brand-gold',
                        )}
                      >
                        {meta ? formatarPreco(meta.valor) : 'Sem meta'}
                      </span>
                      {meta ? (
                        <span className="text-xs text-muted-foreground">
                          {rotuloMes(meta.mes)} de {meta.mes.slice(0, 4)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => abrirNovaMeta(profissional.id)}
                  className="text-sm font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {meta ? 'Editar meta' : 'Criar meta'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
