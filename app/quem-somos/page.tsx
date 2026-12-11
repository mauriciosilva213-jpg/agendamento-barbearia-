import type { Metadata } from 'next'
import Link from 'next/link'
import {
  CalendarCheck,
  ChevronDown,
  MessageSquare,
  Sparkles,
  Wallet,
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Quem somos | BarberGold Gestão Inteligente',
  description:
    'Conheça o objetivo da BarberGold: tecnologia a favor de quem vive a rotina da barbearia, com gestão, agendamentos e comunicação mais simples.',
}

const PILARES = [
  {
    titulo: 'Gestão',
    descricao: 'Organização do dia a dia e acompanhamento do negócio em um só lugar.',
    icone: Wallet,
  },
  {
    titulo: 'Agendamentos',
    descricao: 'Apoio à organização dos horários e dos atendimentos da barbearia.',
    icone: CalendarCheck,
  },
  {
    titulo: 'Comunicação',
    descricao: 'Proximidade com cada cliente, sem perder o cuidado do atendimento.',
    icone: MessageSquare,
  },
] as const

const PARAGRAFOS = [
  'Nosso objetivo é colocar a tecnologia a favor de quem vive a rotina da barbearia. Queremos tornar a gestão mais simples, a comunicação mais próxima e o dia a dia do negócio mais organizado.',
  'Acreditamos que os profissionais devem poder dedicar mais tempo aos clientes e ao trabalho que fazem com tanto cuidado — e menos tempo tentando controlar tudo de forma manual. Por isso, a BarberGold busca reunir em um só lugar ferramentas que apoiem a organização dos agendamentos, o acompanhamento dos atendimentos e das finanças e a comunicação com cada cliente.',
  'A tecnologia também pode ajudar a barbearia a conhecer melhor sua rotina, acompanhar resultados e tomar decisões com mais clareza. Com informações organizadas, fica mais fácil identificar oportunidades, planejar os próximos passos e cuidar da saúde do negócio.',
  'A BarberGold nasceu da convivência com barbeiros e da percepção de um desafio real: oferecer um bom atendimento é essencial, mas administrar uma barbearia também exige tempo, controle e dedicação. A ideia cresceu com o incentivo de outros profissionais e segue guiada por essa origem: ouvir quem está no dia a dia e criar soluções úteis para suas necessidades.',
  'Mais do que oferecer tecnologia, queremos ser uma parceira na evolução de cada barbearia. Nosso compromisso é desenvolver recursos práticos, acessíveis e pensados para apoiar profissionais, fortalecer o relacionamento com os clientes e ajudar cada negócio a crescer com confiança.',
]

export default function PaginaQuemSomos() {
  return (
    <div id="topo" className="min-h-screen bg-background text-foreground">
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
                    href="/para-barbearias#salao-de-beleza"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Salão de beleza
                  </a>
                  <a
                    href="/para-barbearias#barbearia"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Barbearia
                  </a>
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
                    href="/para-barbearias#agendamento-online"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    O essencial para o seu sucesso
                  </a>
                  <a
                    href="/para-barbearias#planos"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Para expandir sem limites
                  </a>
                </div>
              </div>
            </div>

            <a
              href="/para-barbearias#planos"
              className="font-heading rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              Planos
            </a>

            <div className="group relative">
              <button
                type="button"
                aria-haspopup="menu"
                className="font-heading inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-brand-gold transition-colors duration-200 group-focus-within:text-brand-gold group-hover:text-brand-gold"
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
                    href="/quem-somos"
                    role="menuitem"
                    aria-current="page"
                    className="font-heading block rounded-lg bg-surface-elevated px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors duration-150"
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

      <main className="mx-auto flex w-full max-w-[1240px] flex-col gap-14 px-3 py-8 sm:px-6 sm:py-14 lg:px-8">
        <section className="flex flex-col gap-3 text-center sm:gap-4">
          <span className="font-heading inline-flex items-center justify-center gap-2 self-center rounded-full border border-brand-gold/30 bg-surface-subtle px-3 py-1 text-[13px] font-semibold tracking-wider text-brand-gold uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Quem somos
          </span>
          <h1 className="font-heading text-[clamp(1.875rem,3.2vw,2.75rem)] leading-[1.15] font-extrabold tracking-tight text-foreground">
            BarberGold
          </h1>
          <p className="mx-auto max-w-2xl text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-muted-foreground">
            Nascemos da convivência com barbeiros e seguimos ouvindo quem vive a rotina do salão —
            para criar soluções úteis, práticas e acessíveis.
          </p>
        </section>

        <section
          id="nosso-objetivo"
          aria-labelledby="titulo-nosso-objetivo"
          className="scroll-mt-28 overflow-hidden rounded-3xl border border-brand-gold/20 bg-card shadow-md shadow-black/15"
        >
          <div className="grid items-stretch lg:grid-cols-[1.05fr_0.95fr]">
            <div className="order-2 flex flex-col gap-6 p-5 sm:p-8 lg:order-1 lg:p-10">
              <div className="flex flex-col gap-3">
                <span className="font-heading text-[13px] font-bold tracking-wider text-brand-gold uppercase">
                  Nosso objetivo
                </span>
                <h2
                  id="titulo-nosso-objetivo"
                  className="font-heading text-[clamp(1.5rem,2.8vw,2.25rem)] leading-[1.2] font-bold tracking-tight text-foreground"
                >
                  Tecnologia a favor de quem vive a rotina da barbearia.
                </h2>
              </div>

              <ul className="grid gap-3 sm:grid-cols-3">
                {PILARES.map((pilar) => {
                  const Icone = pilar.icone
                  return (
                    <li
                      key={pilar.titulo}
                      className="flex flex-col gap-2 rounded-2xl border border-border bg-surface-subtle/80 p-3.5"
                    >
                      <span className="inline-flex size-9 items-center justify-center rounded-xl border border-brand-gold/25 bg-card text-brand-gold">
                        <Icone className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <p className="font-heading text-sm font-semibold text-foreground">
                        {pilar.titulo}
                      </p>
                      <p className="text-[13px] leading-relaxed text-muted-foreground">
                        {pilar.descricao}
                      </p>
                    </li>
                  )
                })}
              </ul>

              <div className="flex flex-col gap-4 text-base leading-relaxed text-muted-foreground">
                {PARAGRAFOS.map((texto) => (
                  <p key={texto.slice(0, 48)}>{texto}</p>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/para-barbearias#agendamento-online"
                  className="font-heading inline-flex items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105"
                >
                  Conhecer soluções
                </Link>
                <Link
                  href="/cadastro"
                  className="font-heading inline-flex items-center justify-center rounded-full border border-border bg-surface-subtle px-6 py-3 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
                >
                  Teste grátis
                </Link>
              </div>
            </div>

            <div className="order-1 relative min-h-[240px] overflow-hidden border-b border-border bg-gradient-to-br from-surface-subtle via-surface-elevated to-background lg:order-2 lg:min-h-full lg:border-b-0 lg:border-l">
              <img
                src="/brand/barbergold-painel-profissional-mulher.png"
                alt="Profissional em uma barbearia usando um notebook"
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-background px-4 py-8 text-center text-[13px] text-text-subtle">
        <p className="font-heading text-sm text-foreground/85">BarberGold · Gestão Inteligente</p>
        <p className="mt-1">
          Acesso liberado sem cobrança nesta fase · Cadastro aberto; cobrança automática ainda não
          está ativa.
        </p>
        <nav
          aria-label="Rodapé"
          className="mt-4 flex items-center justify-center gap-3 text-sm font-medium"
        >
          <Link href="/privacidade" className="text-muted-foreground hover:text-brand-gold hover:underline">
            Privacidade
          </Link>
          <span aria-hidden="true" className="text-muted-foreground/70">
            ·
          </span>
          <Link href="/para-barbearias" className="text-muted-foreground hover:text-brand-gold hover:underline">
            Home
          </Link>
        </nav>
      </footer>
    </div>
  )
}
