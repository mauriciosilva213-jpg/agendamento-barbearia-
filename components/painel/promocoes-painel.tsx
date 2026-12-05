'use client'

import { ArrowLeft, Globe, MoreHorizontal, Percent, Plus } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { Servico } from '@/models/tipos'
import { formatarPreco } from '@/utils/tempo'

interface ServicoPromocao {
  servicoId: string
  descontoPercentual: number
}

interface Promocao {
  id: string
  nome: string
  comeca: string
  termina: string
  ligada: boolean
  servicos: ServicoPromocao[]
  criadoEm: string
}

const CHAVE_PROMOCOES = 'barbergold-promocoes'

function parseDateTimeLocal(valor: string): Date | null {
  if (!valor) return null
  const [dataParte, horaParte = '00:00'] = valor.split('T')
  const [ano, mes, dia] = dataParte.split('-').map(Number)
  const [hora, minuto] = horaParte.split(':').map(Number)
  if (![ano, mes, dia].every(Number.isFinite)) return null
  return new Date(ano, mes - 1, dia, hora || 0, minuto || 0, 0, 0)
}

function formatarDiaMes(valor: string): string {
  const data = parseDateTimeLocal(valor)
  if (!data) return '—'
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(data)
}

function formatarPeriodoPromocao(comeca: string, termina: string): string {
  const inicio = parseDateTimeLocal(comeca)
  const fim = parseDateTimeLocal(termina)
  if (!inicio || !fim) return 'Período não definido'
  const fmt = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  const partesInicio = fmt.formatToParts(inicio)
  const partesFim = fmt.formatToParts(fim)
  const pegar = (partes: Intl.DateTimeFormatPart[], tipo: string) =>
    partes.find((item) => item.type === tipo)?.value ?? ''
  return `${pegar(partesInicio, 'day')}/${pegar(partesInicio, 'month')} às ${pegar(partesInicio, 'hour')}:${pegar(partesInicio, 'minute')} até ${pegar(partesFim, 'day')}/${pegar(partesFim, 'month')} às ${pegar(partesFim, 'hour')}:${pegar(partesFim, 'minute')}`
}

function statusPromocao(item: Promocao, agora = new Date()): string {
  const inicio = parseDateTimeLocal(item.comeca)
  const fim = parseDateTimeLocal(item.termina)
  if (!inicio || !fim) return item.ligada ? 'Ligada' : 'Desligada'
  if (agora < inicio) return `Começa em ${formatarDiaMes(item.comeca)}`
  if (agora > fim) return 'Encerrada'
  return item.ligada ? 'Em andamento' : 'Desligada'
}

function grupoPromocao(item: Promocao, agora = new Date()): 'proximas' | 'andamento' | 'encerradas' {
  const inicio = parseDateTimeLocal(item.comeca)
  const fim = parseDateTimeLocal(item.termina)
  if (!inicio || !fim) return 'proximas'
  if (agora < inicio) return 'proximas'
  if (agora > fim) return 'encerradas'
  return 'andamento'
}

function lerPromocoes(barbeariaId: string): Promocao[] {
  if (typeof window === 'undefined') return []
  try {
    const bruto = window.localStorage.getItem(
      chaveStorageDaBarbearia(CHAVE_PROMOCOES, barbeariaId),
    )
    if (!bruto) return []
    const parsed = JSON.parse(bruto) as Promocao[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function salvarPromocoes(barbeariaId: string, itens: Promocao[]) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_PROMOCOES, barbeariaId),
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

export function PromocoesPainel({
  barbeariaId,
  servicos = [],
}: {
  barbeariaId: string
  servicos?: Servico[]
}) {
  const baseId = useId()
  const [promocoes, setPromocoes] = useState<Promocao[]>([])
  const [tela, setTela] = useState<'lista' | 'nova'>('lista')
  const [aviso, setAviso] = useState('')
  const [menuAbertoId, setMenuAbertoId] = useState<string | null>(null)

  const [nome, setNome] = useState('')
  const [comeca, setComeca] = useState('')
  const [termina, setTermina] = useState('')
  const [ligada, setLigada] = useState(true)
  const [marcados, setMarcados] = useState<string[]>([])
  const [descontos, setDescontos] = useState<Record<string, string>>({})
  const [descontoLote, setDescontoLote] = useState('')

  const servicosAtivos = useMemo(() => servicos.filter((item) => item.ativo), [servicos])
  const mapaServicos = useMemo(
    () => new Map(servicos.map((item) => [item.id, item])),
    [servicos],
  )

  const grupos = useMemo(() => {
    const agora = new Date()
    const proximas: Promocao[] = []
    const andamento: Promocao[] = []
    const encerradas: Promocao[] = []
    for (const item of promocoes) {
      const grupo = grupoPromocao(item, agora)
      if (grupo === 'proximas') proximas.push(item)
      else if (grupo === 'andamento') andamento.push(item)
      else encerradas.push(item)
    }
    return { proximas, andamento, encerradas }
  }, [promocoes])

  useEffect(() => {
    setPromocoes(lerPromocoes(barbeariaId))
  }, [barbeariaId])

  function persistir(itens: Promocao[]) {
    setPromocoes(itens)
    salvarPromocoes(barbeariaId, itens)
  }

  function alternarLigada(id: string) {
    const proximas = promocoes.map((item) =>
      item.id === id ? { ...item, ligada: !item.ligada } : item,
    )
    persistir(proximas)
    setMenuAbertoId(null)
  }

  function excluirPromocao(id: string) {
    persistir(promocoes.filter((item) => item.id !== id))
    setMenuAbertoId(null)
  }

  function textoServicosPromocao(item: Promocao): string {
    return item.servicos
      .map((entrada) => {
        const servico = mapaServicos.get(entrada.servicoId)
        if (!servico) return null
        const precoPromo = Math.max(
          0,
          Math.round(servico.preco * (1 - entrada.descontoPercentual / 100) * 100) / 100,
        )
        return `${servico.nome} ${formatarPreco(precoPromo)}`
      })
      .filter(Boolean)
      .join(' · ')
  }

  function abrirNova() {
    setTela('nova')
    setNome('')
    setComeca('')
    setTermina('')
    setLigada(true)
    setMarcados([])
    setDescontos({})
    setDescontoLote('')
    setAviso('')
  }

  function voltarLista() {
    setTela('lista')
    setAviso('')
  }

  function alternarServico(id: string) {
    setMarcados((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    )
  }

  function marcarTodos() {
    if (marcados.length === servicosAtivos.length) {
      setMarcados([])
      return
    }
    setMarcados(servicosAtivos.map((item) => item.id))
  }

  function aplicarDescontoLote() {
    if (marcados.length === 0) {
      setAviso('Marque os serviços primeiro.')
      return
    }
    const valor = Number(descontoLote.replace(',', '.'))
    if (!Number.isFinite(valor) || valor <= 0 || valor > 100) {
      setAviso('Informe um desconto percentual entre 1 e 100.')
      return
    }
    setDescontos((atual) => {
      const proximo = { ...atual }
      for (const id of marcados) {
        proximo[id] = String(valor)
      }
      return proximo
    })
    setAviso('')
  }

  function criarPromocao() {
    const nomeLimpo = nome.trim()
    if (!nomeLimpo) {
      setAviso('Informe o nome da promoção.')
      return
    }
    if (!comeca || !termina) {
      setAviso('Informe o período da promoção.')
      return
    }
    if (new Date(termina).getTime() <= new Date(comeca).getTime()) {
      setAviso('A data de término deve ser depois do início.')
      return
    }
    if (marcados.length === 0) {
      setAviso('Marque ao menos um serviço na promoção.')
      return
    }

    const servicosPromo: ServicoPromocao[] = []
    for (const id of marcados) {
      const valor = Number((descontos[id] ?? '').replace(',', '.'))
      if (!Number.isFinite(valor) || valor <= 0 || valor > 100) {
        setAviso('Defina o desconto percentual de cada serviço marcado (use Aplicar ou edite).')
        return
      }
      servicosPromo.push({ servicoId: id, descontoPercentual: valor })
    }

    const nova: Promocao = {
      id: `promo-${Date.now().toString(36)}`,
      nome: nomeLimpo,
      comeca,
      termina,
      ligada,
      servicos: servicosPromo,
      criadoEm: new Date().toISOString(),
    }
    persistir([nova, ...promocoes])
    voltarLista()
  }

  function renderCard(item: Promocao) {
    return (
      <li
        key={item.id}
        className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5"
      >
        <div className="min-w-0 flex-1">
          <p className="font-heading text-base font-semibold text-foreground">{item.nome}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatarPeriodoPromocao(item.comeca, item.termina)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {textoServicosPromocao(item) || 'Serviços da promoção'}
          </p>
        </div>
        <div className="relative flex shrink-0 items-center gap-2">
          <span className="text-sm text-muted-foreground">{statusPromocao(item)}</span>
          <button
            type="button"
            aria-label={`Opções de ${item.nome}`}
            aria-expanded={menuAbertoId === item.id}
            onClick={() =>
              setMenuAbertoId((atual) => (atual === item.id ? null : item.id))
            }
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuAbertoId === item.id ? (
            <div className="absolute top-8 right-0 z-10 min-w-[10rem] overflow-hidden rounded-lg border border-border bg-card py-1 shadow-lg">
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => alternarLigada(item.id)}
              >
                {item.ligada ? 'Desligar' : 'Ligar'}
              </button>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm text-destructive hover:bg-muted"
                onClick={() => excluirPromocao(item.id)}
              >
                Excluir
              </button>
            </div>
          ) : null}
        </div>
      </li>
    )
  }

  if (tela === 'nova') {
    return (
      <div className="flex flex-col gap-4">
        <header className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 sm:px-4">
          <button
            type="button"
            aria-label="Voltar"
            onClick={voltarLista}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h2
            id={`${baseId}-titulo`}
            className="font-heading text-lg font-bold tracking-tight text-foreground"
          >
            Nova promoção
          </h2>
        </header>

        <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <h3 className="font-heading text-base font-semibold text-foreground">
            Nome e período
          </h3>
          <div className="mt-4 flex flex-col gap-4">
            <div>
              <label htmlFor={`${baseId}-nome`} className="text-sm font-medium">
                Nome
              </label>
              <input
                id={`${baseId}-nome`}
                className={cn(classeCampo, 'mt-1')}
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                placeholder="Black Friday"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${baseId}-comeca`} className="text-sm font-medium">
                  Começa
                </label>
                <input
                  id={`${baseId}-comeca`}
                  type="datetime-local"
                  className={cn(classeCampo, 'mt-1')}
                  value={comeca}
                  onChange={(event) => setComeca(event.target.value)}
                />
              </div>
              <div>
                <label htmlFor={`${baseId}-termina`} className="text-sm font-medium">
                  Termina
                </label>
                <input
                  id={`${baseId}-termina`}
                  type="datetime-local"
                  className={cn(classeCampo, 'mt-1')}
                  value={termina}
                  onChange={(event) => setTermina(event.target.value)}
                />
              </div>
            </div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
              Horário do negócio: São Paulo (GMT-3)
            </p>
            <p className="text-xs text-muted-foreground">
              Vale para os horários que começam a partir do início e antes do fim.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-heading text-base font-semibold text-foreground">
              Serviços na promoção
            </h3>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground">
                {marcados.length} marcado{marcados.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={marcarTodos}
                className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {marcados.length === servicosAtivos.length && servicosAtivos.length > 0
                  ? 'Desmarcar todos'
                  : 'Marcar todos'}
              </button>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-border bg-surface-subtle p-3 sm:p-4">
            <label htmlFor={`${baseId}-lote`} className="text-sm font-medium">
              Mesmo desconto para os marcados
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="relative w-28">
                <input
                  id={`${baseId}-lote`}
                  className={cn(classeCampo, 'pr-8')}
                  inputMode="decimal"
                  value={descontoLote}
                  onChange={(event) => setDescontoLote(event.target.value)}
                  placeholder="20"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
                  %
                </span>
              </div>
              <Button type="button" variant="outline" onClick={aplicarDescontoLote}>
                Aplicar
              </Button>
            </div>
            {marcados.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">Marque os serviços primeiro.</p>
            ) : null}
          </div>

          {servicosAtivos.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Cadastre serviços no painel para incluir na promoção.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
              {servicosAtivos.map((servico) => {
                const marcado = marcados.includes(servico.id)
                const desconto = descontos[servico.id]
                return (
                  <li
                    key={servico.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-4"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{servico.nome}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        Preço normal {formatarPreco(servico.preco)}
                        {marcado && desconto
                          ? ` · −${desconto}%`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {marcado ? (
                        <div className="relative w-20">
                          <label className="sr-only" htmlFor={`${baseId}-desc-${servico.id}`}>
                            Desconto de {servico.nome}
                          </label>
                          <input
                            id={`${baseId}-desc-${servico.id}`}
                            className={cn(classeCampo, 'h-9 pr-7 text-sm')}
                            inputMode="decimal"
                            value={desconto ?? ''}
                            onChange={(event) =>
                              setDescontos((atual) => ({
                                ...atual,
                                [servico.id]: event.target.value,
                              }))
                            }
                            placeholder="%"
                          />
                          <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-xs text-muted-foreground">
                            %
                          </span>
                        </div>
                      ) : null}
                      <SwitchToggle
                        checked={marcado}
                        onChange={() => alternarServico(servico.id)}
                        label={`Incluir ${servico.nome}`}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          <p className="mt-3 text-xs text-muted-foreground">
            Preço fixo vale para todos os profissionais. Desconto percentual usa a taxa de cada
            profissional.
          </p>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:px-5">
          <div>
            <p className="text-sm font-semibold text-foreground">Promoção ligada</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Desligada, ela fica guardada e não muda nenhum preço.
            </p>
          </div>
          <SwitchToggle
            checked={ligada}
            onChange={() => setLigada((atual) => !atual)}
            label="Promoção ligada"
          />
        </section>

        <aside className="rounded-xl border border-brand-gold/25 bg-brand-gold/10 px-4 py-3 text-sm text-foreground">
          Agendamentos já existentes mantêm o preço antigo. Novos agendamentos após salvar
          verão o preço promocional. Se quiser aplicar o desconto em marcações antigas, edite
          o valor manualmente no agendamento.
        </aside>

        {aviso ? (
          <p role="alert" className="text-sm text-destructive">
            {aviso}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={voltarLista}>
            Cancelar
          </Button>
          <Button type="button" onClick={criarPromocao}>
            Criar promoção
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-gold text-primary-foreground">
            <Percent className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Promoções
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Preço especial nos serviços por um período, como na Black Friday. Vale para todas
              as unidades.
            </p>
          </div>
        </div>
        <Button type="button" onClick={abrirNova}>
          <Plus className="h-4 w-4" />
          Nova promoção
        </Button>
      </header>

      {promocoes.length === 0 ? (
        <p className="max-w-xl text-sm text-muted-foreground">
          Nenhuma promoção ainda. Crie uma para dar um preço especial aos serviços por alguns
          dias, como na Black Friday.
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {grupos.andamento.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-foreground">Em andamento</h3>
              <ul className="flex flex-col gap-3">{grupos.andamento.map(renderCard)}</ul>
            </section>
          ) : null}
          {grupos.proximas.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-foreground">Próximas</h3>
              <ul className="flex flex-col gap-3">{grupos.proximas.map(renderCard)}</ul>
            </section>
          ) : null}
          {grupos.encerradas.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-foreground">Encerradas</h3>
              <ul className="flex flex-col gap-3">{grupos.encerradas.map(renderCard)}</ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  )
}
