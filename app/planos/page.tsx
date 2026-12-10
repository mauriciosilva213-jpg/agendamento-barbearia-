import type { Metadata } from 'next'
import Link from 'next/link'
import { Check, Sparkles } from 'lucide-react'

import { PLANOS_ASSINATURA } from '@/utils/planos-assinatura'
import { formatarPreco } from '@/utils/tempo'

export const metadata: Metadata = {
  title: 'Planos BarberGold | BarberGold Gestão Inteligente',
  description:
    'Gold Start R$ 29,90, Gold Pro R$ 79,90 e Gold Premium R$ 99,90. Gestão que acompanha o ritmo da sua barbearia.',
}

const PLANOS_COMERCIAIS = PLANOS_ASSINATURA.filter(
  (plano) =>
    plano.id === 'starter' || plano.id === 'essencial' || plano.id === 'profissional',
)

const WHATSAPP_COMERCIAL =
  process.env.NEXT_PUBLIC_BARBERGOLD_WHATSAPP_COMERCIAL?.replace(/\D/g, '') || '5524998179981'

function linkInteressePlano(nomePlano: string) {
  return `https://wa.me/${WHATSAPP_COMERCIAL}?text=${encodeURIComponent(
    `Olá! Tenho interesse no plano ${nomePlano} da BarberGold.`,
  )}`
}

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
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            BarberGold · planos
          </span>

          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            Gestão que acompanha o ritmo da sua barbearia
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Comece com o essencial e avance quando sua operação crescer. Todos os planos ajudam você
            a organizar a agenda e atender melhor; os níveis superiores ampliam equipe, automações e
            gestão.
          </p>
        </header>

        <section aria-label="Planos BarberGold" className="grid gap-5 md:grid-cols-3">
          {PLANOS_COMERCIAIS.map((plano) => {
            const destaque = Boolean(plano.destaque)
            return (
              <article
                key={plano.id}
                className={`flex flex-col justify-between gap-6 rounded-3xl border bg-card p-6 shadow-md shadow-black/15 ${
                  destaque
                    ? 'border-brand-gold/50 ring-1 ring-brand-gold/25'
                    : 'border-border'
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-heading text-xl font-bold text-foreground">{plano.nome}</h2>
                    {plano.tag ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${
                          destaque
                            ? 'bg-brand-gold text-primary-foreground'
                            : 'bg-brand-gold/15 text-brand-gold'
                        }`}
                      >
                        {plano.tag}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted-foreground">{plano.publico}</p>

                  <div className="flex items-baseline gap-1">
                    <span
                      className={`font-heading text-3xl font-extrabold ${
                        destaque ? 'text-brand-gold' : 'text-foreground'
                      }`}
                    >
                      {formatarPreco(plano.precoMensalCheio)}
                    </span>
                    <span className="text-xs text-muted-foreground">/mês</span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    {plano.profissionais === 1
                      ? '1 profissional'
                      : `Até ${plano.profissionais} profissionais`}
                    {plano.unidades > 1 ? ` · até ${plano.unidades} unidades` : ''}
                  </p>

                  <ul className="mt-1 flex flex-col gap-2">
                    {plano.beneficios.map((beneficio) => (
                      <li key={beneficio} className="flex items-start gap-2 text-sm text-foreground">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
                        <span>{beneficio}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={linkInteressePlano(plano.nome)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`font-heading inline-flex h-11 w-full items-center justify-center rounded-full px-5 text-xs font-bold tracking-wide uppercase transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold ${
                    destaque
                      ? 'bg-gradient-to-r from-brand-gold to-brand-gold-metallic text-primary-foreground shadow-sm hover:brightness-105'
                      : 'border border-border bg-surface-subtle text-foreground hover:border-brand-gold/40 hover:bg-surface-elevated'
                  }`}
                >
                  Tenho interesse
                </a>
              </article>
            )
          })}
        </section>

        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <p className="text-center text-xs leading-relaxed text-muted-foreground sm:text-left">
            <strong className="font-semibold text-foreground">Observação:</strong> as cotas do Pro e
            Premium contam mensagens automáticas; lembretes manuais não consomem a cota. O Premium
            inclui painel fiscal e histórico — emissão automática só com integração ativa.
          </p>

          <section
            id="tarifas-whatsapp"
            aria-labelledby="titulo-tarifas-whatsapp"
            className="rounded-2xl border border-border bg-surface-subtle/80 px-4 py-5 sm:px-5 sm:py-6"
          >
            <h2
              id="titulo-tarifas-whatsapp"
              className="font-heading text-sm font-bold tracking-tight text-foreground sm:text-base"
            >
              Tarifas do WhatsApp
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              A barbearia deverá conectar sua própria conta do WhatsApp Business Platform (Meta) e
              cadastrar uma forma de pagamento válida na Meta. As tarifas cobradas pela Meta pelo
              envio de mensagens são de responsabilidade da barbearia e serão pagas diretamente à
              Meta, separadamente da assinatura do BarberGold. A cobrança da Meta pode variar
              conforme a categoria da mensagem, o país do destinatário e as tarifas vigentes. A Meta
              cobra mensagens entregues de acordo com sua tabela atual. O BarberGold informa a
              quantidade de mensagens incluída no plano, mas não recebe nem define as tarifas
              cobradas pela Meta.
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <Link href="/para-barbearias" className="hover:text-foreground hover:underline">
            Voltar ao site
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/entrar" className="hover:text-foreground hover:underline">
            Já tenho conta
          </Link>
        </footer>
      </div>
    </main>
  )
}
