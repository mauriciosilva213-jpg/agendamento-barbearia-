'use client'

import { CheckCircle2, Clock, Phone, Scissors, User } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { solicitarCadastroBarbearia, verificarNomeNegocioDisponivel } from '@/app/acoes'
import { CardCadastroNegocio } from '@/components/card-cadastro-negocio'
import type { SolicitacaoCadastro } from '@/models/tipos'
import { apenasDigitos, formatarTelefone, telefoneValido } from '@/utils/telefone'

const ROTA_CLIENTE_DEMO = '/b/romulo-barber'

const MENSAGENS_NOME_INVALIDO: Record<'invalido' | 'reservado', string> = {
  invalido:
    'O nome do negócio precisa gerar um identificador válido (mínimo 3 letras ou números).',
  reservado: 'Este nome de negócio utiliza um identificador reservado pela plataforma.',
}

function formatarCelularInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 11)
  if (digitos.length <= 2) return digitos
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
}

export function FormularioCadastroBarbearia() {
  const [etapa, setEtapa] = useState<'contato' | 'negocio'>('contato')
  const [nomeResponsavel, setNomeResponsavel] = useState('')
  const [telefone, setTelefone] = useState('')
  const [erro, setErro] = useState('')
  const [solicitacaoCriada, setSolicitacaoCriada] = useState<SolicitacaoCadastro | null>(null)

  function avancarParaNegocio(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const resp = nomeResponsavel.trim()
    if (resp.length < 3 || resp.length > 120) {
      setErro('Informe o nome completo do responsável (entre 3 e 120 caracteres).')
      return
    }
    if (!telefoneValido(telefone)) {
      setErro('Informe um celular válido com DDD (10 ou 11 dígitos).')
      return
    }
    setErro('')
    setEtapa('negocio')
  }

  if (solicitacaoCriada) {
    return <ConfirmacaoSolicitacao solicitacao={solicitacaoCriada} />
  }

  if (etapa === 'negocio') {
    return (
      <CardCadastroNegocio
        onVoltar={() => setEtapa('contato')}
        onEnviar={async ({ nomeNegocio, email, cupom, aceitouTermos }) => {
          const verificacao = await verificarNomeNegocioDisponivel(nomeNegocio)
          if (!verificacao.disponivel) {
            if (verificacao.motivo === 'invalido' || verificacao.motivo === 'reservado') {
              return { erroGeral: MENSAGENS_NOME_INVALIDO[verificacao.motivo] }
            }
            return { nomeEmUso: true }
          }

          const resultado = await solicitarCadastroBarbearia({
            nomeResponsavel: nomeResponsavel.trim(),
            telefone,
            email,
            nomeNegocio,
            cupomInformado: cupom,
            cienciaTermos: aceitouTermos,
          })

          if (!resultado.ok) {
            return { erroGeral: resultado.mensagem }
          }

          setSolicitacaoCriada(resultado.valor)
          return {}
        }}
      />
    )
  }

  return (
    <div className="flex w-full max-w-[430px] flex-col gap-3.5 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6 lg:px-7 lg:py-5">
      <div className="flex flex-col gap-1.5">
        <Link href="/para-barbearias" className="mx-auto w-fit lg:hidden">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt="BarberGold Gestão Inteligente"
            className="h-8 w-auto object-contain"
          />
        </Link>

        <h1 className="font-heading text-center text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Cadastre seu negócio
        </h1>

        <p className="text-center text-xs leading-snug text-muted-foreground">
          ✨ Vamos elevar o nível! ✨
        </p>
      </div>

      <form className="flex flex-col gap-2.5" onSubmit={avancarParaNegocio} noValidate>
        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>Nome completo do responsável</span>
          <div className="relative">
            <User
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="text"
              value={nomeResponsavel}
              onChange={(event) => {
                setNomeResponsavel(event.target.value)
                if (erro) setErro('')
              }}
              placeholder="Ex.: Carlos Eduardo Silva"
              autoComplete="name"
              maxLength={120}
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>Celular</span>
          <div className="relative">
            <Phone
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="tel"
              inputMode="tel"
              value={telefone}
              onChange={(event) => {
                setTelefone(formatarCelularInput(event.target.value))
                if (erro) setErro('')
              }}
              placeholder="(11) 99999-9999"
              autoComplete="tel"
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        {erro ? (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {erro}
          </p>
        ) : null}

        <button
          type="submit"
          className="font-heading mt-0.5 inline-flex h-10 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition duration-200 hover:brightness-105"
        >
          Cadastrar negócio
        </button>
      </form>

      <div className="flex flex-col gap-2 border-t border-border pt-3 text-center text-xs text-muted-foreground">
        <p className="text-brand-gold">
          <Link
            href="/entrar"
            className="font-heading font-semibold text-muted-foreground transition hover:underline"
          >
            Acesse sua conta
          </Link>{' '}
          <span className="text-brand-white">e</span>{' '}
          <span className="underline underline-offset-4">cadastre outro negócio</span>
        </p>

        <div className="rounded-xl border border-border bg-surface-subtle px-3 py-2">
          <p className="text-[11px] text-muted-foreground">Deseja agendar como cliente?</p>
          <Link
            href={ROTA_CLIENTE_DEMO}
            className="font-heading mt-0.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground transition hover:text-brand-gold"
          >
            <Scissors className="h-3.5 w-3.5 text-brand-gold" />
            <span className="underline underline-offset-4">Agende serviços de beleza com facilidade</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

function ConfirmacaoSolicitacao({ solicitacao }: { solicitacao: SolicitacaoCadastro }) {
  return (
    <div className="flex w-full max-w-md flex-col gap-6 rounded-3xl border border-border bg-card p-6 shadow-md shadow-black/15 sm:p-8">
      <div className="flex flex-col gap-3">
        <Link href="/para-barbearias" className="w-fit lg:hidden">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt="BarberGold Gestão Inteligente"
            className="h-9 w-auto object-contain"
          />
        </Link>

        <span className="font-heading inline-flex w-fit items-center gap-1.5 rounded-full border border-brand-gold/35 bg-surface-subtle px-3 py-1 text-[11px] font-semibold tracking-wider text-brand-gold uppercase">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Pendente de aprovação
        </span>

        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-brand-gold" aria-hidden="true" />
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Solicitação recebida
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Seu pedido de cadastro foi registrado e aguarda análise da equipe BarberGold.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface-subtle p-4 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Negócio</span>
          <span className="font-heading font-semibold text-foreground">{solicitacao.nomeNegocio}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Responsável</span>
          <span className="font-medium text-foreground">{solicitacao.nomeResponsavel}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Celular</span>
          <span className="font-medium text-foreground">{formatarTelefone(solicitacao.telefone)}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">E-mail</span>
          <span className="font-medium text-foreground">{solicitacao.email}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Status</span>
          <span className="font-heading font-semibold text-brand-gold">Pendente de aprovação</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Protocolo</span>
          <span className="font-mono text-[11px] text-foreground">
            #{solicitacao.id.slice(0, 8).toUpperCase()}
          </span>
        </div>
        {solicitacao.cupomInformado ? (
          <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
            <span className="text-muted-foreground">Cupom informado</span>
            <span className="font-medium text-foreground">
              {solicitacao.cupomInformado} (sem desconto automático)
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5 rounded-2xl border border-brand-gold/25 bg-surface-subtle p-4 text-xs leading-relaxed text-muted-foreground">
        <p className="font-heading font-semibold text-foreground">Próximos passos</p>
        <p>
          Nenhuma barbearia, acesso administrativo ou notificação WhatsApp foi ativado
          automaticamente. A equipe BarberGold vai analisar a solicitação antes de liberar o painel.
        </p>
        {solicitacao.termosPendentesPublicacao ? (
          <p className="border-t border-border pt-2 text-amber-400/90">
            Aceite legal ainda não concluído: os documentos oficiais de Termos de Uso e Política de
            Privacidade precisam ser definidos e publicados antes da ativação pública.
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5">
        <Link
          href="/para-barbearias"
          className="font-heading inline-flex h-11 w-full items-center justify-center rounded-full border border-border bg-surface-subtle px-6 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
        >
          Voltar ao site BarberGold
        </Link>
      </div>
    </div>
  )
}
