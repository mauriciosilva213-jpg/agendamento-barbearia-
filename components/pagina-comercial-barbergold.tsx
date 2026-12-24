'use client'

import Link from 'next/link'
import { Check, ChevronDown, Crown, Hourglass, Palette, Sparkles } from 'lucide-react'

import { CarrosselSolucoes } from '@/components/carrossel-solucoes'
import { DepoimentosBarbearias } from '@/components/depoimentos-barbearias'
import { DestaqueInstalarApp } from '@/components/destaque-instalar-app'
import { FaqBarbearias } from '@/components/faq-barbearias'
import { useIdioma } from '@/components/provedor-idioma'
import { SeletorIdioma } from '@/components/seletor-idioma'
import { TarifasWhatsappAviso } from '@/components/tarifas-whatsapp-aviso'
import { VideoPromoBarberGold } from '@/components/video-promo-barbergold'
import { ROTA_CLIENTE_DEMO } from '@/constants/barbearia'
import { DIAS_TESTE } from '@/utils/assinatura-teste'
import { PLANOS_ASSINATURA, rotuloProfissionaisDoPlano } from '@/utils/planos-assinatura'
import { formatarPreco } from '@/utils/tempo'

const PLANOS_COMERCIAIS = PLANOS_ASSINATURA.filter((plano) => plano.publicado !== false)

const WHATSAPP_COMERCIAL =
  process.env.NEXT_PUBLIC_BARBERGOLD_WHATSAPP_COMERCIAL?.replace(/\D/g, '') || '5524998179981'

export function PaginaComercialBarberGold() {
  const { t, idioma } = useIdioma()

  const comDias = (texto: string) => texto.replaceAll('{dias}', String(DIAS_TESTE))

  function linkInteressePlano(nomePlano: string) {
    const texto = t.planos.interesseWhatsapp.replace('{plano}', nomePlano)
    return `https://wa.me/${WHATSAPP_COMERCIAL}?text=${encodeURIComponent(texto)}`
  }

  return (
    <div id="topo" className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-[1240px] items-center justify-between gap-2 px-3 sm:h-[84px] sm:gap-4 sm:px-6 lg:gap-8 lg:px-8">
          <Link
            href="/para-barbearias#topo"
            aria-label={idioma === 'en' ? 'Back to top' : 'Voltar ao topo da página BarberGold para Barbearias'}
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
            aria-label={t.nav.navAria}
          >
            <div className="group relative">
              <button
                type="button"
                aria-haspopup="menu"
                className="font-heading inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-brand-gold group-focus-within:text-brand-gold group-hover:text-brand-gold"
              >
                <span>{t.nav.negocios}</span>
                <ChevronDown className="h-4 w-4 transition-transform duration-200 group-focus-within:rotate-180 group-hover:rotate-180" />
              </button>
              <div
                role="menu"
                className="invisible absolute top-full left-1/2 z-50 w-52 -translate-x-1/2 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
              >
                <div className="rounded-xl border border-border bg-card p-1.5 shadow-lg shadow-black/20">
                  <a
                    href="#salao-de-beleza"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    {t.nav.salao}
                  </a>
                  <a
                    href="#barbearia"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    {t.nav.barbearia}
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
                <span>{t.nav.solucoes}</span>
                <ChevronDown className="h-4 w-4 transition-transform duration-200 group-focus-within:rotate-180 group-hover:rotate-180" />
              </button>
              <div
                role="menu"
                className="invisible absolute top-full left-1/2 z-50 w-64 -translate-x-1/2 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
              >
                <div className="rounded-xl border border-border bg-card p-1.5 shadow-lg shadow-black/20">
                  <a
                    href="#agendamento-online"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    {t.nav.essencial}
                  </a>
                  <a
                    href="#agendamento-online"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    {t.nav.financas}
                  </a>
                  <a
                    href="#lembretes-whatsapp"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    {t.nav.comunicacao}
                  </a>
                  <a
                    href="#planos"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    {t.nav.expandir}
                  </a>
                </div>
              </div>
            </div>

            <a
              href="#planos"
              className="font-heading rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              {t.nav.planos}
            </a>
            <a
              href="#video"
              className="font-heading rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              {t.nav.video}
            </a>
            <a
              href="#app"
              className="font-heading rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              {t.nav.app}
            </a>
            <a
              href="#faq"
              className="font-heading rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              {t.nav.faq}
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
                className="invisible absolute top-full left-1/2 z-50 w-52 -translate-x-1/2 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
              >
                <div className="rounded-xl border border-border bg-card p-1.5 shadow-lg shadow-black/20">
                  <a
                    href="#experiencias"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    {t.nav.experiencias}
                  </a>
                  <Link
                    href="/quem-somos"
                    role="menuitem"
                    className="font-heading block rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-elevated hover:text-foreground"
                  >
                    {t.nav.quemSomos}
                  </Link>
                </div>
              </div>
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <SeletorIdioma />
            <Link
              href="/cadastro"
              className="font-heading inline-flex h-9 items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-3 text-[11px] font-bold tracking-wide whitespace-nowrap text-primary-foreground uppercase shadow-sm transition duration-200 hover:brightness-105 sm:h-11 sm:px-6 sm:text-xs"
            >
              {comDias(t.nav.testeGratis)}
            </Link>
            <Link
              href="/entrar"
              className="font-heading inline-flex h-9 items-center justify-center rounded-full border border-border bg-surface-subtle px-3 text-[11px] font-semibold tracking-wide whitespace-nowrap text-foreground uppercase transition duration-200 hover:border-brand-gold/35 hover:bg-surface-elevated sm:h-11 sm:px-6 sm:text-xs"
            >
              {t.nav.jaSouCliente}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1240px] flex-col gap-16 px-3 py-8 sm:px-6 sm:py-14 lg:px-8">
        <section className="grid w-full items-center gap-8 rounded-3xl border border-brand-gold/20 bg-card p-5 shadow-md shadow-black/15 sm:p-10 md:grid-cols-[1.35fr_0.65fr]">
          <div className="flex flex-col gap-4">
            <span className="font-heading inline-flex w-fit items-center gap-2 rounded-full border border-brand-gold/30 bg-surface-subtle px-3 py-1 text-[13px] font-semibold tracking-wider text-brand-gold uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              {t.hero.badge}
            </span>
            <h1 className="font-heading text-[clamp(1.875rem,3.4vw,2.75rem)] leading-[1.15] font-extrabold tracking-tight text-foreground">
              {t.hero.titulo}
            </h1>
            <p className="text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-muted-foreground">
              {t.hero.descricaoAntes ? `${t.hero.descricaoAntes} ` : null}
              <strong className="font-semibold text-brand-gold">BarberGold</strong>{' '}
              {t.hero.descricaoDepois}
            </p>
            <Link
              href="/cadastro"
              className="group flex flex-col gap-3 rounded-2xl border border-brand-gold/45 bg-gradient-to-r from-brand-gold/15 via-brand-gold/5 to-transparent p-4 transition hover:border-brand-gold/70 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="font-heading flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-brand-gold to-brand-gold-metallic text-primary-foreground shadow-sm">
                  <span className="text-xl leading-none font-extrabold">{DIAS_TESTE}</span>
                  <span className="text-[9px] font-bold tracking-wider uppercase">
                    {idioma === 'en' ? 'days' : 'dias'}
                  </span>
                </span>
                <div className="flex flex-col gap-0.5">
                  <p className="font-heading flex items-center gap-2 text-base font-bold text-foreground sm:text-lg">
                    {comDias(t.hero.testeTitulo)}
                    <span className="rounded-full bg-brand-gold/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-brand-gold uppercase">
                      {t.hero.testeSelo}
                    </span>
                  </p>
                  <p className="text-sm leading-snug text-muted-foreground">{t.hero.testeDescricao}</p>
                </div>
              </div>
              <span className="font-heading inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition group-hover:brightness-105">
                {t.hero.testeCta}
              </span>
            </Link>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={ROTA_CLIENTE_DEMO}
                className="font-heading inline-flex items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105"
              >
                {t.hero.explorarDemo}
              </Link>
              <a
                href="#app"
                className="font-heading inline-flex items-center justify-center gap-2 rounded-full border border-brand-gold/40 bg-brand-gold/10 px-6 py-3 text-sm font-semibold text-brand-gold transition hover:border-brand-gold/60 hover:bg-brand-gold/15"
              >
                {t.hero.instalarApp}
              </a>
              <a
                href="#planos"
                className="font-heading inline-flex items-center justify-center rounded-full border border-border bg-surface-subtle px-6 py-3 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
              >
                {t.hero.conhecerPlanos}
              </a>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-3">
            <div className="flex h-48 w-48 items-center justify-center rounded-full border border-brand-gold/25 bg-surface-subtle p-3 shadow-sm sm:h-56 sm:w-56">
              <img
                src="/brand/barbergold-logo.png"
                alt="BarberGold"
                className="h-full w-full rounded-full object-contain"
              />
            </div>
            <p className="text-center text-[13px] text-text-subtle">{t.hero.identidade}</p>
          </div>
        </section>

        <VideoPromoBarberGold />
        <DestaqueInstalarApp />
        <CarrosselSolucoes />

        <section className="flex flex-col gap-6 rounded-3xl border border-brand-gold/30 bg-card/90 p-6 sm:p-8">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-brand-gold">
              <Hourglass className="h-5 w-5" />
              <span className="font-heading text-[13px] font-bold tracking-wider uppercase sm:text-sm">
                {t.listaEspera.eyebrow}
              </span>
              <span className="rounded-full bg-brand-gold/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-brand-gold uppercase">
                {t.listaEspera.selo}
              </span>
            </div>
            <h2 className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground">
              {t.listaEspera.titulo}
            </h2>
            <p className="max-w-3xl text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-muted-foreground">
              {t.listaEspera.descricao}
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-4 border-t border-border/60 pt-5 md:grid-cols-2 lg:grid-cols-3">
            {[t.listaEspera.item1, t.listaEspera.item2, t.listaEspera.item3].map((texto) => (
              <li
                key={texto}
                className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface-subtle p-4 text-base"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-2 w-2 shrink-0 rotate-45 rounded-[1px] bg-brand-gold"
                />
                <p className="leading-relaxed text-muted-foreground">{texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-6 rounded-3xl border border-border bg-card/80 p-6 sm:p-8">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-brand-gold">
              <Sparkles className="h-5 w-5" />
              <span className="font-heading text-[13px] font-bold tracking-wider uppercase sm:text-sm">
                {t.novidades.eyebrow}
              </span>
              <span className="rounded-full bg-brand-gold/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-brand-gold uppercase">
                {t.novidades.selo}
              </span>
            </div>
            <h2 className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground">
              {t.novidades.titulo}
            </h2>
            <p className="max-w-3xl text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-muted-foreground">
              {t.novidades.descricao}
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-4 border-t border-border/60 pt-5 md:grid-cols-2">
            {[
              { titulo: t.novidades.portfolioTitulo, texto: t.novidades.portfolioTexto },
              { titulo: t.novidades.upsellTitulo, texto: t.novidades.upsellTexto },
              { titulo: t.novidades.retornoTitulo, texto: t.novidades.retornoTexto },
              { titulo: t.novidades.qrcodeTitulo, texto: t.novidades.qrcodeTexto },
            ].map((item) => (
              <li
                key={item.titulo}
                className="flex flex-col gap-1.5 rounded-2xl border border-border bg-surface-subtle p-4"
              >
                <h3 className="font-heading text-base font-bold text-foreground">{item.titulo}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-6 rounded-3xl border border-border bg-card/80 p-6 sm:p-8">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-brand-gold">
              <Palette className="h-5 w-5" />
              <span className="font-heading text-[13px] font-bold tracking-wider uppercase sm:text-sm">
                {t.identidade.eyebrow}
              </span>
            </div>
            <h2 className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground">
              {t.identidade.titulo}
            </h2>
            <p className="max-w-3xl text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-muted-foreground">
              {t.identidade.descricao}
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-4 border-t border-border/60 pt-5 md:grid-cols-2 lg:grid-cols-3">
            {[t.identidade.marca, t.identidade.assinatura, t.identidade.isolamento].map((texto) => (
              <li
                key={texto}
                className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface-subtle p-4 text-base"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-2 w-2 shrink-0 rotate-45 rounded-[1px] bg-brand-gold"
                />
                <p className="leading-relaxed text-muted-foreground">{texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <DepoimentosBarbearias />

        <section id="planos" aria-labelledby="titulo-planos" className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold tracking-wider text-brand-gold uppercase">
              {t.planos.eyebrow}
            </p>
            <h2
              id="titulo-planos"
              className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground"
            >
              {t.planos.titulo}
            </h2>
            <p className="max-w-3xl text-[clamp(0.95rem,1.3vw,1.0625rem)] leading-relaxed text-muted-foreground">
              {t.planos.descricao}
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
                        {t.planos.maisPopular}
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
                        <span className="text-sm text-text-subtle">{t.planos.porMes}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {rotuloProfissionaisDoPlano(plano.profissionais)}
                        {plano.unidades > 1
                          ? idioma === 'en'
                            ? ` · up to ${plano.unidades} locations`
                            : ` · até ${plano.unidades} unidades`
                          : ''}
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
                      {t.planos.tenhoInteresse}
                    </a>
                  </article>
                </div>
              )
            })}
          </div>
          <div className="flex max-w-3xl flex-col gap-4">
            <p className="text-xs leading-relaxed text-muted-foreground">{t.planos.observacao}</p>
            <TarifasWhatsappAviso nivelTitulo="h3" />
          </div>
        </section>

        <FaqBarbearias />
      </main>

      <footer className="border-t border-border bg-background px-4 py-8 text-center text-[13px] text-text-subtle">
        <p className="font-heading text-sm text-foreground/85">{t.footer.marca}</p>
        <p className="mt-1">{t.footer.aviso}</p>
      </footer>
    </div>
  )
}
