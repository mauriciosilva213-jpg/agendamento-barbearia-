'use client'

import { Eye, EyeOff, Lock } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { redefinirSenhaComToken } from '@/app/acoes'

export function FormularioRedefinirSenha({ token }: { token: string }) {
  const router = useRouter()
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function aoEnviar(event: React.FormEvent) {
    event.preventDefault()
    if (enviando) return
    if (senha !== confirmacao) {
      setErro('A confirmação precisa ser igual à nova senha.')
      return
    }
    setEnviando(true)
    setErro('')
    try {
      const resultado = await redefinirSenhaComToken(token, senha)
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      router.push(`/entrar?email=${encodeURIComponent(resultado.valor.email)}&senhaRedefinida=1`)
    } catch {
      setErro('Não foi possível redefinir a senha agora. Tente novamente em instantes.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="flex w-full max-w-md flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-md shadow-black/15 sm:p-8" onSubmit={aoEnviar}>
      <div className="flex flex-col gap-2">
        <Link href="/para-barbearias" className="w-fit">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt="BarberGold Gestão Inteligente"
            className="h-9 w-auto object-contain"
          />
        </Link>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Criar nova senha
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A senha precisa ter 8 ou mais caracteres, 1 número e 1 símbolo. O link vale por 1 hora.
        </p>
      </div>

      <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
        <span>Nova senha</span>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle" aria-hidden="true" />
          <input
            type={mostrarSenha ? 'text' : 'password'}
            value={senha}
            onChange={(event) => {
              setSenha(event.target.value)
              if (erro) setErro('')
            }}
            autoComplete="new-password"
            required
            minLength={8}
            className="h-11 w-full rounded-xl border border-input bg-surface-subtle pr-11 pl-10 text-sm text-foreground outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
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
      </label>

      <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
        <span>Confirmar nova senha</span>
        <input
          type={mostrarSenha ? 'text' : 'password'}
          value={confirmacao}
          onChange={(event) => {
            setConfirmacao(event.target.value)
            if (erro) setErro('')
          }}
          autoComplete="new-password"
          required
          minLength={8}
          className="h-11 w-full rounded-xl border border-input bg-surface-subtle px-3.5 text-sm text-foreground outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
        />
      </label>

      {erro ? (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
          {erro}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={enviando}
        className="font-heading inline-flex h-11 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 disabled:opacity-60"
      >
        {enviando ? 'Salvando…' : 'Salvar nova senha'}
      </button>

      <Link href="/entrar" className="text-center text-xs font-semibold text-brand-gold hover:underline">
        Voltar para entrar
      </Link>
    </form>
  )
}
