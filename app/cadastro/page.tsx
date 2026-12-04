import type { Metadata } from 'next'
import Link from 'next/link'

import { FormularioCadastroBarbearia } from '@/components/cadastro-barbearia'

export const metadata: Metadata = {
  title: 'Cadastro de Barbearias | BarberGold Gestão Inteligente',
  description:
    'Solicite o cadastro da sua barbearia na plataforma BarberGold. Aprovação controlada e ambiente isolado.',
}

export default function PaginaCadastro() {
  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-2">
      {/* Painel esquerdo institucional BarberGold em tela cheia */}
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
            Comece com aprovação controlada e ambiente isolado.
          </h2>
          <p className="text-xs leading-relaxed text-foreground/85 xl:text-sm">
            Cada solicitação passa pela validação da equipe BarberGold e só é liberada após a
            confirmação do pagamento pelo administrador da plataforma.
          </p>
          <p className="pt-1 text-[11px] text-brand-gold/90">BarberGold · Gestão Inteligente</p>
        </div>
      </aside>

      {/* Painel direito com formulário compacto de solicitação de cadastro */}
      <main className="flex items-center justify-center px-4 py-6 sm:px-6 lg:px-8 lg:py-4">
        <FormularioCadastroBarbearia />
      </main>
    </div>
  )
}
