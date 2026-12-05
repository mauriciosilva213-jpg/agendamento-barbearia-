'use client'

import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'

import { entrarPainelAposConfirmacaoEmail } from '@/app/acoes'
import type { SolicitacaoCadastro } from '@/models/tipos'

type Props = {
  solicitacao: SolicitacaoCadastro
}

export function CardEmailConfirmado({ solicitacao }: Props) {
  const router = useRouter()
  const statusId = useId()
  const [entrando, setEntrando] = useState(false)
  const [erro, setErro] = useState('')

  async function aoEntrarNoPainel() {
    if (entrando) return
    setEntrando(true)
    setErro('')
    try {
      const resultado = await entrarPainelAposConfirmacaoEmail(solicitacao.id)
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      router.push(resultado.valor.destino)
      router.refresh()
    } catch {
      setErro('Não foi possível abrir o painel agora. Tente novamente em instantes.')
    } finally {
      setEntrando(false)
    }
  }

  return (
    <section
      aria-labelledby="titulo-email-confirmado"
      className="flex w-full max-w-[430px] flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6 lg:px-7 lg:py-6"
    >
      <header className="flex flex-col items-center gap-3 text-center">
        <Link href="/para-barbearias" className="w-fit lg:hidden">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt="BarberGold Gestão Inteligente"
            className="h-8 w-auto object-contain"
          />
        </Link>

        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-brand-gold/35 bg-surface-subtle text-brand-gold">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>

        <div className="flex flex-col gap-1.5">
          <h1
            id="titulo-email-confirmado"
            className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            E-mail confirmado
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Pronto. Agora é montar sua agenda, passo a passo.
          </p>
        </div>
      </header>

      {erro ? (
        <p
          id={statusId}
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {erro}
        </p>
      ) : (
        <p id={statusId} className="sr-only" role="status" aria-live="polite">
          {entrando ? 'Abrindo o painel…' : ''}
        </p>
      )}

      <button
        type="button"
        onClick={aoEntrarNoPainel}
        disabled={entrando}
        aria-busy={entrando}
        aria-describedby={erro ? statusId : undefined}
        className="font-heading inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {entrando ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Abrindo painel…</span>
          </>
        ) : (
          <>
            <span>Entrar no painel</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>
    </section>
  )
}
