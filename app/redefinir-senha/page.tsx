import type { Metadata } from 'next'
import Link from 'next/link'

import { FormularioRedefinirSenha } from '@/components/formulario-redefinir-senha'

export const metadata: Metadata = {
  title: 'Redefinir senha | BarberGold Gestão Inteligente',
  description: 'Crie uma nova senha para o painel da sua barbearia na BarberGold.',
}

export default async function PaginaRedefinirSenha({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const params = await searchParams
  const token = params.token?.trim() ?? ''

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      {token ? (
        <FormularioRedefinirSenha token={token} />
      ) : (
        <div className="flex w-full max-w-md flex-col gap-3 rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground shadow-md shadow-black/15 sm:p-8">
          <h1 className="font-heading text-2xl font-bold text-foreground">Link incompleto</h1>
          <p>Abra o link completo enviado por e-mail ou peça outro em Esqueci a senha.</p>
          <Link href="/entrar?recuperar=1" className="font-semibold text-brand-gold hover:underline">
            Ir para Esqueci a senha
          </Link>
        </div>
      )}
    </main>
  )
}
