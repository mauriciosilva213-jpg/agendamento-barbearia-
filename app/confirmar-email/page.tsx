import type { Metadata } from 'next'
import Link from 'next/link'
import { MailWarning } from 'lucide-react'

import { confirmarEmailCadastroPorToken } from '@/app/acoes'
import { CardEmailConfirmado } from '@/components/card-email-confirmado'

export const metadata: Metadata = {
  title: 'Confirmar e-mail | BarberGold',
  description: 'Validação do link de confirmação de e-mail do cadastro BarberGold.',
}

type Props = {
  searchParams: Promise<{ token?: string }>
}

export default async function PaginaConfirmarEmail({ searchParams }: Props) {
  const params = await searchParams
  const token = params.token?.trim() ?? ''

  if (!token) {
    return (
      <LayoutCadastro>
        <CardErro
          titulo="Link incompleto"
          mensagem="Abra o link completo enviado por e-mail ou solicite um novo envio na tela de cadastro."
        />
      </LayoutCadastro>
    )
  }

  const resultado = await confirmarEmailCadastroPorToken(token)

  if (!resultado.ok) {
    return (
      <LayoutCadastro>
        <CardErro titulo="Não foi possível confirmar" mensagem={resultado.mensagem} />
      </LayoutCadastro>
    )
  }

  return (
    <LayoutCadastro>
      <CardEmailConfirmado solicitacao={resultado.valor} />
    </LayoutCadastro>
  )
}

function LayoutCadastro({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between border-r border-border bg-surface-subtle p-8 lg:flex xl:p-10">
        <img
          src="/brand/login-barbergold.jpg"
          alt="Profissional de barbearia apresentando a agenda BarberGold no tablet e no celular"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/85 via-background/35 to-background/90"
        />

        <div className="relative z-10">
          <Link href="/para-barbearias" className="inline-flex items-center">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt="BarberGold Gestão Inteligente"
              className="h-10 w-auto object-contain drop-shadow"
            />
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-2">
          <h2 className="font-heading text-xl font-bold tracking-tight text-foreground xl:text-2xl">
            Seu e-mail é a chave do painel.
          </h2>
          <p className="text-xs leading-relaxed text-foreground/85 xl:text-sm">
            Depois da confirmação, você monta a agenda da barbearia passo a passo no ambiente
            BarberGold.
          </p>
          <p className="pt-1 text-[11px] text-brand-gold/90">BarberGold · Gestão Inteligente</p>
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-6 sm:px-6 lg:px-8 lg:py-4">
        {children}
      </main>
    </div>
  )
}

function CardErro({ titulo, mensagem }: { titulo: string; mensagem: string }) {
  return (
    <section className="flex w-full max-w-[430px] flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6">
      <Link href="/para-barbearias" className="w-fit lg:hidden">
        <img
          src="/brand/barbergold-logo-horizontal.png"
          alt="BarberGold Gestão Inteligente"
          className="h-8 w-auto object-contain"
        />
      </Link>

      <div className="flex items-start gap-3">
        <MailWarning className="mt-0.5 h-6 w-6 shrink-0 text-destructive" aria-hidden="true" />
        <div className="flex flex-col gap-1.5">
          <h1 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {titulo}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{mensagem}</p>
        </div>
      </div>

      <Link
        href="/cadastro"
        className="font-heading inline-flex h-11 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        Voltar ao cadastro
      </Link>
    </section>
  )
}
