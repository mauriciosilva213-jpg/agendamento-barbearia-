import type { Metadata } from 'next'
import Link from 'next/link'

import {
  ChevronDown,
  Palette,
  Sparkles,
} from 'lucide-react'

import { CarrosselSolucoes } from '@/components/carrossel-solucoes'

export const metadata: Metadata = {
  title: 'BarberGold para Barbearias | Gestão Inteligente',
  description:
    'Plataforma de agendamento e gestão inteligente para barbearias, preservando a identidade própria de cada estabelecimento.',
}

interface PlanoSugerido {
  nome: string
  preco: string
  publico: string
  destaque?: boolean
}

const PLANOS_SUGERIDOS: PlanoSugerido[] = [
  {
    nome: 'Gold Start',
    preco: 'R$ 49,90',
    publico: 'Pequenas barbearias',
  },
  {
    nome: 'Gold Pro',
    preco: 'R$ 89,90',
    publico: 'Barbearias em crescimento',
    destaque: true,
  },
  {
    nome: 'Gold Premium',
    preco: 'R$ 149,90',
    publico: 'Operações completas e alto volume',
  },
]

export default function PaginaComercialBarberGold() {
  return (
    <div id="topo" className="min-h-screen bg-background text-foreground">
      {/* Cabeçalho comercial */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-[1240px] items-center justify-between gap-2 px-3 sm:h-[84px] sm:gap-4 sm:px-6 lg:gap-8 lg:px-8">
          <Link
            href="/para-barbearias#topo"
            aria-label="Voltar ao topo da página BarberGold para Barbearias"
            className="flex min-w-0 shrink items-center py-1 transition-opacity duration-200 hover:opacity-90"
          >
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt="BarberGold Gestão Inteligente"
              className="h-8 w-auto object-contain sm:h-10"
            />
          </Link>

          <nav
            className="hidden flex-1 items-center justify-center gap-5 md:flex lg:gap-9"
            aria-label="Navegação comercial"
          >
            <div className="group relative">
              <button
                type="button"
                aria-haspopup="menu"
                className="font-heading inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-brand-gold group-focus-within:text-brand-gold group-hover:text-brand-gold"
              >
                <span>Negócios</span>
                <ChevronDown className="h-4 w-4 transition-transform duration-200 group-focus-within:rotate-180 group-hover:rotate-180" />
              </button>

              <div
                role="menu"
                aria-label="Segmentos de negócios"
                className="invisible absolute top-full left-1/2 z-50 w-52 -translate-x-1/2 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
              >
                <div className="rounded-xl border border-border bg-card p-1.5 shadow-lg shadow-black/20">
                  <a
                    href="#solucoes"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Salão de beleza
                  </a>
                  <Link
                    href="/para-barbearias"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Barbearia
                  </Link>
                </div>
              </div>
            </div>

            <div className="group relative">
              <button
                type="button"
                aria-haspopup="menu"
                className="font-heading inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-brand-gold group-focus-within:text-brand-gold group-hover:text-brand-gold"
              >
                <span>Soluções</span>
                <ChevronDown className="h-4 w-4 transition-transform duration-200 group-focus-within:rotate-180 group-hover:rotate-180" />
              </button>

              <div
                role="menu"
                aria-label="Soluções BarberGold"
                className="invisible absolute top-full left-1/2 z-50 w-64 -translate-x-1/2 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
              >
                <div className="rounded-xl border border-border bg-card p-1.5 shadow-lg shadow-black/20">
                  <a
                    href="#solucoes"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    O essencial para o seu sucesso
                  </a>
                  <a
                    href="#solucoes"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Bora simplificar as finanças
                  </a>
                  <a
                    href="#solucoes"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Comunicação para ir além
                  </a>
                  <a
                    href="#planos"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Para expandir sem limites
                  </a>
                </div>
              </div>
            </div>

            <a
              href="#planos"
              className="font-heading rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              Planos
            </a>
            <div className="group relative">
              <button
                type="button"
                aria-haspopup="menu"
                className="font-heading inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-brand-gold group-focus-within:text-brand-gold group-hover:text-brand-gold"
              >
                <span>BarberGold</span>
                <ChevronDown className="h-4 w-4 transition-transform duration-200 group-focus-within:rotate-180 group-hover:rotate-180" />
              </button>

              <div
                role="menu"
                aria-label="Sobre a BarberGold"
                className="invisible absolute top-full left-1/2 z-50 w-52 -translate-x-1/2 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
              >
                <div className="rounded-xl border border-border bg-card p-1.5 shadow-lg shadow-black/20">
                  <Link
                    href="/para-barbearias"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Quem somos
                  </Link>
                </div>
              </div>
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <Link
              href="/cadastro"
              className="font-heading inline-flex h-9 items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-3 text-[11px] font-bold tracking-wide whitespace-nowrap text-primary-foreground uppercase shadow-sm transition duration-200 hover:brightness-105 sm:h-11 sm:px-6 sm:text-xs"
            >
              Teste grátis
            </Link>
            <Link
              href="/entrar"
              className="font-heading inline-flex h-9 items-center justify-center rounded-full border border-border bg-surface-subtle px-3 text-[11px] font-semibold tracking-wide whitespace-nowrap text-foreground uppercase transition duration-200 hover:border-brand-gold/35 hover:bg-surface-elevated sm:h-11 sm:px-6 sm:text-xs"
            >
              Já sou cliente
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1240px] flex-col gap-16 px-3 py-8 sm:px-6 sm:py-14 lg:px-8">
        {/* Hero / Posicionamento */}
        <section className="grid w-full items-center gap-8 rounded-3xl border border-brand-gold/20 bg-card p-5 shadow-md shadow-black/15 sm:p-10 md:grid-cols-[1.35fr_0.65fr]">
          <div className="flex flex-col gap-4">
            <span className="font-heading inline-flex w-fit items-center gap-2 rounded-full border border-brand-gold/30 bg-surface-subtle px-3 py-1 text-[13px] font-semibold tracking-wider text-brand-gold uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Plataforma para barbearias
            </span>
            <h1 className="font-heading text-[clamp(1.875rem,3.4vw,2.75rem)] leading-[1.15] font-extrabold tracking-tight text-foreground">
              Gestão inteligente para salão de beleza, barbearias, clínica de estéticas com a cara da sua
              marca e muito mais.
            </h1>
            <p className="text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-muted-foreground">
              A <strong className="font-semibold text-brand-gold">BarberGold</strong> organiza
              agendamentos, serviços, profissionais e atendimento em uma plataforma moderna,
              enquanto cada barbearia mantém seu próprio nome, logotipo, endereço e contato na
              página do cliente.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/b/romulo-barber"
                className="font-heading inline-flex items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105"
              >
                Explorar barbearia demo
              </Link>
              <a
                href="#planos"
                className="font-heading inline-flex items-center justify-center rounded-full border border-border bg-surface-subtle px-6 py-3 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
              >
                Conhecer planos sugeridos
              </a>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-3">
            <div className="flex h-48 w-48 items-center justify-center rounded-full border border-brand-gold/25 bg-surface-subtle p-3 shadow-sm sm:h-56 sm:w-56">
              <img
                src="/brand/barbergold-logo.png"
                alt="Emblema institucional BarberGold Gestão Inteligente"
                className="h-full w-full rounded-full object-contain"
              />
            </div>
            <p className="text-center text-[13px] text-text-subtle">
              Identidade institucional BarberGold · Gestão Inteligente
            </p>
          </div>
        </section>

        {/* Soluções para cada etapa da sua barbearia */}
        <CarrosselSolucoes />

        {/* Personalização sem perder a plataforma */}
        <section className="flex flex-col gap-6 rounded-3xl border border-border bg-card/80 p-6 sm:p-8">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-brand-gold">
              <Palette className="h-5 w-5" />
              <span className="font-heading text-[13px] font-bold tracking-wider uppercase sm:text-sm">
                Identidade preservada
              </span>
            </div>
            <h2 className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground">
              Sua barbearia em destaque, sustentada pela BarberGold
            </h2>
            <p className="max-w-3xl text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-muted-foreground">
              Cada estabelecimento recebe sua própria página de atendimento com nome, subtítulo,
              logotipo, telefone e endereço. Quando uma barbearia ainda não possui logotipo, a
              plataforma exibe um placeholder limpo com as iniciais do estabelecimento.
            </p>
          </div>

          <ul className="grid grid-cols-1 gap-4 border-t border-border/60 pt-5 md:grid-cols-2 lg:grid-cols-3">
            <li className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface-subtle p-4 text-base">
              <span
                aria-hidden="true"
                className="mt-2 h-2 w-2 shrink-0 rotate-45 rounded-[1px] bg-brand-gold"
              />
              <p className="leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Marca da barbearia no centro:</strong> o cliente
                reconhece imediatamente o estabelecimento onde está agendando.
              </p>
            </li>
            <li className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface-subtle p-4 text-base">
              <span
                aria-hidden="true"
                className="mt-2 h-2 w-2 shrink-0 rotate-45 rounded-[1px] bg-brand-gold"
              />
              <p className="leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Assinatura BarberGold na plataforma:</strong>{' '}
                cabeçalho, painel e governança unificados sob a marca BarberGold.
              </p>
            </li>
            <li className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface-subtle p-4 text-base">
              <span
                aria-hidden="true"
                className="mt-2 h-2 w-2 shrink-0 rotate-45 rounded-[1px] bg-brand-gold"
              />
              <p className="leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Isolamento por barbearia:</strong> agenda,
                serviços, profissionais e administradores separados por estabelecimento.
              </p>
            </li>
          </ul>
        </section>

        {/* Planos sugeridos */}
        <section id="planos" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground">
              Planos sugeridos
            </h2>
            <p className="text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-muted-foreground">
              Faixas comerciais de referência. A distribuição detalhada de recursos e limites por
              plano está pendente de definição e a contratação online ainda não está habilitada.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {PLANOS_SUGERIDOS.map((plano) => (
              <article
                key={plano.nome}
                className={`flex flex-col justify-between gap-5 rounded-2xl border p-6 shadow-sm ${
                  plano.destaque
                    ? 'border-brand-gold/40 bg-gradient-to-b from-surface-elevated/75 to-card'
                    : 'border-border bg-card'
                }`}
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-[clamp(1.25rem,1.6vw,1.375rem)] leading-snug font-bold text-foreground">
                      {plano.nome}
                    </h3>
                    {plano.destaque ? (
                      <span className="font-heading rounded-full bg-brand-gold px-2.5 py-0.5 text-[13px] font-bold text-primary-foreground">
                        Sugestão
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted-foreground">{plano.publico}</p>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span
                      className={`font-heading text-3xl font-extrabold ${
                        plano.destaque ? 'text-brand-gold' : 'text-foreground'
                      }`}
                    >
                      {plano.preco}
                    </span>
                    <span className="text-sm text-text-subtle">/mês</span>
                  </div>
                </div>

                <div className="rounded-xl border border-dashed border-border bg-surface-subtle p-3.5 text-[13px] leading-relaxed text-muted-foreground">
                  <strong className="font-heading block text-sm text-foreground/90">
                    Itens incluídos: pendente de definição
                  </strong>
                  Os limites e funcionalidades específicos de cada faixa serão fechados antes da
                  abertura de cobrança.
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-background px-4 py-8 text-center text-[13px] text-text-subtle">
        <p className="font-heading text-sm text-foreground/85">BarberGold · Gestão Inteligente</p>
        <p className="mt-1">
          Apresentação comercial em evolução · Sem cadastro público ou cobrança automatizada nesta
          etapa.
        </p>
      </footer>
    </div>
  )
}
