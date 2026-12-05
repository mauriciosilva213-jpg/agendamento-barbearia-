'use client'

import { BadgeDollarSign, CalendarDays, Check, Clock, Copy, ExternalLink, Scissors, Users, Wallet } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { ETAPAS_CONFIGURACAO_INICIAL, type ConfiguracaoInicial } from '@/models/configuracao-inicial'
import type { AgendamentoDetalhado, Configuracao, ExpedienteDia, Profissional, Servico } from '@/models/tipos'
import type { RotasBarbearia } from '@/lib/tenant'
import {
  dataLocal,
  dataParaDate,
  diaDaSemana,
  formatarData,
  formatarDataCurta,
  formatarPreco,
  horarioDeMinutos,
  horarioJaPassou,
  minutosDoHorario,
} from '@/utils/tempo'
import { formatarTelefone } from '@/utils/telefone'

import { avaliarAgendaOnline, useUrlPublica, type DisponibilidadeAgenda } from '@/components/painel/agenda-online'

export type AbaGestaoAgenda = 'desempenho' | 'personalizacao' | 'links' | 'regras'

const ABAS: { id: AbaGestaoAgenda; rotulo: string }[] = [
  { id: 'desempenho', rotulo: 'Desempenho' },
  { id: 'personalizacao', rotulo: 'Personalização' },
  { id: 'links', rotulo: 'Links' },
  { id: 'regras', rotulo: 'Regras' },
]

function ordenarRecentes(agenda: AgendamentoDetalhado[]): AgendamentoDetalhado[] {
  return [...agenda].sort((a, b) => {
    if (a.criadoEm && b.criadoEm && a.criadoEm !== b.criadoEm) {
      return b.criadoEm.localeCompare(a.criadoEm)
    }
    const porData = b.data.localeCompare(a.data)
    if (porData !== 0) return porData
    return b.horario.localeCompare(a.horario)
  })
}

export function EstadoCompartilharLink({
  link,
  titulo,
  descricao,
}: {
  link: string
  titulo: string
  descricao: string
}) {
  return (
    <section className="rounded-xl border border-dashed border-brand-gold/40 bg-card px-4 py-8 text-center sm:px-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{titulo}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{descricao}</p>
      <p className="mx-auto mt-4 max-w-full truncate text-sm font-medium text-foreground">{link}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <BotaoCopiar link={link} />
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          Abrir página pública
        </a>
      </div>
    </section>
  )
}

function BotaoCopiar({ link }: { link: string }) {
  const [copiado, setCopiado] = useState(false)
  const [falha, setFalha] = useState('')

  async function copiar() {
    setFalha('')
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 2000)
    } catch {
      setCopiado(false)
      setFalha('Não foi possível copiar. Selecione o endereço e copie manualmente.')
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button type="button" onClick={copiar}>
        {copiado ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        {copiado ? 'Link copiado' : 'Copiar link'}
      </Button>
      <span className="sr-only" role="status">
        {copiado ? 'Link copiado.' : ''}
      </span>
      {falha ? (
        <span className="text-xs text-destructive" role="alert">
          {falha}
        </span>
      ) : null}
    </span>
  )
}

function progressoConfiguracao(config: ConfiguracaoInicial | null) {
  const total = ETAPAS_CONFIGURACAO_INICIAL.length
  if (!config) {
    return { concluidas: 0, total, progresso: 0, etapaAtual: 1 as const }
  }
  const concluidas = config.concluida ? total : Math.max(0, config.etapaAtual - 1)
  return {
    concluidas,
    total,
    progresso: Math.round((concluidas / total) * 100),
    etapaAtual: config.etapaAtual,
  }
}

type SituacaoEquipe = 'Livre' | 'Ocupado' | 'Em pausa' | 'Fora do expediente' | 'Folga' | 'Inativo'

function pausaDoDia(dia: ExpedienteDia | undefined): { inicio: string; fim: string } | null {
  if (!dia?.pausaInicio || !dia.pausaFim || dia.pausaAtiva === false) return null
  if (minutosDoHorario(dia.pausaInicio) >= minutosDoHorario(dia.pausaFim)) return null
  return { inicio: dia.pausaInicio, fim: dia.pausaFim }
}

function situacaoProfissional(
  profissional: Profissional,
  dia: ExpedienteDia | undefined,
  agoraMinutos: number,
  agendaHoje: AgendamentoDetalhado[],
): { rotulo: SituacaoEquipe; detalhe: string } {
  if (!profissional.ativo) return { rotulo: 'Inativo', detalhe: 'Fora da agenda pública.' }
  if (!dia?.aberto || !dia.inicio || !dia.fim) return { rotulo: 'Folga', detalhe: 'Sem expediente neste dia.' }

  const abertura = minutosDoHorario(dia.inicio)
  const fechamento = minutosDoHorario(dia.fim)
  if (agoraMinutos < abertura || agoraMinutos >= fechamento) {
    return { rotulo: 'Fora do expediente', detalhe: `${dia.inicio} às ${dia.fim}` }
  }

  const pausa = pausaDoDia(dia)
  if (pausa && agoraMinutos >= minutosDoHorario(pausa.inicio) && agoraMinutos < minutosDoHorario(pausa.fim)) {
    return { rotulo: 'Em pausa', detalhe: `${pausa.inicio} às ${pausa.fim}` }
  }

  const emAtendimento = agendaHoje.find((item) => {
    if (item.profissionalId !== profissional.id || item.status !== 'Agendado') return false
    const inicio = minutosDoHorario(item.horario)
    const fim = inicio + item.duracaoMinutos
    return agoraMinutos >= inicio && agoraMinutos < fim
  })
  if (emAtendimento) {
    const termina = horarioDeMinutos(minutosDoHorario(emAtendimento.horario) + emAtendimento.duracaoMinutos)
    return { rotulo: 'Ocupado', detalhe: `Até ${termina} · ${emAtendimento.clienteNome}` }
  }

  return { rotulo: 'Livre', detalhe: `Expediente até ${dia.fim}` }
}

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? ''
}

type PeriodoPainel = 'hoje' | 'semana' | 'mes'

const PERIODOS: { id: PeriodoPainel; rotulo: string; faturamento: string }[] = [
  { id: 'hoje', rotulo: 'Hoje', faturamento: 'Faturamento do dia' },
  { id: 'semana', rotulo: 'Semana', faturamento: 'Faturamento da semana' },
  { id: 'mes', rotulo: 'Mês', faturamento: 'Faturamento do mês' },
]

function limitesPeriodo(periodo: PeriodoPainel, agora = new Date()): { inicio: string; fim: string } {
  const hoje = dataLocal(agora)
  if (periodo === 'hoje') return { inicio: hoje, fim: hoje }
  if (periodo === 'semana') {
    const dia = agora.getDay()
    const ateSegunda = dia === 0 ? 6 : dia - 1
    const inicio = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - ateSegunda)
    const fim = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + 6)
    return { inicio: dataLocal(inicio), fim: dataLocal(fim) }
  }
  const inicio = new Date(agora.getFullYear(), agora.getMonth(), 1)
  const fim = new Date(agora.getFullYear(), agora.getMonth() + 1, 0)
  return { inicio: dataLocal(inicio), fim: dataLocal(fim) }
}

function dentroDoPeriodo(data: string, inicio: string, fim: string): boolean {
  return data >= inicio && data <= fim
}

function descreverPeriodo(periodo: PeriodoPainel, inicio: string, fim: string): string {
  if (periodo === 'hoje') {
    return formatarData(inicio).replace(/^./, (letra) => letra.toUpperCase())
  }
  if (periodo === 'mes') {
    const texto = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(dataParaDate(inicio))
    return texto.replace(/^./, (letra) => letra.toUpperCase())
  }
  const comeco = dataParaDate(inicio)
  const termino = dataParaDate(fim)
  const mes = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(termino)
  if (comeco.getMonth() === termino.getMonth()) {
    return `${String(comeco.getDate()).padStart(2, '0')} a ${String(termino.getDate()).padStart(2, '0')} de ${mes}`
  }
  return `${formatarDataCurta(inicio)} a ${formatarDataCurta(fim)}`
}

function PainelDoDia({
  agenda,
  profissionais,
  expediente,
  nomeUsuario,
  onIrPara,
  onAbrirServicos,
}: {
  agenda: AgendamentoDetalhado[]
  profissionais: Profissional[]
  expediente: Configuracao['expediente']
  nomeUsuario: string
  onIrPara: (secao: 'agenda' | 'clientes' | 'financeiro') => void
  onAbrirServicos: () => void
}) {
  const [periodo, setPeriodo] = useState<PeriodoPainel>('hoje')
  const hoje = dataLocal()
  const nome = primeiroNome(nomeUsuario)
  const agora = new Date()
  const agoraMinutos = agora.getHours() * 60 + agora.getMinutes()
  const dia = expediente[diaDaSemana(hoje)]
  const { inicio, fim } = limitesPeriodo(periodo, agora)
  const doPeriodo = agenda.filter(
    (item) => item.status !== 'Cancelado' && dentroDoPeriodo(item.data, inicio, fim),
  )
  const concluidos = doPeriodo.filter((item) => item.status === 'Concluído')
  const agendados = doPeriodo.filter((item) => item.status === 'Agendado')
  const faturamento = concluidos.reduce((soma, item) => soma + Number(item.preco || 0), 0)
  const previsto = agendados.reduce((soma, item) => soma + Number(item.preco || 0), 0)
  const ticket = concluidos.length > 0 ? faturamento / concluidos.length : 0
  const doDia = agenda.filter((item) => item.data === hoje && item.status !== 'Cancelado')
  const pendencias = agendados.filter((item) =>
    horarioJaPassou(item.data, horarioDeMinutos(minutosDoHorario(item.horario) + item.duracaoMinutos), agora),
  )
  const equipe = profissionais.map((profissional) => ({
    profissional,
    situacao: situacaoProfissional(profissional, dia, agoraMinutos, doDia),
  }))
  const rotuloFaturamento = PERIODOS.find((item) => item.id === periodo)?.faturamento ?? 'Faturamento do dia'

  const metricas = [
    { rotulo: rotuloFaturamento, valor: formatarPreco(faturamento), icone: Wallet },
    { rotulo: 'Previsto', valor: formatarPreco(previsto), icone: BadgeDollarSign },
    { rotulo: 'Atendimentos', valor: String(doPeriodo.length), icone: CalendarDays },
    { rotulo: 'Ticket médio', valor: formatarPreco(ticket), icone: Clock },
  ]

  function aoTeclarPeriodo(event: React.KeyboardEvent<HTMLDivElement>) {
    const indice = PERIODOS.findIndex((item) => item.id === periodo)
    if (indice < 0) return
    let proximo = indice
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') proximo = (indice + 1) % PERIODOS.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') proximo = (indice - 1 + PERIODOS.length) % PERIODOS.length
    else if (event.key === 'Home') proximo = 0
    else if (event.key === 'End') proximo = PERIODOS.length - 1
    else return
    event.preventDefault()
    const destino = PERIODOS[proximo]
    setPeriodo(destino.id)
    document.getElementById(`periodo-faturamento-${destino.id}`)?.focus()
  }

  const atalhos = [
    { rotulo: 'Ver agenda', icone: CalendarDays, aoClicar: () => onIrPara('agenda') },
    { rotulo: 'Clientes', icone: Users, aoClicar: () => onIrPara('clientes') },
    { rotulo: 'Financeiro', icone: Wallet, aoClicar: () => onIrPara('financeiro') },
    { rotulo: 'Novo serviço', icone: Scissors, aoClicar: onAbrirServicos },
  ]

  return (
    <section aria-labelledby="titulo-painel-dia" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="titulo-painel-dia" className="font-heading text-lg font-bold tracking-tight">
            Hoje
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{descreverPeriodo(periodo, inicio, fim)}</p>
          <p className="mt-2 font-heading text-base font-semibold text-foreground">
            Bom dia{nome ? `, ${nome}` : ''}
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label="Período do faturamento"
          className="inline-flex rounded-full bg-surface-subtle p-1"
          onKeyDown={aoTeclarPeriodo}
        >
          {PERIODOS.map((item) => {
            const selecionado = periodo === item.id
            return (
              <button
                key={item.id}
                id={`periodo-faturamento-${item.id}`}
                type="button"
                role="radio"
                aria-checked={selecionado}
                tabIndex={selecionado ? 0 : -1}
                onClick={() => setPeriodo(item.id)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  selecionado
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.rotulo}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metricas.map((metrica) => {
          const Icone = metrica.icone
          return (
            <article key={metrica.rotulo} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Icone className="h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
                <h3 className="text-xs font-semibold">{metrica.rotulo}</h3>
              </div>
              <p className="mt-2 font-heading text-xl font-bold text-foreground sm:text-2xl">{metrica.valor}</p>
            </article>
          )
        })}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <article className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Pendências</h3>
          {pendencias.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Nada precisa da sua atenção agora.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {pendencias.map((item) => (
                <li key={item.id} className="rounded-lg border border-border bg-surface-subtle px-3 py-2">
                  <p className="text-sm font-medium text-foreground">{item.clienteNome}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.horario} · {item.servicoNome} ainda está agendado.
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Equipe agora</h3>
          {equipe.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Nenhum profissional nesta conta.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {equipe.map(({ profissional, situacao }) => (
                <li key={profissional.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{profissional.nome}</p>
                    <p className="text-xs text-muted-foreground">{situacao.detalhe}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                      situacao.rotulo === 'Livre'
                        ? 'border-brand-gold/50 bg-brand-gold/15 text-foreground'
                        : situacao.rotulo === 'Ocupado'
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-surface-subtle text-muted-foreground'
                    }`}
                  >
                    {situacao.rotulo}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Clientes para chamar</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Nenhum aniversário, retorno ou cliente sumido nesta conta.
          </p>
        </article>

        <article className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Atalhos</h3>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {atalhos.map((atalho) => {
              const Icone = atalho.icone
              return (
                <button
                  key={atalho.rotulo}
                  type="button"
                  onClick={atalho.aoClicar}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Icone className="h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
                  {atalho.rotulo}
                </button>
              )
            })}
          </div>
        </article>
      </div>
    </section>
  )
}

export function InicioPainel({
  agenda,
  servicos,
  profissionais,
  expediente,
  rotas,
  configInicial,
  mostrarProximosPassos,
  onContinuarConfiguracao,
  aba,
  onAba,
  onAbrirAgenda,
  onIrPara,
  nomeUsuario,
  personalizacao,
  regras,
}: {
  agenda: AgendamentoDetalhado[]
  servicos: Servico[]
  profissionais: Profissional[]
  expediente: Configuracao['expediente']
  rotas: RotasBarbearia
  configInicial: ConfiguracaoInicial | null
  mostrarProximosPassos: boolean
  onContinuarConfiguracao: () => void
  aba: AbaGestaoAgenda
  onAba: (aba: AbaGestaoAgenda) => void
  onAbrirAgenda: () => void
  onIrPara: (secao: 'agenda' | 'clientes' | 'financeiro') => void
  nomeUsuario: string
  personalizacao: React.ReactNode
  regras: React.ReactNode
}) {
  const disponibilidade = avaliarAgendaOnline({ servicos, profissionais, expediente })
  const linkAgendar = useUrlPublica(rotas.agendar)
  const recentes = ordenarRecentes(agenda).slice(0, 4)
  const progresso = progressoConfiguracao(configInicial)

  function focarCorrecao() {
    if (disponibilidade.servicosAtivos === 0 || disponibilidade.profissionaisAtivos === 0) {
      onAba('personalizacao')
      return
    }
    onAba('regras')
  }

  function aoTeclarAbas(event: React.KeyboardEvent<HTMLDivElement>) {
    const indice = ABAS.findIndex((item) => item.id === aba)
    if (indice < 0) return
    let proximo = indice
    if (event.key === 'ArrowRight') proximo = (indice + 1) % ABAS.length
    else if (event.key === 'ArrowLeft') proximo = (indice - 1 + ABAS.length) % ABAS.length
    else if (event.key === 'Home') proximo = 0
    else if (event.key === 'End') proximo = ABAS.length - 1
    else return
    event.preventDefault()
    const destino = ABAS[proximo]
    onAba(destino.id)
    document.getElementById(`aba-gestao-${destino.id}`)?.focus()
  }

  return (
    <div className="flex flex-col gap-4">
      <PainelDoDia
        agenda={agenda}
        profissionais={profissionais}
        expediente={expediente}
        nomeUsuario={nomeUsuario}
        onIrPara={onIrPara}
        onAbrirServicos={() => {
          onAba('personalizacao')
          window.setTimeout(() => {
            document.getElementById('painel-gestao-personalizacao')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }, 0)
        }}
      />
      {mostrarProximosPassos ? (
        <section
          aria-labelledby="titulo-proximos-passos"
          className="rounded-xl border border-border bg-card p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="titulo-proximos-passos" className="font-heading text-base font-semibold">
                Próximos passos
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                A configuração inicial ainda tem etapas pendentes. O painel continua disponível com
                os dados já salvos.
              </p>
            </div>
            <Button type="button" onClick={onContinuarConfiguracao}>
              Continuar
            </Button>
          </div>
          <div className="mt-4">
            <div
              className="h-2 overflow-hidden rounded-full bg-surface-subtle"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progresso.progresso}
              aria-label="Progresso da configuração inicial"
            >
              <div className="h-full rounded-full bg-primary" style={{ width: `${progresso.progresso}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {progresso.concluidas} de {progresso.total} etapas concluídas
            </p>
          </div>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {ETAPAS_CONFIGURACAO_INICIAL.map((etapa) => {
              const concluida = etapa.id < progresso.etapaAtual || Boolean(configInicial?.concluida)
              const atual = etapa.id === progresso.etapaAtual && !configInicial?.concluida
              return (
                <li
                  key={etapa.id}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    atual ? 'border-brand-gold/50 bg-brand-gold/10' : 'border-border bg-surface-subtle'
                  }`}
                  aria-current={atual ? 'step' : undefined}
                >
                  <span className="font-medium text-foreground">{etapa.rotulo}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {concluida ? 'Concluída' : atual ? 'Etapa atual' : 'Pendente'}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      ) : null}

      <ResumoAgendaOnline
        disponibilidade={disponibilidade}
        recentes={recentes}
        linkAgendar={linkAgendar}
        onCorrigir={focarCorrecao}
        onAbrirAgenda={onAbrirAgenda}
        temAgenda={agenda.length > 0}
      />

      <div>
        <div
          role="tablist"
          aria-label="Gestão da agenda online"
          className="flex gap-1 overflow-x-auto border-b border-border"
          onKeyDown={aoTeclarAbas}
        >
          {ABAS.map((item) => {
            const selecionada = aba === item.id
            return (
              <button
                key={item.id}
                id={`aba-gestao-${item.id}`}
                type="button"
                role="tab"
                aria-selected={selecionada}
                aria-controls={`painel-gestao-${item.id}`}
                tabIndex={selecionada ? 0 : -1}
                className={`shrink-0 border-b-2 px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  selecionada
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => onAba(item.id)}
              >
                {item.rotulo}
              </button>
            )
          })}
        </div>

        <div
          id="painel-gestao-desempenho"
          role="tabpanel"
          aria-labelledby="aba-gestao-desempenho"
          hidden={aba !== 'desempenho'}
          className="pt-4"
        >
          {agenda.length === 0 ? (
            <EstadoCompartilharLink
              link={linkAgendar}
              titulo="Ainda não há agendamentos"
              descricao="Compartilhe o link de agendamento para começar a receber clientes. As métricas aparecem aqui quando houver horários reais."
            />
          ) : (
            <DesempenhoReal agenda={agenda} onAbrirAgenda={onAbrirAgenda} />
          )}
        </div>

        <div
          id="painel-gestao-personalizacao"
          role="tabpanel"
          aria-labelledby="aba-gestao-personalizacao"
          hidden={aba !== 'personalizacao'}
          className="flex flex-col gap-6 pt-4"
        >
          <p className="text-sm text-muted-foreground">
            Serviços, profissionais, telefone e endereço que a página pública usa hoje.
          </p>
          {personalizacao}
        </div>

        <div
          id="painel-gestao-links"
          role="tabpanel"
          aria-labelledby="aba-gestao-links"
          hidden={aba !== 'links'}
          className="pt-4"
        >
          <ListaLinks rotas={rotas} disponibilidade={disponibilidade} />
        </div>

        <div
          id="painel-gestao-regras"
          role="tabpanel"
          aria-labelledby="aba-gestao-regras"
          hidden={aba !== 'regras'}
          className="flex flex-col gap-6 pt-4"
        >
          <p className="text-sm text-muted-foreground">
            O expediente e a multa de cancelamento são as regras que a agenda aplica.
          </p>
          {regras}
        </div>
      </div>
    </div>
  )
}

function ResumoAgendaOnline({
  disponibilidade,
  recentes,
  linkAgendar,
  onCorrigir,
  onAbrirAgenda,
  temAgenda,
}: {
  disponibilidade: DisponibilidadeAgenda
  recentes: AgendamentoDetalhado[]
  linkAgendar: string
  onCorrigir: () => void
  onAbrirAgenda: () => void
  temAgenda: boolean
}) {
  return (
    <section aria-labelledby="titulo-agenda-online" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="titulo-agenda-online" className="font-heading text-base font-semibold">
            Agenda online
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {disponibilidade.servicosAtivos}{' '}
            {disponibilidade.servicosAtivos === 1 ? 'serviço ativo' : 'serviços ativos'} ·{' '}
            {disponibilidade.profissionaisAtivos}{' '}
            {disponibilidade.profissionaisAtivos === 1 ? 'profissional ativo' : 'profissionais ativos'} ·{' '}
            {disponibilidade.diasAbertos}{' '}
            {disponibilidade.diasAbertos === 1 ? 'dia aberto' : 'dias abertos'}
          </p>
        </div>
        <p
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            disponibilidade.disponivel
              ? 'border-brand-gold/50 bg-brand-gold/15 text-foreground'
              : 'border-border bg-surface-subtle text-foreground'
          }`}
        >
          {disponibilidade.disponivel ? 'Aceitando agendamentos' : 'Indisponível para agendamento'}
        </p>
      </div>

      {disponibilidade.disponivel ? (
        <p className="mt-3 text-sm text-muted-foreground">
          A página pública pode oferecer horários com o cadastro atual. Não há um interruptor separado
          para pausar a agenda.
        </p>
      ) : (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {disponibilidade.motivos.map((motivo) => (
            <li key={motivo}>{motivo}</li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(12rem,0.8fr)]">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Agendamentos recentes</h3>
          {recentes.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Nenhum agendamento nesta conta.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {recentes.map((item) => (
                <li key={item.id} className="rounded-lg border border-border bg-surface-subtle px-3 py-2">
                  <p className="text-sm font-medium text-foreground">{item.clienteNome}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatarDataCurta(item.data)} às {item.horario} · {item.servicoNome} · {item.status}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {temAgenda ? (
            <button
              type="button"
              onClick={onAbrirAgenda}
              className="mt-2 text-sm font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver agenda completa
            </button>
          ) : null}
        </div>
        <div className="rounded-lg border border-border bg-surface-subtle p-3">
          <h3 className="text-sm font-semibold text-foreground">Links de agendamento ativos</h3>
          <p className="mt-1 font-heading text-2xl font-bold text-foreground">
            {disponibilidade.linksAgendamentoAtivos}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Cada negócio publica um link público de agendamento.
          </p>
        </div>
      </div>

      <div className="mt-4 border-t border-border pt-4">
        <h3 className="text-sm font-semibold text-foreground">Link público de agendamento</h3>
        <p className="mt-1 break-all text-sm text-foreground">{linkAgendar}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <BotaoCopiar link={linkAgendar} />
          <a
            href={linkAgendar}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Abrir página pública
          </a>
          {disponibilidade.disponivel ? null : (
            <Button type="button" variant="outline" onClick={onCorrigir}>
              Corrigir disponibilidade
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

function DesempenhoReal({
  agenda,
  onAbrirAgenda,
}: {
  agenda: AgendamentoDetalhado[]
  onAbrirAgenda: () => void
}) {
  const agendados = agenda.filter((item) => item.status === 'Agendado').length
  const concluidos = agenda.filter((item) => item.status === 'Concluído')
  const cancelados = agenda.filter((item) => item.status === 'Cancelado').length
  const totalConcluido = concluidos.reduce((soma, item) => soma + Number(item.preco || 0), 0)
  const recentes = ordenarRecentes(agenda).slice(0, 5)

  const cartoes = [
    { rotulo: 'Agendamentos', valor: String(agenda.length) },
    { rotulo: 'Com status agendado', valor: String(agendados) },
    { rotulo: 'Concluídos', valor: String(concluidos.length) },
    { rotulo: 'Cancelados', valor: String(cancelados) },
    { rotulo: 'Valor dos concluídos', valor: formatarPreco(totalConcluido) },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cartoes.map((cartao) => (
          <article key={cartao.rotulo} className="rounded-xl border border-border bg-card p-3">
            <h3 className="text-xs font-medium text-muted-foreground">{cartao.rotulo}</h3>
            <p className="mt-1 font-heading text-xl font-bold text-foreground">{cartao.valor}</p>
          </article>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <caption className="sr-only">Agendamentos mais recentes da conta</caption>
          <thead className="bg-surface-subtle text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Cliente</th>
              <th scope="col" className="px-3 py-2 font-medium">Quando</th>
              <th scope="col" className="px-3 py-2 font-medium">Serviço</th>
              <th scope="col" className="px-3 py-2 font-medium">Status</th>
              <th scope="col" className="px-3 py-2 font-medium">Valor</th>
            </tr>
          </thead>
          <tbody>
            {recentes.map((item) => (
              <tr key={item.id} className="border-t border-border">
                <th scope="row" className="px-3 py-2 font-medium text-foreground">
                  {item.clienteNome}
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                    {formatarTelefone(item.telefone)}
                  </span>
                </th>
                <td className="px-3 py-2 text-foreground">
                  {formatarDataCurta(item.data)} · {item.horario}
                </td>
                <td className="px-3 py-2 text-foreground">{item.servicoNome}</td>
                <td className="px-3 py-2 text-foreground">{item.status}</td>
                <td className="px-3 py-2 text-foreground">{formatarPreco(item.preco)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={onAbrirAgenda}
        className="w-fit text-sm font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Abrir a agenda
      </button>
    </div>
  )
}

function ListaLinks({
  rotas,
  disponibilidade,
}: {
  rotas: RotasBarbearia
  disponibilidade: DisponibilidadeAgenda
}) {
  const agendar = useUrlPublica(rotas.agendar)
  const inicio = useUrlPublica(rotas.inicio)
  const consultar = useUrlPublica(rotas.consultar)

  const itens = [
    {
      id: 'agendar',
      rotulo: 'Agendamento',
      url: agendar,
      estado: disponibilidade.disponivel ? 'Ativo' : 'Indisponível',
      detalhe: disponibilidade.disponivel
        ? 'Este é o link público para o cliente marcar um horário.'
        : disponibilidade.motivos.join(' '),
    },
    {
      id: 'inicio',
      rotulo: 'Página do negócio',
      url: inicio,
      estado: 'Publicado',
      detalhe: 'Página pública deste negócio.',
    },
    {
      id: 'consultar',
      rotulo: 'Consulta de horário',
      url: consultar,
      estado: 'Publicado',
      detalhe: 'O cliente consulta os horários pelo telefone.',
    },
  ]

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Há um link de agendamento por negócio. Os endereços abaixo são as páginas públicas desta conta.
      </p>
      <ul className="flex flex-col gap-3">
        {itens.map((item) => (
          <li key={item.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-heading text-sm font-semibold">{item.rotulo}</h3>
              <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium text-foreground">
                {item.estado}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{item.detalhe}</p>
            <p className="mt-2 break-all text-sm text-foreground">{item.url}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <BotaoCopiar link={item.url} />
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Abrir
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
