'use client'

import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'

import { ORDEM_DIAS } from '@/constants/barbearia'
import type { ConfiguracaoInicial, EtapaConfiguracaoInicial } from '@/models/configuracao-inicial'
import type { DiaSemana, ExpedienteDia } from '@/models/tipos'
import { formatarPreco } from '@/utils/tempo'
import { formatarTelefone } from '@/utils/telefone'

type EtapaEditavel = Extract<EtapaConfiguracaoInicial, 1 | 2 | 3>

type Props = {
  config: ConfiguracaoInicial | null
  nomeResponsavel: string
  enviando?: boolean
  onEditar: (etapa: EtapaEditavel) => void
  onVoltar: () => void
  onCriar: () => Promise<void> | void
  onAbrirPainel: () => void
}

const ROTULO_CURTO: Record<DiaSemana, string> = {
  segunda: 'Seg',
  terca: 'Ter',
  quarta: 'Qua',
  quinta: 'Qui',
  sexta: 'Sex',
  sabado: 'Sáb',
  domingo: 'Dom',
}

function rotuloDias(dias: DiaSemana[]): string {
  if (dias.length === 1) return ROTULO_CURTO[dias[0]]
  const indices = dias.map((dia) => ORDEM_DIAS.indexOf(dia))
  const sequencia = indices.every((indice, posicao) => posicao === 0 || indice === indices[posicao - 1] + 1)
  if (sequencia) {
    return `${ROTULO_CURTO[dias[0]]} a ${ROTULO_CURTO[dias[dias.length - 1]]}`
  }
  return dias.map((dia) => ROTULO_CURTO[dia]).join(', ')
}

function resumirHorarios(expediente: ConfiguracaoInicial['expediente']): string[] {
  if (!expediente) return ['Horários ainda não informados.']

  const linhas: string[] = []
  const grupos: { dias: DiaSemana[]; bloco: ExpedienteDia }[] = []

  for (const dia of ORDEM_DIAS) {
    const bloco = expediente[dia] ?? { aberto: false, inicio: null, fim: null }
    const ultimo = grupos[grupos.length - 1]
    const igual =
      ultimo &&
      ultimo.bloco.aberto === bloco.aberto &&
      ultimo.bloco.inicio === bloco.inicio &&
      ultimo.bloco.fim === bloco.fim
    if (igual && ultimo) {
      ultimo.dias.push(dia)
    } else {
      grupos.push({ dias: [dia], bloco })
    }
  }

  const abertos = grupos.filter((grupo) => grupo.bloco.aberto && grupo.bloco.inicio && grupo.bloco.fim)
  const horariosDistintos = new Set(abertos.map((grupo) => `${grupo.bloco.inicio}-${grupo.bloco.fim}`))

  for (const grupo of grupos) {
    const dias = rotuloDias(grupo.dias)
    if (!grupo.bloco.aberto || !grupo.bloco.inicio || !grupo.bloco.fim) {
      linhas.push(`${dias}: sem atendimento.`)
      continue
    }
    linhas.push(`${dias}: ${grupo.bloco.inicio} às ${grupo.bloco.fim}.`)
  }

  if (abertos.length === 0) {
    linhas.push('Nenhum dia de atendimento informado.')
  } else if (horariosDistintos.size > 1) {
    linhas.push('Há dias com horário diferente.')
  } else {
    linhas.push('O horário é o mesmo nos dias de atendimento.')
  }

  linhas.push('Nenhuma pausa cadastrada.')
  linhas.push('Quem atende segue o mesmo horário.')
  return linhas
}

function nomesQuemAtende(config: ConfiguracaoInicial, nomeResponsavel: string): string[] {
  const nomes: string[] = []
  if (config.donoAtende) {
    const responsavel = nomeResponsavel.trim() || 'Responsável pela conta'
    nomes.push(responsavel)
  }
  for (const pessoa of config.profissionais) {
    const nome = pessoa.nome.trim()
    if (!nome) continue
    if (nomes.some((item) => item.toLowerCase() === nome.toLowerCase())) continue
    nomes.push(nome)
  }
  return nomes
}

export function EtapaRevisaoConfiguracaoInicial({
  config,
  nomeResponsavel,
  enviando = false,
  onEditar,
  onVoltar,
  onCriar,
  onAbrirPainel,
}: Props) {
  const formId = useId()
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState(false)

  const horarios = resumirHorarios(config?.expediente ?? null)
  const equipe = config ? nomesQuemAtende(config, nomeResponsavel) : []
  const whatsapp = config?.whatsappClientes?.trim()
    ? formatarTelefone(config.whatsappClientes)
    : ''
  const endereco = config?.endereco?.trim() ?? ''

  async function aoCriar(event: React.FormEvent) {
    event.preventDefault()
    if (enviando || sucesso) return
    setErro('')
    try {
      await onCriar()
      setSucesso(true)
    } catch (falha) {
      const mensagem =
        falha instanceof Error && falha.message
          ? falha.message
          : 'Não foi possível criar o painel agora. Suas respostas foram mantidas. Tente novamente.'
      setErro(mensagem)
    }
  }

  return (
    <form
      className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6"
      onSubmit={sucesso ? (event) => event.preventDefault() : aoCriar}
      noValidate
      aria-labelledby={`${formId}-titulo`}
    >
      <header className="flex flex-col gap-1.5">
        <h2
          id={`${formId}-titulo`}
          className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl"
        >
          Confira e crie seu painel
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Está tudo certo? Você poderá alterar essas informações depois, dentro do painel.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <CartaoResumo
          titulo="Negócio"
          editavel={!sucesso}
          onEditar={() => onEditar(1)}
        >
          <dl className="flex flex-col gap-2">
            <Linha rotulo="Nome" valor={config?.nomeNegocio?.trim() || 'Não informado'} />
            <Linha rotulo="Categoria" valor={config?.tipoNegocio || 'Não informada'} />
            <Linha rotulo="Equipe" valor={config?.tamanhoEquipe || 'Não informado'} />
          </dl>
        </CartaoResumo>

        <CartaoResumo
          titulo="Local e contato"
          editavel={!sucesso}
          onEditar={() => onEditar(2)}
        >
          <dl className="flex flex-col gap-2">
            <Linha rotulo="WhatsApp" valor={whatsapp || 'Não informado'} />
            <Linha rotulo="Endereço" valor={endereco || 'Não informado'} />
          </dl>
        </CartaoResumo>

        <CartaoResumo
          titulo="Quem atende"
          editavel={!sucesso}
          onEditar={() => onEditar(2)}
        >
          {equipe.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {equipe.map((nome) => (
                <li key={nome} className="text-sm font-medium text-foreground">
                  {nome}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum profissional cadastrado.</p>
          )}
        </CartaoResumo>

        <CartaoResumo
          titulo="Serviços"
          editavel={!sucesso}
          onEditar={() => onEditar(3)}
        >
          {config?.servicos?.length ? (
            <ul className="flex flex-col gap-2">
              {config.servicos.map((servico) => (
                <li key={servico.id} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                  <span className="text-sm font-medium text-foreground">{servico.nome}</span>
                  <span className="text-sm text-muted-foreground">
                    {servico.duracaoMinutos != null ? `${servico.duracaoMinutos} min` : 'Duração não informada'}
                    {' · '}
                    {servico.preco != null ? formatarPreco(servico.preco) : 'Preço não informado'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum serviço cadastrado.</p>
          )}
        </CartaoResumo>

        <CartaoResumo
          titulo="Horários"
          editavel={!sucesso}
          onEditar={() => onEditar(3)}
        >
          <ul className="flex flex-col gap-1">
            {horarios.map((linha) => (
              <li key={linha} className="text-sm text-foreground">
                {linha}
              </li>
            ))}
          </ul>
        </CartaoResumo>
      </div>

      <aside className="rounded-2xl border border-brand-gold/25 bg-brand-gold/10 px-3.5 py-3">
        <p className="text-sm font-semibold text-foreground">O que acontece ao criar</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          O sistema salva estas configurações e prepara o painel administrativo e o link de
          agendamento da sua página, quando esses recursos estiverem disponíveis. Nome, contato,
          equipe, serviços e horários continuam editáveis depois, dentro do painel.
        </p>
      </aside>

      {sucesso ? (
        <p
          role="status"
          className="rounded-2xl border border-brand-gold/40 bg-brand-gold/10 px-3.5 py-3 text-sm leading-relaxed text-foreground"
        >
          <span className="font-heading font-bold">Painel criado.</span> As configurações foram
          salvas. Abra o painel para continuar.
        </p>
      ) : null}

      {erro ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {erro}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={onVoltar}
          disabled={enviando || sucesso}
          className="font-heading inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface-subtle px-5 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 disabled:opacity-60"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar
        </button>
        {sucesso ? (
          <button
            type="button"
            onClick={onAbrirPainel}
            className="font-heading inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Abrir painel
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={enviando}
            aria-busy={enviando}
            className="font-heading inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {enviando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Criando painel…
              </>
            ) : (
              <>
                Criar meu painel
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        )}
      </div>
    </form>
  )
}

function CartaoResumo({
  titulo,
  editavel,
  onEditar,
  children,
}: {
  titulo: string
  editavel: boolean
  onEditar: () => void
  children: ReactNode
}) {
  const tituloId = useId()
  return (
    <section
      className="flex flex-col gap-2.5 rounded-2xl border border-border bg-surface-subtle p-3.5"
      aria-labelledby={tituloId}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id={tituloId} className="font-heading text-sm font-bold tracking-tight text-foreground">
          {titulo}
        </h3>
        {editavel ? (
          <button
            type="button"
            onClick={onEditar}
            className="shrink-0 text-sm font-semibold text-brand-gold underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40"
          >
            Editar
            <span className="sr-only"> {titulo}</span>
          </button>
        ) : null}
      </div>
      {children}
    </section>
  )
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
      <dt className="text-xs font-medium text-muted-foreground">{rotulo}</dt>
      <dd className="text-sm font-medium text-foreground sm:text-right">{valor}</dd>
    </div>
  )
}
