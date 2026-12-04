'use client'

import { Mail, Phone, Scissors, Store, Tag, User } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { solicitarCadastroBarbearia, verificarNomeNegocioDisponivel } from '@/app/acoes'
import { CardCadastroNegocio } from '@/components/card-cadastro-negocio'
import type { SolicitacaoCadastro } from '@/models/tipos'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ROTA_CLIENTE_DEMO = '/b/romulo-barber'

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
  const [nomeResponsavel, setNomeResponsavel] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [nomeNegocio, setNomeNegocio] = useState('')
  const [mostrarCupom, setMostrarCupom] = useState(false)
  const [cupomInformado, setCupomInformado] = useState('')
  const [cienciaTermos, setCienciaTermos] = useState(false)

  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [solicitacaoCriada, setSolicitacaoCriada] = useState<SolicitacaoCadastro | null>(null)

  function validarNoNavegador(): string | null {
    const resp = nomeResponsavel.trim()
    if (resp.length < 3 || resp.length > 120) {
      return 'Informe o nome completo do responsável (entre 3 e 120 caracteres).'
    }

    if (!telefoneValido(telefone)) {
      return 'Informe um celular válido com DDD (10 ou 11 dígitos).'
    }

    const emailLimpo = email.trim().toLowerCase()
    if (!REGEX_EMAIL.test(emailLimpo) || emailLimpo.length > 160) {
      return 'Informe um e-mail válido.'
    }

    const negocio = nomeNegocio.trim()
    if (negocio.length < 3 || negocio.length > 120) {
      return 'Informe o nome do negócio (entre 3 e 120 caracteres).'
    }

    if (cupomInformado.trim().length > 40) {
      return 'O código de cupom deve ter no máximo 40 caracteres.'
    }

    if (!cienciaTermos) {
      return 'Marque a caixa obrigatória sobre os Termos de Uso e a Política de Privacidade.'
    }

    return null
  }

  async function aoEnviar(event: React.FormEvent) {
    event.preventDefault()
    if (enviando) return

    const erroLocal = validarNoNavegador()
    if (erroLocal) {
      setErro(erroLocal)
      return
    }

    setEnviando(true)
    setErro('')

    try {
      const resultado = await solicitarCadastroBarbearia({
        nomeResponsavel,
        telefone,
        email,
        nomeNegocio,
        cupomInformado: mostrarCupom ? cupomInformado : '',
        cienciaTermos,
      })

      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }

      setSolicitacaoCriada(resultado.valor)
    } catch {
      setErro('Não foi possível registrar sua solicitação agora. Tente novamente em instantes.')
    } finally {
      setEnviando(false)
    }
  }

  if (solicitacaoCriada) {
    // Sistema de pagamento via Pix pausado por enquanto (será ativado após o período de 5 dias grátis).
    return (
      <CardCadastroNegocio
        onVoltar={() => setSolicitacaoCriada(null)}
        onEnviar={async ({ nomeNegocio: nomeInformado }) => {
          const { disponivel } = await verificarNomeNegocioDisponivel(nomeInformado)
          if (!disponivel) {
            return { nomeEmUso: true }
          }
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

      <form className="flex flex-col gap-2.5" onSubmit={aoEnviar} noValidate>
        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>Nome completo</span>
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
              required
              minLength={3}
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
              required
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>E-mail</span>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (erro) setErro('')
              }}
              placeholder="contato@suabarbearia.com"
              autoComplete="email"
              required
              maxLength={160}
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>Nome do negócio</span>
          <div className="relative">
            <Store
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="text"
              value={nomeNegocio}
              onChange={(event) => {
                setNomeNegocio(event.target.value)
                if (erro) setErro('')
              }}
              placeholder="Ex.: Barbearia Central"
              autoComplete="organization"
              required
              minLength={3}
              maxLength={120}
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setMostrarCupom((atual) => !atual)}
            aria-expanded={mostrarCupom}
            className="font-heading inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-brand-gold transition hover:underline"
          >
            <Tag className="h-3.5 w-3.5" />
            <span>{mostrarCupom ? 'Ocultar campo de cupom' : 'Tenho cupom (opcional)'}</span>
          </button>

          {mostrarCupom ? (
            <div className="flex flex-col gap-1">
              <input
                type="text"
                value={cupomInformado}
                onChange={(event) => {
                  setCupomInformado(event.target.value.toUpperCase())
                  if (erro) setErro('')
                }}
                placeholder="Digite seu código (opcional)"
                maxLength={40}
                aria-label="Código de cupom opcional"
                className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle px-3 text-sm text-foreground uppercase placeholder:normal-case placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
              />
              <p className="text-[11px] leading-snug text-text-subtle">
                Registrado apenas para análise; nenhum desconto é aplicado automaticamente.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-surface-subtle p-2.5">
          <label className="flex cursor-pointer items-start gap-2 text-[11px] leading-snug text-muted-foreground">
            <input
              type="checkbox"
              checked={cienciaTermos}
              onChange={(event) => {
                setCienciaTermos(event.target.checked)
                if (erro) setErro('')
              }}
              required
              className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-input accent-brand-gold"
            />
            <span>
              Declaro ciência dos{' '}
              <Link
                href="/termos"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-gold underline underline-offset-2"
              >
                Termos de Uso
              </Link>{' '}
              e da{' '}
              <Link
                href="/privacidade"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-gold underline underline-offset-2"
              >
                Política de Privacidade
              </Link>
              .
            </span>
          </label>

        </div>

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
          disabled={enviando}
          className="font-heading mt-0.5 inline-flex h-10 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition duration-200 hover:brightness-105 disabled:opacity-60"
        >
          {enviando ? 'Enviando solicitação…' : 'Cadastrar negócio'}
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
