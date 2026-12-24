'use client'

import { ArrowLeft, ArrowRight, Loader2, Plus, Trash2 } from 'lucide-react'
import { useId, useMemo, useState } from 'react'

import { CONFIGURACAO_INICIAL, ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import {
  SUGESTOES_SERVICOS_EXTRA,
  SUGESTOES_SERVICOS_PRINCIPAIS,
  type DadosEtapaServicosHorarios,
  type ExpedienteInicial,
  type ServicoInicial,
} from '@/models/configuracao-inicial'
import type { DiaSemana } from '@/models/tipos'
import { minutosDoHorario } from '@/utils/tempo'

type Props = {
  valoresIniciais?: Partial<DadosEtapaServicosHorarios>
  enviando?: boolean
  onVoltar: () => void
  onContinuar: (dados: DadosEtapaServicosHorarios) => Promise<void> | void
}

function novoServico(nome = ''): ServicoInicial {
  return {
    id: `svc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    nome,
    duracaoMinutos: null,
    preco: null,
  }
}

function expedientePadrao(): ExpedienteInicial {
  return structuredClone(CONFIGURACAO_INICIAL.expediente)
}

const HORARIOS_PAUSA = Array.from({ length: 48 }, (_, indice) => {
  const horas = String(Math.floor(indice / 2)).padStart(2, '0')
  const minutos = indice % 2 === 0 ? '00' : '30'
  return `${horas}:${minutos}`
})

function pausaSalva(expediente: ExpedienteInicial | undefined): {
  ativa: boolean
  inicio: string
  fim: string
} {
  if (!expediente) return { ativa: true, inicio: '12:00', fim: '13:00' }
  for (const dia of ORDEM_DIAS) {
    const bloco = expediente[dia]
    if (bloco?.pausaInicio && bloco?.pausaFim) {
      return { ativa: true, inicio: bloco.pausaInicio.slice(0, 5), fim: bloco.pausaFim.slice(0, 5) }
    }
  }
  const desligou = ORDEM_DIAS.some((dia) => expediente[dia]?.pausaAtiva === false)
  return { ativa: !desligou, inicio: '12:00', fim: '13:00' }
}

function aplicarPausa(
  expediente: ExpedienteInicial,
  ativa: boolean,
  inicio: string,
  fim: string,
): ExpedienteInicial {
  const proximo = structuredClone(expediente)
  for (const dia of ORDEM_DIAS) {
    const bloco = proximo[dia]
    if (!bloco.aberto) {
      proximo[dia] = {
        aberto: false,
        inicio: null,
        fim: null,
        pausaInicio: null,
        pausaFim: null,
        pausaAtiva: ativa,
      }
      continue
    }
    proximo[dia] = {
      ...bloco,
      pausaAtiva: ativa,
      pausaInicio: ativa ? inicio : null,
      pausaFim: ativa ? fim : null,
    }
  }
  return proximo
}

function slugSugestao(nome: string): string {
  return `svc-${nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')}`
}

export function EtapaServicosHorariosConfiguracaoInicial({
  valoresIniciais,
  enviando = false,
  onVoltar,
  onContinuar,
}: Props) {
  const formId = useId()
  const [servicos, setServicos] = useState<ServicoInicial[]>(
    valoresIniciais?.servicos?.length ? valoresIniciais.servicos : [],
  )
  const [expediente, setExpediente] = useState<ExpedienteInicial>(
    valoresIniciais?.expediente ?? expedientePadrao(),
  )
  const pausaInicial = pausaSalva(valoresIniciais?.expediente)
  const [pausaAtiva, setPausaAtiva] = useState(pausaInicial.ativa)
  const [pausaInicio, setPausaInicio] = useState(pausaInicial.inicio)
  const [pausaFim, setPausaFim] = useState(pausaInicial.fim)
  const [mostrarTodasSugestoes, setMostrarTodasSugestoes] = useState(false)
  const [erroServicos, setErroServicos] = useState('')
  const [errosPorServico, setErrosPorServico] = useState<Record<string, string>>({})
  const [erroExpediente, setErroExpediente] = useState('')
  const [erroPausa, setErroPausa] = useState('')
  const [erroGeral, setErroGeral] = useState('')

  const nomesSelecionados = useMemo(
    () => new Set(servicos.map((item) => item.nome.trim().toLowerCase()).filter(Boolean)),
    [servicos],
  )

  const sugestoesVisiveis = useMemo(() => {
    const base: string[] = [...SUGESTOES_SERVICOS_PRINCIPAIS]
    if (mostrarTodasSugestoes) base.push(...SUGESTOES_SERVICOS_EXTRA)
    return base
  }, [mostrarTodasSugestoes])

  function adicionarSugestao(nome: string) {
    if (nomesSelecionados.has(nome.toLowerCase())) return
    setServicos((atual) => [
      ...atual,
      {
        id: slugSugestao(nome),
        nome,
        duracaoMinutos: null,
        preco: null,
      },
    ])
    setErroServicos('')
  }

  function atualizarServico(id: string, patch: Partial<ServicoInicial>) {
    setServicos((atual) => atual.map((item) => (item.id === id ? { ...item, ...patch } : item)))
    if (errosPorServico[id]) {
      setErrosPorServico((atual) => {
        const proximo = { ...atual }
        delete proximo[id]
        return proximo
      })
    }
  }

  function removerServico(id: string) {
    setServicos((atual) => atual.filter((item) => item.id !== id))
    setErrosPorServico((atual) => {
      const proximo = { ...atual }
      delete proximo[id]
      return proximo
    })
  }

  function atualizarDia(dia: DiaSemana, patch: Partial<ExpedienteInicial[DiaSemana]>) {
    setExpediente((atual) => ({
      ...atual,
      [dia]: { ...atual[dia], ...patch },
    }))
    if (erroExpediente) setErroExpediente('')
  }

  async function aoContinuar(event: React.FormEvent) {
    event.preventDefault()
    if (enviando) return

    let ok = true
    const novosErros: Record<string, string> = {}

    if (servicos.length === 0) {
      setErroServicos('Adicione pelo menos um serviço para continuar.')
      ok = false
    } else {
      setErroServicos('')
    }

    for (const item of servicos) {
      const nome = item.nome.trim()
      if (nome.length < 2 || nome.length > 80) {
        novosErros[item.id] = 'Informe o nome do serviço (entre 2 e 80 caracteres).'
        ok = false
        continue
      }
      if (
        item.duracaoMinutos == null ||
        !Number.isInteger(item.duracaoMinutos) ||
        item.duracaoMinutos < 15 ||
        item.duracaoMinutos > 240
      ) {
        novosErros[item.id] = 'Informe a duração em minutos (entre 15 e 240).'
        ok = false
        continue
      }
      if (item.preco == null || !Number.isFinite(item.preco) || item.preco <= 0) {
        novosErros[item.id] = 'Informe um preço maior que zero.'
        ok = false
      }
    }
    setErrosPorServico(novosErros)

    const diasAbertos = ORDEM_DIAS.filter((dia) => expediente[dia].aberto)
    if (diasAbertos.length === 0) {
      setErroExpediente('Mantenha pelo menos um dia de atendimento.')
      ok = false
    } else {
      for (const dia of diasAbertos) {
        const bloco = expediente[dia]
        if (!bloco.inicio || !bloco.fim) {
          setErroExpediente(`Informe início e fim de ${ROTULO_DIA[dia]}.`)
          ok = false
          break
        }
        if (bloco.inicio >= bloco.fim) {
          setErroExpediente(`O fim de ${ROTULO_DIA[dia]} precisa ser depois do início.`)
          ok = false
          break
        }
      }
      if (ok) setErroExpediente('')
    }

    if (pausaAtiva) {
      if (minutosDoHorario(pausaInicio) >= minutosDoHorario(pausaFim)) {
        setErroPausa('O fim da pausa precisa ser depois do início.')
        ok = false
      } else {
        const cabeEmAlgumDia = ORDEM_DIAS.some((dia) => {
          const bloco = expediente[dia]
          if (!bloco.aberto || !bloco.inicio || !bloco.fim) return false
          return (
            minutosDoHorario(pausaInicio) < minutosDoHorario(bloco.fim) &&
            minutosDoHorario(pausaFim) > minutosDoHorario(bloco.inicio)
          )
        })
        if (!cabeEmAlgumDia) {
          setErroPausa('A pausa precisa ficar dentro do horário de atendimento.')
          ok = false
        } else {
          setErroPausa('')
        }
      }
    } else {
      setErroPausa('')
    }

    setErroGeral('')
    if (!ok) return

    try {
      await onContinuar({
        servicos: servicos.map((item) => ({
          ...item,
          nome: item.nome.trim(),
        })),
        expediente: aplicarPausa(expediente, pausaAtiva, pausaInicio, pausaFim),
      })
    } catch (falha) {
      setErroGeral(
        falha instanceof Error && falha.message
          ? falha.message
          : 'Não foi possível salvar agora. Tente novamente em instantes.',
      )
    }
  }

  return (
    <form
      className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6"
      onSubmit={aoContinuar}
      noValidate
      aria-labelledby={`${formId}-titulo`}
    >
      <header className="flex flex-col gap-1.5">
        <h2
          id={`${formId}-titulo`}
          className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl"
        >
          Serviços e horários
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Escolha o que você oferece e quando atende. Tudo pode ser ajustado depois.
        </p>
      </header>

      <section className="flex flex-col gap-3" aria-labelledby={`${formId}-servicos-titulo`}>
        <div className="flex flex-col gap-1">
          <h3
            id={`${formId}-servicos-titulo`}
            className="font-heading text-base font-bold tracking-tight text-foreground"
          >
            O que você oferece?
          </h3>
          <p className="text-sm text-muted-foreground">
            Selecione sugestões ou crie um serviço personalizado. Preencha duração e preço em cada
            card.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Sugestões de serviços">
          {sugestoesVisiveis.map((nome) => {
            const selecionado = nomesSelecionados.has(nome.toLowerCase())
            return (
              <button
                key={nome}
                type="button"
                aria-pressed={selecionado}
                disabled={selecionado}
                onClick={() => adicionarSugestao(nome)}
                className={`rounded-full border px-3.5 py-2 text-left text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 ${
                  selecionado
                    ? 'border-brand-gold bg-brand-gold/15 text-foreground'
                    : 'border-border bg-surface-subtle text-foreground hover:border-brand-gold/35 hover:bg-surface-elevated'
                } disabled:cursor-default`}
              >
                {nome}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMostrarTodasSugestoes((atual) => !atual)}
            className="text-sm font-semibold text-brand-gold underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40"
          >
            {mostrarTodasSugestoes ? 'Ver menos sugestões' : 'Ver todas as sugestões'}
          </button>
          <button
            type="button"
            onClick={() => {
              setServicos((atual) => [...atual, novoServico()])
              setErroServicos('')
            }}
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-gold underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Criar serviço personalizado
          </button>
        </div>

        {erroServicos ? (
          <p role="alert" className="text-xs text-destructive">
            {erroServicos}
          </p>
        ) : null}

        <div className="flex flex-col gap-3">
          {servicos.map((servico, indice) => (
            <div
              key={servico.id}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Serviço {indice + 1}
                </p>
                <button
                  type="button"
                  onClick={() => removerServico(servico.id)}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-destructive transition hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remover
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1.4fr_0.8fr_0.8fr]">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`${formId}-svc-nome-${servico.id}`}
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Nome do serviço
                  </label>
                  <input
                    id={`${formId}-svc-nome-${servico.id}`}
                    type="text"
                    value={servico.nome}
                    maxLength={80}
                    onChange={(event) => atualizarServico(servico.id, { nome: event.target.value })}
                    placeholder="Ex.: Corte Masculino"
                    aria-invalid={Boolean(errosPorServico[servico.id])}
                    className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition placeholder:text-text-subtle focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`${formId}-svc-duracao-${servico.id}`}
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Duração (min)
                  </label>
                  <input
                    id={`${formId}-svc-duracao-${servico.id}`}
                    type="number"
                    inputMode="numeric"
                    min={15}
                    max={240}
                    step={5}
                    value={servico.duracaoMinutos ?? ''}
                    onChange={(event) => {
                      const bruto = event.target.value
                      atualizarServico(servico.id, {
                        duracaoMinutos: bruto === '' ? null : Number(bruto),
                      })
                    }}
                    placeholder="Ex.: 30"
                    aria-invalid={Boolean(errosPorServico[servico.id])}
                    className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition placeholder:text-text-subtle focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`${formId}-svc-preco-${servico.id}`}
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Preço (R$)
                  </label>
                  <input
                    id={`${formId}-svc-preco-${servico.id}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={0.01}
                    value={servico.preco ?? ''}
                    onChange={(event) => {
                      const bruto = event.target.value
                      atualizarServico(servico.id, {
                        preco: bruto === '' ? null : Number(bruto),
                      })
                    }}
                    placeholder="Ex.: 45"
                    aria-invalid={Boolean(errosPorServico[servico.id])}
                    className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition placeholder:text-text-subtle focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
                  />
                </div>
              </div>

              {errosPorServico[servico.id] ? (
                <p role="alert" className="text-xs text-destructive">
                  {errosPorServico[servico.id]}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby={`${formId}-horarios-titulo`}>
        <div className="flex flex-col gap-1">
          <h3
            id={`${formId}-horarios-titulo`}
            className="font-heading text-base font-bold tracking-tight text-foreground"
          >
            Quando você atende?
          </h3>
          <p className="text-sm text-muted-foreground">
            Ajuste os dias e horários de funcionamento. Desmarque o dia para indicar sem atendimento.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          {ORDEM_DIAS.map((dia) => {
            const bloco = expediente[dia]
            return (
              <div
                key={dia}
                className="grid gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 sm:grid-cols-[1.3fr_1fr_1fr] sm:items-end"
              >
                <label className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={bloco.aberto}
                    onChange={(event) =>
                      atualizarDia(dia, {
                        aberto: event.target.checked,
                        inicio: event.target.checked ? (bloco.inicio ?? '09:00') : null,
                        fim: event.target.checked ? (bloco.fim ?? '19:00') : null,
                      })
                    }
                    className="h-4 w-4 rounded border-input accent-[var(--brand-gold-premium)]"
                  />
                  <span>{ROTULO_DIA[dia]}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {bloco.aberto ? 'Aberto' : 'Fechado'}
                  </span>
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                  Início
                  <input
                    type="time"
                    disabled={!bloco.aberto}
                    value={bloco.inicio ?? ''}
                    onChange={(event) => atualizarDia(dia, { inicio: event.target.value })}
                    className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                  Fim
                  <input
                    type="time"
                    disabled={!bloco.aberto}
                    value={bloco.fim ?? ''}
                    onChange={(event) => atualizarDia(dia, { fim: event.target.value })}
                    className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
                  />
                </label>
              </div>
            )
          })}
        </div>

        {erroExpediente ? (
          <p role="alert" className="text-xs text-destructive">
            {erroExpediente}
          </p>
        ) : null}

        <div className="rounded-2xl border border-border bg-surface-subtle p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Pausa para almoço</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Ninguém agenda nesse intervalo.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pausaAtiva}
              aria-label="Pausa para almoço"
              onClick={() => {
                setPausaAtiva((ativa) => !ativa)
                if (erroPausa) setErroPausa('')
              }}
              className={`relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                pausaAtiva ? 'bg-brand-gold' : 'bg-border'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0.5 h-6 w-6 rounded-full bg-brand-white shadow transition ${
                  pausaAtiva ? 'left-5' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {pausaAtiva ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                Das
                <select
                  value={pausaInicio}
                  onChange={(event) => {
                    setPausaInicio(event.target.value)
                    if (erroPausa) setErroPausa('')
                  }}
                  className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
                >
                  {HORARIOS_PAUSA.map((horario) => (
                    <option key={`das-${horario}`} value={horario}>
                      {horario}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                Até
                <select
                  value={pausaFim}
                  onChange={(event) => {
                    setPausaFim(event.target.value)
                    if (erroPausa) setErroPausa('')
                  }}
                  className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
                >
                  {HORARIOS_PAUSA.map((horario) => (
                    <option key={`ate-${horario}`} value={horario}>
                      {horario}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}

          {erroPausa ? (
            <p role="alert" className="mt-2 text-xs text-destructive">
              {erroPausa}
            </p>
          ) : null}
        </div>
      </section>

      {erroGeral ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {erroGeral}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={onVoltar}
          disabled={enviando}
          className="font-heading inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface-subtle px-5 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 disabled:opacity-60"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar
        </button>
        <button
          type="submit"
          disabled={enviando}
          aria-busy={enviando}
          className="font-heading inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enviando ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Salvando…
            </>
          ) : (
            <>
              Continuar
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  )
}
