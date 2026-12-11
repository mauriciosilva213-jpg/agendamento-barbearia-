'use client'

import { Download, Share, Smartphone } from 'lucide-react'
import { useEffect, useState } from 'react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function detectarIos(): boolean {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent
  const ios = /iPad|iPhone|iPod/.test(ua)
  const ipadOs = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1
  return ios || ipadOs
}

function jaInstalado(): boolean {
  if (typeof window === 'undefined') return false
  const standaloneMedia = window.matchMedia('(display-mode: standalone)').matches
  const iosStandalone =
    'standalone' in window.navigator &&
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  return standaloneMedia || iosStandalone
}

export function DestaqueInstalarApp() {
  const [promptEvento, setPromptEvento] = useState<BeforeInstallPromptEvent | null>(null)
  const [ios, setIos] = useState(false)
  const [instalado, setInstalado] = useState(false)

  useEffect(() => {
    setIos(detectarIos())
    setInstalado(jaInstalado())

    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setPromptEvento(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalado(true)
      setPromptEvento(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  async function instalar() {
    if (!promptEvento) return
    await promptEvento.prompt()
    const escolha = await promptEvento.userChoice
    if (escolha.outcome === 'accepted') setInstalado(true)
    setPromptEvento(null)
  }

  return (
    <section
      id="app"
      aria-labelledby="titulo-app"
      className="relative overflow-hidden rounded-3xl border border-brand-gold/35 bg-gradient-to-br from-card via-card to-brand-gold/10 p-6 shadow-md shadow-black/20 sm:p-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-brand-gold/15 blur-3xl"
      />

      <div className="relative grid gap-8 md:grid-cols-[1.2fr_0.8fr] md:items-center">
        <div className="flex flex-col gap-4">
          <span className="font-heading inline-flex w-fit items-center gap-2 rounded-full border border-brand-gold/35 bg-surface-subtle px-3 py-1 text-[13px] font-semibold tracking-wider text-brand-gold uppercase">
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            App no celular
          </span>

          <h2
            id="titulo-app"
            className="font-heading text-[clamp(1.5rem,2.8vw,2.25rem)] leading-tight font-bold text-foreground"
          >
            Instale a BarberGold no Android e no iPhone
          </h2>

          <p className="max-w-xl text-[clamp(0.95rem,1.3vw,1.0625rem)] leading-relaxed text-muted-foreground">
            Sem loja e sem custo extra: o app abre direto do site, com ícone na tela inicial, para
            gestora e equipe acessarem a plataforma com um toque.
          </p>

          {instalado ? (
            <p className="rounded-xl border border-brand-gold/30 bg-brand-gold/10 px-4 py-3 text-sm text-foreground">
              App já instalado neste aparelho. Abra pelo ícone BarberGold na tela inicial.
            </p>
          ) : promptEvento ? (
            <button
              type="button"
              onClick={() => void instalar()}
              className="font-heading inline-flex w-fit items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Instalar app agora
            </button>
          ) : ios ? (
            <div className="rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm leading-relaxed text-muted-foreground">
              No <strong className="text-foreground">Safari</strong>, toque em{' '}
              <Share className="inline h-3.5 w-3.5 text-brand-gold" aria-hidden="true" />{' '}
              <strong className="text-foreground">Compartilhar</strong> →{' '}
              <strong className="text-foreground">Adicionar à Tela de Início</strong>.
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm leading-relaxed text-muted-foreground">
              No <strong className="text-foreground">Chrome Android</strong>: menu ⋮ →{' '}
              <strong className="text-foreground">Instalar app</strong> ou{' '}
              <strong className="text-foreground">Adicionar à tela inicial</strong>.
            </div>
          )}
        </div>

        <ul className="flex flex-col gap-3">
          <li className="rounded-2xl border border-border/80 bg-background/60 px-4 py-3.5">
            <p className="font-heading text-sm font-bold text-foreground">Android</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Chrome → Instalar app. Abre em tela cheia, como aplicativo.
            </p>
          </li>
          <li className="rounded-2xl border border-border/80 bg-background/60 px-4 py-3.5">
            <p className="font-heading text-sm font-bold text-foreground">iPhone</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Safari → Compartilhar → Adicionar à Tela de Início.
            </p>
          </li>
          <li className="rounded-2xl border border-brand-gold/25 bg-brand-gold/5 px-4 py-3.5">
            <p className="font-heading text-sm font-bold text-brand-gold">Sem custo de loja</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Não precisa Play Store nem App Store — usa o mesmo site BarberGold.
            </p>
          </li>
        </ul>
      </div>
    </section>
  )
}
