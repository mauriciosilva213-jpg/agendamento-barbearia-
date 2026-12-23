import type { Metadata } from 'next'
import Link from 'next/link'

import { registrarDescadastroPorTokenServico } from '@/services/comunicados'

export const metadata: Metadata = {
  title: 'Descadastro | BarberGold',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function PaginaDescadastro({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  const resultado = token
    ? await registrarDescadastroPorTokenServico(token).catch(() => null)
    : null

  const sucesso = Boolean(resultado?.ok)

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <section className="flex w-full max-w-md flex-col gap-4 rounded-3xl border border-border bg-card p-6 text-center shadow-md shadow-black/15 sm:p-8">
        <h1 className="font-heading text-xl font-bold tracking-tight">
          {sucesso ? 'Pronto, você não receberá mais estes comunicados' : 'Não foi possível concluir'}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {sucesso
            ? 'Registramos seu pedido. Se você tiver uma conta ou uma barbearia na BarberGold, mensagens de atendimento e de conta continuam normalmente.'
            : 'Este link de descadastro é inválido ou está incompleto. Se preferir, responda a última mensagem com SAIR ou fale com a nossa equipe.'}
        </p>
        <Link
          href="/para-barbearias"
          className="font-heading mt-2 inline-flex h-10 items-center justify-center rounded-full border border-border bg-surface-subtle px-5 text-sm font-semibold text-foreground transition hover:border-brand-gold/35"
        >
          Voltar ao site
        </Link>
      </section>
    </main>
  )
}
