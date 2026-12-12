'use client'

import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Scissors,
  Store,
  Tag,
  User,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import {
  solicitarCadastroBarbearia,
  atualizarEmailSolicitacaoCadastro,
} from '@/app/acoes'
import { CardConfirmacaoEmail } from '@/components/card-confirmacao-email'
import { ROTA_CLIENTE_DEMO } from '@/constants/barbearia'
import type { SolicitacaoCadastro } from '@/models/tipos'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const CLASSE_CAMPO =
  'h-9.5 w-full rounded-xl border bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:ring-2'

function classeCampo(temErro: boolean): string {
  return `${CLASSE_CAMPO} ${
    temErro
      ? 'border-destructive focus:border-destructive focus:ring-destructive/30'
      : 'border-input focus:border-brand-gold/60 focus:ring-ring/30'
  }`
}

function formatarCelularInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 11)
  if (digitos.length <= 2) return digitos
  if (digitos.length <= 6) return `${digitos.slice(0, 2)} ${digitos.slice(2)}`
  if (digitos.length <= 10) {
    return `${digitos.slice(0, 2)} ${digitos.slice(2, 6)} ${digitos.slice(6)}`
  }
  return `${digitos.slice(0, 2)} ${digitos.slice(2, 7)} ${digitos.slice(7)}`
}

function formatarCpfCnpjInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 14)
  if (digitos.length <= 11) {
    if (digitos.length <= 3) return digitos
    if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`
    if (digitos.length <= 9) return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`
  }
  if (digitos.length <= 12) return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8)}`
  return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8, 12)}-${digitos.slice(12)}`
}

function RequisitoSenha({ ok, rotulo }: { ok: boolean; rotulo: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 ${ok ? 'text-emerald-400' : 'text-foreground/55'}`}
    >
      {ok ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>
        <span className="sr-only">{ok ? 'Atendido: ' : 'Pendente: '}</span>
        {rotulo}
      </span>
    </span>
  )
}

export function FormularioCadastroBarbearia() {
  const [nomeResponsavel, setNomeResponsavel] = useState('')
  const [telefone, setTelefone] = useState('')
  const [cpfCnpj, setCpfCnpj] = useState('')
  const [email, setEmail] = useState('')
  // A senha é validada no formulário; ainda não existe coluna no banco para guardá-la.
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [mostrarCupom, setMostrarCupom] = useState(false)
  const [cupom, setCupom] = useState('')
  const [aceitouTermos, setAceitouTermos] = useState(false)

  const [erroResponsavel, setErroResponsavel] = useState('')
  const [erroTelefone, setErroTelefone] = useState('')
  const [erroCpfCnpj, setErroCpfCnpj] = useState('')
  const [erroEmail, setErroEmail] = useState('')
  const [erroSenha, setErroSenha] = useState('')
  const [erroTermos, setErroTermos] = useState('')
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [solicitacaoCriada, setSolicitacaoCriada] = useState<SolicitacaoCadastro | null>(null)
  const [solicitacaoIdEdicaoEmail, setSolicitacaoIdEdicaoEmail] = useState<string | null>(null)
  const router = useRouter()

  const senhaCom8 = senha.length >= 8
  const senhaComNumero = /\d/.test(senha)
  const senhaComSimbolo = /[^A-Za-z0-9]/.test(senha)

  async function aoEnviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (enviando) return

    const respLimpo = nomeResponsavel.trim()
    const cpfCnpjDigitos = apenasDigitos(cpfCnpj)
    const negocioInterno = `negocio-${cpfCnpjDigitos}`
    const emailLimpo = email.trim().toLowerCase()

    const editandoEmail = Boolean(solicitacaoIdEdicaoEmail)
    const novoErroResp = editandoEmail
      ? ''
      : respLimpo.length < 3 || respLimpo.length > 120
        ? 'Informe seu nome (entre 3 e 120 caracteres).'
        : ''
    const novoErroTel = editandoEmail
      ? ''
      : !telefoneValido(telefone)
        ? 'Informe um celular válido com DDD (10 ou 11 dígitos).'
        : ''
    const novoErroCpfCnpj = editandoEmail
      ? ''
      : cpfCnpjDigitos.length === 11 || cpfCnpjDigitos.length === 14
        ? ''
        : 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.'
    const novoErroEmail =
      !REGEX_EMAIL.test(emailLimpo) || emailLimpo.length > 160 ? 'Informe um e-mail válido.' : ''
    const temNumero = /\d/.test(senha)
    const temSimbolo = /[^A-Za-z0-9]/.test(senha)
    const novoErroSenha = editandoEmail
      ? ''
      : senha.length < 8 || !temNumero || !temSimbolo
        ? 'A senha deve ter 8 ou mais caracteres, 1 número e 1 símbolo.'
        : ''
    const novoErroTermos = editandoEmail
      ? ''
      : aceitouTermos
        ? ''
        : 'Você precisa aceitar o termo de uso e a política de privacidade.'

    setErroResponsavel(novoErroResp)
    setErroTelefone(novoErroTel)
    setErroCpfCnpj(novoErroCpfCnpj)
    setErroEmail(novoErroEmail)
    setErroSenha(novoErroSenha)
    setErroTermos(novoErroTermos)
    setErroGeral('')

    if (
      novoErroResp ||
      novoErroTel ||
      novoErroCpfCnpj ||
      novoErroEmail ||
      novoErroSenha ||
      novoErroTermos
    ) {
      return
    }

    setEnviando(true)
    try {
      if (solicitacaoIdEdicaoEmail) {
        const resultado = await atualizarEmailSolicitacaoCadastro(
          solicitacaoIdEdicaoEmail,
          emailLimpo,
        )
        if (!resultado.ok) {
          setErroGeral(resultado.mensagem)
          return
        }
        setSolicitacaoIdEdicaoEmail(null)
        setSolicitacaoCriada(resultado.valor)
        return
      }

      const resultado = await solicitarCadastroBarbearia({
        nomeResponsavel: respLimpo,
        telefone,
        cpfCnpj: cpfCnpjDigitos,
        email: emailLimpo,
        senha,
        nomeNegocio: negocioInterno,
        cupomInformado: mostrarCupom ? cupom.trim() : '',
        cienciaTermos: aceitouTermos,
      })

      if (!resultado.ok) {
        setErroGeral(resultado.mensagem)
        return
      }

      setSolicitacaoCriada(resultado.valor)
    } catch {
      setErroGeral('Não foi possível registrar sua solicitação agora. Tente novamente em instantes.')
    } finally {
      setEnviando(false)
    }
  }

  if (solicitacaoCriada) {
    return (
      <CardConfirmacaoEmail
        solicitacao={solicitacaoCriada}
        onTrocarEmail={() => {
          setEmail(solicitacaoCriada.email)
          setSolicitacaoIdEdicaoEmail(solicitacaoCriada.id)
          setSolicitacaoCriada(null)
          setErroGeral('')
          setErroEmail('')
        }}
        onSair={() => {
          setSolicitacaoCriada(null)
          setSolicitacaoIdEdicaoEmail(null)
          router.push('/para-barbearias')
        }}
      />
    )
  }

  return (
    <section
      aria-labelledby="titulo-venha-fazer-parte"
      className="flex w-full max-w-[430px] flex-col gap-3.5 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6 lg:px-7 lg:py-5"
    >
      <header className="flex flex-col items-center gap-1 text-center">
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
          {solicitacaoIdEdicaoEmail ? 'Corrija o e-mail do cadastro' : 'Cadastre seu negócio'}
        </p>
        <p className="text-[11px] leading-snug text-muted-foreground">
          {solicitacaoIdEdicaoEmail
            ? 'Enviaremos um novo link de confirmação para o endereço atualizado.'
            : '✨ Vamos elevar o nível! ✨'}
        </p>
      </header>

      <form className="flex flex-col gap-2.5" onSubmit={aoEnviar} noValidate>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="cadastro-seu-nome"
            className="text-[11px] font-medium text-muted-foreground"
          >
            Seu nome
          </label>
          <div className="relative">
            <User
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              id="cadastro-seu-nome"
              name="nomeResponsavel"
              type="text"
              value={nomeResponsavel}
              onChange={(event) => {
                setNomeResponsavel(event.target.value)
                if (erroResponsavel) setErroResponsavel('')
              }}
              placeholder="Ex.: Carlos Eduardo Silva"
              autoComplete="name"
              maxLength={120}
              aria-invalid={Boolean(erroResponsavel)}
              aria-describedby={erroResponsavel ? 'erro-cadastro-seu-nome' : undefined}
              className={classeCampo(Boolean(erroResponsavel))}
            />
          </div>
          {erroResponsavel ? (
            <p id="erro-cadastro-seu-nome" role="alert" className="text-xs leading-snug text-destructive">
              {erroResponsavel}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="cadastro-celular"
            className="text-[11px] font-medium text-muted-foreground"
          >
            WhatsApp
          </label>
          <div
            className={`flex h-9.5 w-full items-center overflow-hidden rounded-xl border bg-surface-subtle transition focus-within:ring-2 ${
              erroTelefone
                ? 'border-destructive focus-within:border-destructive focus-within:ring-destructive/30'
                : 'border-input focus-within:border-brand-gold/60 focus-within:ring-ring/30'
            }`}
          >
            <div
              aria-hidden="true"
              title="Brasil (+55)"
              className="flex h-full shrink-0 items-center gap-1.5 border-r border-input px-2.5"
            >
              <svg
                viewBox="0 0 24 16"
                className="h-3.5 w-5 rounded-[2px]"
                role="img"
                aria-label="Bandeira do Brasil"
              >
                <rect width="24" height="16" fill="#009B3A" />
                <polygon points="12,2 21,8 12,14 3,8" fill="#FFDF00" />
                <circle cx="12" cy="8" r="3.4" fill="#002776" />
                <path
                  d="M9 7.6c2-.7 4.2-.5 6 .5"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span className="select-none pl-2.5 text-sm font-medium text-muted-foreground">+55</span>
            <input
              id="cadastro-celular"
              name="telefone"
              type="tel"
              inputMode="tel"
              value={telefone}
              onChange={(event) => {
                setTelefone(formatarCelularInput(event.target.value))
                if (erroTelefone) setErroTelefone('')
              }}
              placeholder="24 99999 9999"
              autoComplete="tel-national"
              aria-invalid={Boolean(erroTelefone)}
              aria-describedby={erroTelefone ? 'erro-cadastro-celular' : undefined}
              className="h-full w-full bg-transparent pr-3 pl-1.5 text-sm text-foreground placeholder:text-text-subtle outline-none"
            />
          </div>
          <p className="text-[11px] leading-snug text-text-subtle">
            Você vai usar este número para entrar no painel.
          </p>
          {erroTelefone ? (
            <p id="erro-cadastro-celular" role="alert" className="text-xs leading-snug text-destructive">
              {erroTelefone}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="cadastro-negocio-email"
            className="text-[11px] font-medium text-muted-foreground"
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
              }}
              autoComplete="email"
              maxLength={160}
              aria-invalid={Boolean(erroEmail)}
              aria-describedby={erroEmail ? 'erro-cadastro-negocio-email' : undefined}
              className={classeCampo(Boolean(erroEmail))}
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
            htmlFor="cadastro-cpf-cnpj"
            className="text-[11px] font-medium text-muted-foreground"
          >
            CPF ou CNPJ
          </label>
          <div className="relative">
            <Store
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              id="cadastro-cpf-cnpj"
              name="cpfCnpj"
              type="text"
              inputMode="numeric"
              value={cpfCnpj}
              onChange={(event) => {
                setCpfCnpj(formatarCpfCnpjInput(event.target.value))
                if (erroCpfCnpj) setErroCpfCnpj('')
              }}
              placeholder="000.000.000-00 ou 00.000.000/0000-00"
              autoComplete="off"
              maxLength={18}
              aria-invalid={Boolean(erroCpfCnpj)}
              aria-describedby={erroCpfCnpj ? 'erro-cadastro-cpf-cnpj' : undefined}
              className={classeCampo(Boolean(erroCpfCnpj))}
            />
          </div>
          {erroCpfCnpj ? (
            <p id="erro-cadastro-cpf-cnpj" role="alert" className="text-xs leading-snug text-destructive">
              {erroCpfCnpj}
            </p>
          ) : (
            <p className="text-[11px] leading-snug text-text-subtle">
              Usado na cobrança e na nota fiscal quando você assinar.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="cadastro-negocio-senha"
            className="text-[11px] font-medium text-muted-foreground"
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
              }}
              autoComplete="new-password"
              aria-invalid={Boolean(erroSenha)}
              aria-describedby={erroSenha ? 'erro-cadastro-negocio-senha' : undefined}
              className={`${classeCampo(Boolean(erroSenha))} pr-10`}
            />
            <button
              type="button"
              onClick={() => setMostrarSenha((atual) => !atual)}
              aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-text-subtle transition hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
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
          <div
            className="mt-1 rounded-xl border border-brand-gold/20 bg-brand-gold/8 px-3 py-2 text-[11px] leading-snug text-foreground/90"
            aria-live="polite"
          >
            <p className="font-medium text-foreground">Sua senha precisa ter:</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <RequisitoSenha ok={senhaCom8} rotulo="8 ou mais caracteres" />
              <RequisitoSenha ok={senhaComNumero} rotulo="1 numero" />
              <RequisitoSenha ok={senhaComSimbolo} rotulo="1 simbolo (ex.: ! @ #)" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMostrarCupom((atual) => !atual)}
            aria-expanded={mostrarCupom}
            className="font-heading inline-flex items-center gap-1.5 rounded-sm font-semibold text-brand-gold transition hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tenho cupom</span>
          </button>

          <Link
            href="/entrar?recuperar=1"
            className="font-heading rounded-sm font-semibold text-muted-foreground transition hover:text-brand-gold hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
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
            <p className="text-[11px] leading-snug text-text-subtle">
              Registrado apenas para análise; nenhum desconto é aplicado automaticamente.
            </p>
          </div>
        ) : null}

        <div className="flex flex-col gap-1 rounded-2xl border border-border bg-surface-subtle p-2.5">
          <label
            htmlFor="cadastro-negocio-termos"
            className="flex cursor-pointer items-start gap-2 text-[11px] leading-snug text-muted-foreground"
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
              className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-input accent-brand-gold focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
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

        <button
          type="submit"
          disabled={enviando}
          className="font-heading mt-0.5 inline-flex h-10 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition duration-200 hover:brightness-105 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none disabled:opacity-60"
        >
          {enviando ? (
            solicitacaoIdEdicaoEmail ? 'Atualizando e-mail…' : 'Enviando solicitação…'
          ) : (
            <>
              <span>{solicitacaoIdEdicaoEmail ? 'Atualizar e-mail' : 'Criar conta grátis'}</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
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
    </section>
  )
}
