'use client'

import { Eye, EyeOff, Info, Lock, Mail, Scissors } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { entrarAdminGlobal, solicitarRedefinicaoSenha } from '@/app/acoes'

interface OpcaoBarbearia {
  slug: string
  nome: string
}

export function FormularioEntrarAdmin({
  barbeariaInicialSlug,
  rotaCliente,
  emailInicial,
  emailRecemConfirmado = false,
  abrirRecuperacao = false,
  senhaRecemRedefinida = false,
}: {
  barbeariaInicialSlug?: string
  rotaCliente: string
  emailInicial?: string
  emailRecemConfirmado?: boolean
  abrirRecuperacao?: boolean
  senhaRecemRedefinida?: boolean
}) {
  const router = useRouter()
  const [email, setEmail] = useState(emailInicial ?? '')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [mostrarAjudaSenha, setMostrarAjudaSenha] = useState(abrirRecuperacao)
  const [emailRecuperacao, setEmailRecuperacao] = useState(emailInicial ?? '')
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false)
  const [avisoRecuperacao, setAvisoRecuperacao] = useState('')
  const [erroRecuperacao, setErroRecuperacao] = useState('')
  const [opcoesBarbearia, setOpcoesBarbearia] = useState<OpcaoBarbearia[] | null>(null)

  async function autenticar(barbeariaSlug?: string) {
    if (enviando) return
    setEnviando(true)
    setErro('')
    try {
      const resultado = await entrarAdminGlobal(
        email,
        senha,
        barbeariaSlug ?? barbeariaInicialSlug,
      )
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      if (resultado.valor.tipo === 'redirecionar') {
        router.push(resultado.valor.destino)
        router.refresh()
        return
      }
      setOpcoesBarbearia(resultado.valor.opcoes)
    } catch {
      setErro('Não foi possível validar seu acesso agora. Tente novamente em instantes.')
    } finally {
      setEnviando(false)
    }
  }

  async function pedirRedefinicao() {
    if (enviandoRecuperacao) return
    setEnviandoRecuperacao(true)
    setErroRecuperacao('')
    setAvisoRecuperacao('')
    try {
      const resultado = await solicitarRedefinicaoSenha(emailRecuperacao)
      if (!resultado.ok) {
        setErroRecuperacao(resultado.mensagem)
        return
      }
      setAvisoRecuperacao(resultado.valor.mensagem)
    } catch {
      setErroRecuperacao(
        'Não foi possível enviar o e-mail de redefinição agora. Tente novamente em instantes.',
      )
    } finally {
      setEnviandoRecuperacao(false)
    }
  }

  async function aoEnviar(event: React.FormEvent) {
    event.preventDefault()
    setOpcoesBarbearia(null)
    await autenticar()
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-6 rounded-3xl border border-border bg-card p-6 shadow-md shadow-black/15 sm:p-8">
      <div className="flex flex-col gap-2">
        <Link href="/para-barbearias" className="w-fit lg:hidden">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt="BarberGold Gestão Inteligente"
            className="h-9 w-auto object-contain"
          />
        </Link>
        <span className="font-heading w-fit rounded-full border border-brand-gold/30 bg-surface-subtle px-3 py-0.5 text-[11px] font-semibold tracking-wider text-brand-gold uppercase">
          Acesso de barbearias
        </span>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Entrar na sua barbearia
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Use o e-mail e a senha de administrador cadastrados para acessar o painel da sua
          barbearia.
        </p>
        {senhaRecemRedefinida ? (
          <p
            role="status"
            className="rounded-xl border border-brand-gold/35 bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-foreground"
          >
            Senha redefinida. Entre com a nova senha para abrir o painel.
          </p>
        ) : null}
        {emailRecemConfirmado ? (
          <p
            role="status"
            className="rounded-xl border border-brand-gold/35 bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-foreground"
          >
            E-mail confirmado com sucesso. Entre com suas credenciais para abrir o painel.
          </p>
        ) : null}
      </div>

      <form className="flex flex-col gap-4" onSubmit={aoEnviar}>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
          <span>E-mail</span>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (erro) setErro('')
                if (opcoesBarbearia) setOpcoesBarbearia(null)
              }}
              placeholder="seu@email.com"
              autoComplete="username"
              required
              className="h-11 w-full rounded-xl border border-input bg-surface-subtle pr-3.5 pl-10 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="entrar-senha" className="text-xs font-medium text-muted-foreground">
              Senha
            </label>
            <button
              type="button"
              onClick={() => {
                setEmailRecuperacao((atual) => atual || email)
                setMostrarAjudaSenha((atual) => !atual)
                setErroRecuperacao('')
              }}
              aria-expanded={mostrarAjudaSenha}
              className="font-heading text-xs font-medium text-brand-gold transition hover:underline"
            >
              Esqueci a senha
            </button>
          </div>

          <div className="relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              id="entrar-senha"
              type={mostrarSenha ? 'text' : 'password'}
              value={senha}
              onChange={(event) => {
                setSenha(event.target.value)
                if (erro) setErro('')
                if (opcoesBarbearia) setOpcoesBarbearia(null)
              }}
              placeholder="Digite sua senha"
              autoComplete="current-password"
              required
              className="h-11 w-full rounded-xl border border-input bg-surface-subtle pr-11 pl-10 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
            <button
              type="button"
              onClick={() => setMostrarSenha((visivel) => !visivel)}
              aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-text-subtle transition hover:bg-surface-elevated hover:text-foreground"
            >
              {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mostrarAjudaSenha ? (
          <div className="flex flex-col gap-3 rounded-xl border border-brand-gold/25 bg-surface-subtle p-3.5">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" />
              <p>
                Enviaremos um link para criar uma nova senha. Ele vale por 1 hora e só funciona
                para um e-mail que já acessa o painel.
              </p>
            </div>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
              <span>E-mail da conta</span>
              <input
                type="email"
                value={emailRecuperacao}
                onChange={(event) => {
                  setEmailRecuperacao(event.target.value)
                  if (erroRecuperacao) setErroRecuperacao('')
                  if (avisoRecuperacao) setAvisoRecuperacao('')
                }}
                autoComplete="email"
                className="h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
              />
            </label>
            {erroRecuperacao ? (
              <p role="alert" className="text-xs text-destructive">
                {erroRecuperacao}
              </p>
            ) : null}
            {avisoRecuperacao ? (
              <p role="status" className="text-xs leading-relaxed text-foreground">
                {avisoRecuperacao}
              </p>
            ) : null}
            <button
              type="button"
              disabled={enviandoRecuperacao}
              onClick={() => void pedirRedefinicao()}
              className="font-heading inline-flex h-10 items-center justify-center rounded-full border border-brand-gold/40 px-4 text-xs font-bold tracking-wide text-brand-gold uppercase transition hover:bg-brand-gold/10 disabled:opacity-60"
            >
              {enviandoRecuperacao ? 'Enviando…' : 'Enviar link'}
            </button>
          </div>
        ) : null}

        {erro ? (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
          >
            {erro}
          </p>
        ) : null}

        {opcoesBarbearia && opcoesBarbearia.length > 1 ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-brand-gold/25 bg-surface-subtle p-4">
            <p className="font-heading text-xs font-semibold text-foreground">
              Selecione a barbearia que deseja acessar:
            </p>
            <div className="flex flex-col gap-2">
              {opcoesBarbearia.map((opcao) => (
                <button
                  key={opcao.slug}
                  type="button"
                  disabled={enviando}
                  onClick={() => void autenticar(opcao.slug)}
                  className="font-heading flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-left text-sm font-medium text-foreground transition hover:border-brand-gold/40 hover:bg-surface-elevated disabled:opacity-60"
                >
                  <span>{opcao.nome}</span>
                  <span className="text-xs text-brand-gold">Acessar</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={enviando}
          className="font-heading mt-1 inline-flex h-11 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition duration-200 hover:brightness-105 disabled:opacity-60"
        >
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      <div className="flex flex-col gap-3 border-t border-border pt-5 text-center text-xs text-muted-foreground">
        <p>
          Ainda não tem conta?{' '}
          <Link
            href="/cadastro"
            className="font-heading font-semibold text-brand-gold transition hover:underline"
          >
            Cadastre-se
          </Link>
        </p>

        <div className="rounded-2xl border border-border bg-surface-subtle p-3.5">
          <p className="text-xs text-muted-foreground">Deseja agendar algum serviço?</p>
          <Link
            href={rotaCliente}
            className="font-heading mt-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground transition hover:text-brand-gold"
          >
            <Scissors className="h-3.5 w-3.5 text-brand-gold" />
            <span>Entrar como Cliente</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
