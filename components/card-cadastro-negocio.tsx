'use client'

import { Eye, EyeOff, Lock, Mail, Store, Tag } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const MENSAGEM_NOME_EM_USO =
  'Ops! Esse nome de estabelecimento já está sendo utilizado, por favor escolha outro'

interface PropsCardCadastroNegocio {
  nomeEmUsoInicial?: boolean
  onVoltar: () => void
  onEnviar?: (dados: {
    nomeNegocio: string
    email: string
    senha: string
    cupom: string
    aceitouTermos: boolean
  }) => Promise<{ nomeEmUso?: boolean; erroGeral?: string } | void> | void
}

export function CardCadastroNegocio({
  nomeEmUsoInicial = false,
  onVoltar,
  onEnviar,
}: PropsCardCadastroNegocio) {
  const [nomeNegocio, setNomeNegocio] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [mostrarCupom, setMostrarCupom] = useState(false)
  const [cupom, setCupom] = useState('')
  const [aceitouTermos, setAceitouTermos] = useState(true)

  const [erroNome, setErroNome] = useState(nomeEmUsoInicial ? MENSAGEM_NOME_EM_USO : '')
  const [erroEmail, setErroEmail] = useState('')
  const [erroSenha, setErroSenha] = useState('')
  const [erroTermos, setErroTermos] = useState('')
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [confirmado, setConfirmado] = useState(false)

  async function aoSubmeter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (enviando) return

    let valido = true
    setErroNome('')
    setErroEmail('')
    setErroSenha('')
    setErroTermos('')
    setErroGeral('')

    const nomeLimpo = nomeNegocio.trim()
    if (nomeLimpo.length < 3 || nomeLimpo.length > 120) {
      setErroNome('Informe o nome do negócio (entre 3 e 120 caracteres).')
      valido = false
    }

    const emailLimpo = email.trim().toLowerCase()
    if (!REGEX_EMAIL.test(emailLimpo) || emailLimpo.length > 160) {
      setErroEmail('Informe um e-mail válido.')
      valido = false
    }

    if (senha.length < 8) {
      setErroSenha('A senha deve ter pelo menos 8 caracteres.')
      valido = false
    }

    if (!aceitouTermos) {
      setErroTermos('Você precisa aceitar o termo de uso e a política de privacidade.')
      valido = false
    }

    if (!valido) return

    setEnviando(true)
    try {
      const resultado = await onEnviar?.({
        nomeNegocio: nomeLimpo,
        email: emailLimpo,
        senha,
        cupom: mostrarCupom ? cupom.trim() : '',
        aceitouTermos,
      })

      if (resultado?.nomeEmUso) {
        setErroNome(MENSAGEM_NOME_EM_USO)
        return
      }

      if (resultado?.erroGeral) {
        setErroGeral(resultado.erroGeral)
        return
      }

      setConfirmado(true)
    } catch {
      setErroGeral('Não foi possível concluir agora. Tente novamente em instantes.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section
      aria-labelledby="titulo-venha-fazer-parte"
      className="flex w-full max-w-[430px] flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6 lg:px-7 lg:py-6"
    >
      <header className="flex flex-col items-center gap-1.5 text-center">
        <Link href="/para-barbearias" className="w-fit lg:hidden">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt="BarberGold Gestão Inteligente"
            className="h-8 w-auto object-contain"
          />
        </Link>

        <h1
          id="titulo-venha-fazer-parte"
          className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl"
        >
          Venha fazer parte!
        </h1>

        <p className="text-xs leading-snug text-muted-foreground sm:text-sm">
          Cadastre seu negócio
        </p>
      </header>

      <form className="flex flex-col gap-3" onSubmit={aoSubmeter} noValidate>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="cadastro-negocio-nome"
            className="text-xs font-medium text-muted-foreground"
          >
            Nome do negócio
          </label>
          <div className="relative">
            <Store
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              id="cadastro-negocio-nome"
              name="nomeNegocio"
              type="text"
              value={nomeNegocio}
              onChange={(event) => {
                setNomeNegocio(event.target.value)
                if (erroNome) setErroNome('')
                if (confirmado) setConfirmado(false)
              }}
              autoComplete="organization"
              required
              minLength={3}
              maxLength={120}
              aria-invalid={Boolean(erroNome)}
              aria-describedby={erroNome ? 'erro-cadastro-negocio-nome' : undefined}
              className={`h-10 w-full rounded-xl border bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:ring-2 ${
                erroNome
                  ? 'border-destructive focus:border-destructive focus:ring-destructive/30'
                  : 'border-input focus:border-brand-gold/60 focus:ring-ring/30'
              }`}
            />
          </div>
          {erroNome ? (
            <p
              id="erro-cadastro-negocio-nome"
              role="alert"
              className="text-xs leading-snug text-destructive"
            >
              {erroNome}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="cadastro-negocio-email"
            className="text-xs font-medium text-muted-foreground"
          >
            E-mail
          </label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              id="cadastro-negocio-email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (erroEmail) setErroEmail('')
                if (confirmado) setConfirmado(false)
              }}
              autoComplete="email"
              required
              maxLength={160}
              aria-invalid={Boolean(erroEmail)}
              aria-describedby={erroEmail ? 'erro-cadastro-negocio-email' : undefined}
              className={`h-10 w-full rounded-xl border bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:ring-2 ${
                erroEmail
                  ? 'border-destructive focus:border-destructive focus:ring-destructive/30'
                  : 'border-input focus:border-brand-gold/60 focus:ring-ring/30'
              }`}
            />
          </div>
          {erroEmail ? (
            <p
              id="erro-cadastro-negocio-email"
              role="alert"
              className="text-xs leading-snug text-destructive"
            >
              {erroEmail}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="cadastro-negocio-senha"
            className="text-xs font-medium text-muted-foreground"
          >
            Digite a sua senha
          </label>
          <div className="relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              id="cadastro-negocio-senha"
              name="senha"
              type={mostrarSenha ? 'text' : 'password'}
              value={senha}
              onChange={(event) => {
                setSenha(event.target.value)
                if (erroSenha) setErroSenha('')
                if (confirmado) setConfirmado(false)
              }}
              autoComplete="new-password"
              required
              minLength={8}
              aria-invalid={Boolean(erroSenha)}
              aria-describedby={erroSenha ? 'erro-cadastro-negocio-senha' : undefined}
              className={`h-10 w-full rounded-xl border bg-surface-subtle pr-10 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:ring-2 ${
                erroSenha
                  ? 'border-destructive focus:border-destructive focus:ring-destructive/30'
                  : 'border-input focus:border-brand-gold/60 focus:ring-ring/30'
              }`}
            />
            <button
              type="button"
              onClick={() => setMostrarSenha((atual) => !atual)}
              aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-text-subtle transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {erroSenha ? (
            <p
              id="erro-cadastro-negocio-senha"
              role="alert"
              className="text-xs leading-snug text-destructive"
            >
              {erroSenha}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMostrarCupom((atual) => !atual)}
            aria-expanded={mostrarCupom}
            className="font-heading inline-flex items-center gap-1.5 font-semibold text-brand-gold transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm"
          >
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tenho cupom</span>
          </button>

          <Link
            href="/entrar"
            className="font-heading font-semibold text-muted-foreground transition hover:text-brand-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm"
          >
            Esqueceu a senha?
          </Link>
        </div>

        {mostrarCupom ? (
          <div className="flex flex-col gap-1">
            <label htmlFor="cadastro-negocio-cupom" className="sr-only">
              Código de cupom
            </label>
            <input
              id="cadastro-negocio-cupom"
              name="cupom"
              type="text"
              value={cupom}
              onChange={(event) => setCupom(event.target.value.toUpperCase())}
              placeholder="Digite o código do cupom"
              maxLength={40}
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle px-3 text-sm text-foreground uppercase placeholder:normal-case placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        ) : null}

        <div className="flex flex-col gap-1 rounded-2xl border border-border bg-surface-subtle p-3">
          <label
            htmlFor="cadastro-negocio-termos"
            className="flex cursor-pointer items-start gap-2 text-xs leading-snug text-muted-foreground"
          >
            <input
              id="cadastro-negocio-termos"
              name="aceitouTermos"
              type="checkbox"
              checked={aceitouTermos}
              onChange={(event) => {
                setAceitouTermos(event.target.checked)
                if (erroTermos) setErroTermos('')
              }}
              aria-invalid={Boolean(erroTermos)}
              aria-describedby={erroTermos ? 'erro-cadastro-negocio-termos' : undefined}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-input accent-brand-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            <span>
              Li e aceito o{' '}
              <Link
                href="/termos"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-gold underline underline-offset-2 hover:brightness-110"
              >
                termo de uso
              </Link>{' '}
              e a{' '}
              <Link
                href="/privacidade"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-gold underline underline-offset-2 hover:brightness-110"
              >
                política de privacidade
              </Link>
            </span>
          </label>
          {erroTermos ? (
            <p
              id="erro-cadastro-negocio-termos"
              role="alert"
              className="text-xs leading-snug text-destructive"
            >
              {erroTermos}
            </p>
          ) : null}
        </div>

        {erroGeral ? (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {erroGeral}
          </p>
        ) : null}

        {confirmado ? (
          <p
            role="status"
            className="rounded-xl border border-brand-gold/35 bg-surface-subtle px-3 py-2 text-center text-xs text-foreground"
          >
            Dados registrados! Período de 5 dias grátis em preparação — pagamento pausado nesta
            etapa.
          </p>
        ) : null}

        <div className="mt-1 flex flex-col gap-2.5">
          <button
            type="submit"
            disabled={enviando}
            className="font-heading inline-flex h-11 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition duration-200 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-60"
          >
            {enviando ? 'Enviando…' : 'Entrar'}
          </button>

          <button
            type="button"
            onClick={onVoltar}
            className="font-heading inline-flex h-11 w-full items-center justify-center rounded-full border border-border bg-surface-subtle px-6 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Voltar
          </button>
        </div>
      </form>
    </section>
  )
}
