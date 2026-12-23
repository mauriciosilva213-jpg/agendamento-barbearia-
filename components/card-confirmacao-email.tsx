'use client'

import { ExternalLink, Loader2, Mail, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { useId, useState } from 'react'

import { reenviarEmailConfirmacaoCadastro } from '@/app/acoes'
import { useIdioma } from '@/components/provedor-idioma'
import type { SolicitacaoCadastro } from '@/models/tipos'

const URL_GMAIL = 'https://mail.google.com/mail/u/0/#inbox'

type Props = {
  solicitacao: SolicitacaoCadastro
  onTrocarEmail: () => void
  onSair: () => void
}

export function CardConfirmacaoEmail({ solicitacao, onTrocarEmail, onSair }: Props) {
  const { auth } = useIdioma()
  const t = auth.confirmarEmail
  const comum = auth.comum
  const statusId = useId()
  const [reenviando, setReenviando] = useState(false)
  const [status, setStatus] = useState<{ tipo: 'sucesso' | 'erro' | 'info'; texto: string } | null>(
    null,
  )

  async function aoReenviar() {
    if (reenviando) return
    setReenviando(true)
    setStatus({ tipo: 'info', texto: t.enviandoLink })
    try {
      const resultado = await reenviarEmailConfirmacaoCadastro(solicitacao.id)
      if (!resultado.ok) {
        setStatus({ tipo: 'erro', texto: resultado.mensagem })
        return
      }
      setStatus({
        tipo: 'sucesso',
        texto: t.novoLinkEnviado.replace('{email}', resultado.valor.email),
      })
    } catch {
      setStatus({
        tipo: 'erro',
        texto: t.erroReenviar,
      })
    } finally {
      setReenviando(false)
    }
  }

  return (
    <section
      aria-labelledby="titulo-confirme-email"
      className="flex w-full max-w-[430px] flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6 lg:px-7 lg:py-6"
    >
      <header className="flex flex-col items-center gap-3 text-center">
        <Link href="/para-barbearias" className="w-fit lg:hidden">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt={comum.altLogo}
            className="h-8 w-auto object-contain"
          />
        </Link>

        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-brand-gold/35 bg-surface-subtle text-brand-gold">
          <Mail className="h-5 w-5" aria-hidden="true" />
        </span>

        <div className="flex flex-col gap-1.5">
          <h1
            id="titulo-confirme-email"
            className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            {t.titulo}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t.descricaoAntes}{' '}
            <span className="font-medium break-all text-foreground">{solicitacao.email}</span>
            {t.descricaoDepois}
          </p>
        </div>
      </header>

      <div className="flex flex-col gap-2.5">
        <a
          href={URL_GMAIL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-heading inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <span>{t.abrirGmail}</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={aoReenviar}
          disabled={reenviando}
          aria-busy={reenviando}
          className="font-heading inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-surface-subtle px-6 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {reenviando ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{reenviando ? t.reenviando : t.reenviar}</span>
        </button>

        <button
          type="button"
          onClick={onTrocarEmail}
          className="mx-auto w-fit text-sm font-medium text-brand-gold underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40"
        >
          {t.trocarEmail}
        </button>
      </div>

      <div
        id={statusId}
        role="status"
        aria-live="polite"
        className={
          status
            ? `rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                status.tipo === 'erro'
                  ? 'border-destructive/40 bg-destructive/10 text-destructive'
                  : status.tipo === 'sucesso'
                    ? 'border-brand-gold/35 bg-surface-subtle text-foreground'
                    : 'border-border bg-surface-subtle text-muted-foreground'
              }`
            : 'sr-only'
        }
      >
        {status?.texto ?? ''}
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface-subtle p-4 text-xs leading-relaxed text-muted-foreground">
        <p>{t.dicaSpam}</p>
      </div>

      <div className="flex items-center justify-center border-t border-border pt-3 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={onSair}
          className="font-medium text-brand-gold underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40"
        >
          {t.sair}
        </button>
      </div>
    </section>
  )
}