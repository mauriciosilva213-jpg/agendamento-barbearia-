import type { Metadata } from 'next'
import Link from 'next/link'

import {
  Check,
  ChevronDown,
  Crown,
  Palette,
  Sparkles,
} from 'lucide-react'

import { CarrosselSolucoes } from '@/components/carrossel-solucoes'
import { DepoimentosBarbearias } from '@/components/depoimentos-barbearias'
import { DestaqueInstalarApp } from '@/components/destaque-instalar-app'
import { FaqBarbearias } from '@/components/faq-barbearias'
import { TarifasWhatsappAviso } from '@/components/tarifas-whatsapp-aviso'
import { VideoPromoBarberGold } from '@/components/video-promo-barbergold'
import { ROTA_CLIENTE_DEMO } from '@/constants/barbearia'
import { PLANOS_ASSINATURA, rotuloProfissionaisDoPlano } from '@/utils/planos-assinatura'
import { formatarPreco } from '@/utils/tempo'

export const metadata: Metadata = {
  title: 'BarberGold para Barbearias | Gestão Inteligente',
  description:
    'Gold Start R$ 29,90 (1 barbeiro), Gold Pro R$ 79,90 e Gold Premium R$ 99,90. Gestão que acompanha o ritmo da sua barbearia.',
}

const PLANOS_COMERCIAIS = PLANOS_ASSINATURA.filter((plano) => plano.publicado !== false)

const WHATSAPP_COMERCIAL =
  process.env.NEXT_PUBLIC_BARBERGOLD_WHATSAPP_COMERCIAL?.replace(/\D/g, '') || '5524998179981'

function linkInteressePlano(nomePlano: string) {
  return `https://wa.me/${WHATSAPP_COMERCIAL}?text=${encodeURIComponent(
    `Olá! Tenho interesse no plano ${nomePlano} da BarberGold.`,
  )}`
}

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
                    href="#salao-de-beleza"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Salão de beleza
                  </a>
                  <a
                    href="#barbearia"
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
                    href="#agendamento-online"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    O essencial para o seu sucesso
                  </a>
                  <a
                    href="#agendamento-online"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Bora simplificar as finanças
                  </a>
                  <a
                    href="#lembretes-whatsapp"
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
            <a
              href="#video"
              className="font-heading rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              Vídeo
            </a>
            <a
              href="#app"
              className="font-heading rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              App
            </a>
            <a
              href="#faq"
              className="font-heading rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              FAQ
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
                  <a
                    href="#experiencias"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    Experiências
                  </a>
                  <Link
                    href="/quem-somos"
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
                href={ROTA_CLIENTE_DEMO}
                className="font-heading inline-flex items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105"
              >
                Explorar barbearia demo
              </Link>
              <a
                href="#app"
                className="font-heading inline-flex items-center justify-center gap-2 rounded-full border border-brand-gold/40 bg-brand-gold/10 px-6 py-3 text-sm font-semibold text-brand-gold transition hover:border-brand-gold/60 hover:bg-brand-gold/15"
              >
                Instalar app
              </a>
              <a
                href="#planos"
                className="font-heading inline-flex items-center justify-center rounded-full border border-border bg-surface-subtle px-6 py-3 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
              >
                Conhecer planos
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

        <VideoPromoBarberGold />

        <DestaqueInstalarApp />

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

        <DepoimentosBarbearias />

        {/* Planos BarberGold */}
        <section id="planos" aria-labelledby="titulo-planos" className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold tracking-wider text-brand-gold uppercase">
              BarberGold · planos
            </p>
            <h2
              id="titulo-planos"
              className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground"
            >
              Gestão que acompanha o ritmo da sua barbearia
            </h2>
            <p className="max-w-3xl text-[clamp(0.95rem,1.3vw,1.0625rem)] leading-relaxed text-muted-foreground">
              Comece com o essencial e avance quando sua operação crescer. Todos os planos ajudam
              você a organizar a agenda e atender melhor; os níveis superiores ampliam equipe,
              automações e gestão.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3 md:pt-12">
            {PLANOS_COMERCIAIS.map((plano) => {
              const destaque = Boolean(plano.destaque)
              return (
                <div key={plano.id} className="relative flex h-full flex-col">
                  {destaque ? (
                    <div className="z-10 -mb-px flex items-center justify-center gap-2 rounded-t-2xl bg-gradient-to-b from-[#f3d78a] to-[#d4a84a] px-4 py-2.5 md:absolute md:inset-x-0 md:bottom-[calc(100%-1px)] md:mb-0">
                      <Crown
                        className="h-4 w-4 text-primary-foreground"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span className="font-heading text-[11px] font-bold tracking-[0.22em] text-primary-foreground uppercase">
                        Mais popular
                      </span>
                    </div>
                  ) : null}
                <article
                  className={`flex h-full flex-1 flex-col justify-between gap-5 border p-6 shadow-sm ${
                    destaque
                      ? 'rounded-t-none rounded-b-2xl border-brand-gold/50 bg-gradient-to-b from-surface-elevated/80 to-card ring-1 ring-brand-gold/25'
                      : 'rounded-2xl border-border bg-card'
                  }`}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-heading text-[clamp(1.25rem,1.6vw,1.375rem)] leading-snug font-bold text-foreground">
                        {plano.nome}
                      </h3>
                      {plano.tag && !destaque ? (
                        <span className="rounded-full bg-brand-gold/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-brand-gold uppercase">
                          {plano.tag}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-muted-foreground">{plano.publico}</p>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span
                        className={`font-heading text-3xl font-extrabold ${
                          destaque ? 'text-brand-gold' : 'text-foreground'
                        }`}
                      >
                        {formatarPreco(plano.precoMensalCheio)}
                      </span>
                      <span className="text-sm text-text-subtle">/mês</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {rotuloProfissionaisDoPlano(plano.profissionais)}
                      {plano.unidades > 1 ? ` · até ${plano.unidades} unidades` : ''}
                    </p>
                    <ul className="mt-3 flex flex-col gap-2">
                      {plano.beneficios.map((beneficio) => (
                        <li
                          key={beneficio}
                          className="flex items-start gap-2 text-sm text-foreground"
                        >
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold"
                            aria-hidden="true"
                          />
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
                </div>
              )
            })}
          </div>
          <div className="flex max-w-3xl flex-col gap-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              <strong className="font-semibold text-foreground">Observação:</strong> as cotas do Pro e
              Premium contam mensagens automáticas enviadas pelo sistema; lembretes manuais não
              consomem a cota. A cota do plano não inclui as tarifas da Meta — elas são cobradas à
              parte. O Premium inclui painel fiscal e histórico — emissão automática só quando a
              integração estiver ativa.
            </p>

            <TarifasWhatsappAviso nivelTitulo="h3" />
          </div>
        </section>

        <FaqBarbearias />
      </main>

      <footer className="border-t border-border bg-background px-4 py-8 text-center text-[13px] text-text-subtle">
        <p className="font-heading text-sm text-foreground/85">BarberGold · Gestão Inteligente</p>
        <p className="mt-1">
          Acesso liberado sem cobrança nesta fase · Cadastro aberto; cobrança automática ainda não
          etapa.
        </p>
      </footer>
    </div>
  )
}
