import type { Metadata } from 'next'
import Link from 'next/link'
import { Check, Sparkles } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Planos | BarberGold Gestão Inteligente',
  description:
    'Escolha o pacote ideal para continuar usando a BarberGold após os 5 dias de utilização grátis.',
}

type Plano = {
  id: string
  nome: string
  preco: string
  publico: string
  destaque?: boolean
  beneficios: string[]
}

const PLANOS: Plano[] = [
  {
    id: 'Gold Start',
    nome: 'Gold Start',
    preco: 'R$ 49,90',
    publico: 'Pequenas barbearias e negócios iniciantes',
    beneficios: [
      'Agendamento online 24h com link exclusivo',
      'Gestão de serviços, horários e expediente',
      'Painel administrativo simplificado',
    ],
  },
  {
    id: 'Gold Pro',
    nome: 'Gold Pro',
    preco: 'R$ 89,90',
    publico: 'Negócios em crescimento',
    destaque: true,
    beneficios: [
      'Tudo do Gold Start',
      'Múltiplos profissionais e agendas independentes',
      'Personalização com a identidade da sua marca',
    ],
  },
  {
    id: 'Gold Premium',
    nome: 'Gold Premium',
    preco: 'R$ 149,90',
    publico: 'Operações completas e alto volume',
    beneficios: [
      'Tudo do Gold Pro',
      'Atendimento prioritário e acompanhamento dedicado',
      'Estrutura preparada para alto fluxo de agendamentos',
    ],
  },
]

export default function PaginaPlanos() {
  return (
    <main className="min-h-dvh bg-background px-4 py-10 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-col items-center gap-3 text-center">
          <Link href="/para-barbearias" className="w-fit">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt="BarberGold Gestão Inteligente"
              className="h-9 w-auto object-contain"
            />
          </Link>

          <span className="font-heading inline-flex items-center gap-1.5 rounded-full border border-brand-gold/35 bg-surface-subtle px-3 py-1 text-[11px] font-semibold tracking-wider text-brand-gold uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Após 5 dias de teste grátis
          </span>

          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            Escolha o pacote ideal para o seu negócio
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Use a plataforma gratuitamente por 5 dias. Depois do período de avaliação, escolha o
            plano que melhor acompanha a rotina do seu estabelecimento.
          </p>
        </header>

        <section
          aria-label="Pacotes disponíveis"
          className="grid gap-5 md:grid-cols-3"
        >
          {PLANOS.map((plano) => (
            <div
              key={plano.id}
              className={`flex flex-col justify-between gap-6 rounded-3xl border bg-card p-6 shadow-md shadow-black/15 ${
                plano.destaque
                  ? 'border-brand-gold/60 ring-1 ring-brand-gold/30'
                  : 'border-border'
              }`}
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-xl font-bold text-foreground">{plano.nome}</h2>
                  {plano.destaque ? (
                    <span className="font-heading rounded-full border border-brand-gold/40 bg-brand-gold/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-brand-gold uppercase">
                      Sugestão
                    </span>
                  ) : null}
                </div>

                <p className="text-xs text-muted-foreground">{plano.publico}</p>

                <div className="flex items-baseline gap-1">
                  <span className="font-heading text-3xl font-extrabold text-foreground">
                    {plano.preco}
                  </span>
                  <span className="text-xs text-muted-foreground">/mês</span>
                </div>

                <ul className="flex flex-col gap-2.5 pt-2 text-xs text-muted-foreground">
                  {plano.beneficios.map((beneficio) => (
                    <li key={beneficio} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-gold" />
                      <span>{beneficio}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={`/cadastro?plano=${encodeURIComponent(plano.id)}`}
                className={`font-heading inline-flex h-11 w-full items-center justify-center rounded-full px-5 text-xs font-bold tracking-wide uppercase transition ${
                  plano.destaque
                    ? 'bg-gradient-to-r from-brand-gold to-brand-gold-metallic text-primary-foreground shadow-sm hover:brightness-105'
                    : 'border border-border bg-surface-subtle text-foreground hover:border-brand-gold/40 hover:bg-surface-elevated'
                }`}
              >
                Escolher {plano.nome}
              </Link>
            </div>
          ))}
        </section>

        <footer className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <Link href="/cadastro" className="text-brand-gold hover:underline">
            Começar 5 dias grátis
          </Link>
          <span>·</span>
          <Link href="/entrar" className="hover:text-foreground hover:underline">
            Já tenho conta
          </Link>
        </footer>
      </div>
    </main>
  )
}
