'use client'

import { ArrowLeft, ExternalLink, MessageCircle, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  CATEGORIAS_TUTORIAL,
  filtrarTutoriais,
  ROTULO_CATEGORIA,
  TUTORIAIS_AJUDA,
  type CategoriaTutorial,
  type TutorialAjuda,
} from '@/utils/ajuda-tutoriais'
import { apenasDigitos, formatarTelefone } from '@/utils/telefone'

function telefoneSuportePadrao(): string {
  const bruto =
    process.env.NEXT_PUBLIC_BARBERGOLD_WHATSAPP_COMERCIAL?.trim() || '5524998179981'
  const digitos = apenasDigitos(bruto)
  return digitos.startsWith('55') ? digitos : `55${digitos}`
}

function formatarTelefoneSuporte(telefone: string): string {
  const digitos = apenasDigitos(telefone)
  const nacional = digitos.startsWith('55') ? digitos.slice(2) : digitos
  if (nacional.length >= 10) {
    return `+55 ${formatarTelefone(nacional)}`
  }
  return `+${digitos}`
}

function linkWhatsappSuporte(telefone: string): string {
  const digitos = apenasDigitos(telefone)
  const texto = encodeURIComponent(
    'Olá! Preciso de ajuda com o painel BarberGold.',
  )
  return `https://wa.me/${digitos}?text=${texto}`
}

const CANAL_YOUTUBE =
  process.env.NEXT_PUBLIC_BARBERGOLD_YOUTUBE_URL?.trim() ||
  'https://www.youtube.com/results?search_query=BarberGold+agenda'

export function AjudaPainel() {
  const telefone = telefoneSuportePadrao()
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState<CategoriaTutorial | 'todos'>('todos')
  const [tutorialAberto, setTutorialAberto] = useState<TutorialAjuda | null>(null)

  const filtrados = useMemo(
    () => filtrarTutoriais(TUTORIAIS_AJUDA, { busca, categoria }),
    [busca, categoria],
  )

  if (tutorialAberto) {
    return (
      <div className="flex flex-col gap-6">
        <button
          type="button"
          onClick={() => setTutorialAberto(null)}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-brand-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar aos tutoriais
        </button>

        <header className="max-w-3xl">
          <p className="text-sm text-muted-foreground">
            {ROTULO_CATEGORIA[tutorialAberto.categoria]}
          </p>
          <h2 className="font-heading mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {tutorialAberto.titulo}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{tutorialAberto.resumo}</p>
        </header>

        <ol className="flex max-w-3xl flex-col gap-3">
          {tutorialAberto.passos.map((passo, indice) => (
            <li
              key={`${tutorialAberto.id}-${indice}`}
              className="flex gap-3 rounded-2xl border border-border bg-card px-4 py-3"
            >
              <span className="font-heading inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-gold/15 text-sm font-bold text-brand-gold">
                {indice + 1}
              </span>
              <p className="pt-0.5 text-sm text-foreground">{passo}</p>
            </li>
          ))}
        </ol>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="max-w-3xl">
        <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Ajuda para o dia a dia
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Veja o passo a passo ou fale com a equipe da BarberGold.
        </p>
      </header>

      <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground">
              <MessageCircle className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Converse com o suporte
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Precisa de uma mão? Chame a gente no WhatsApp.
              </p>
              <p className="mt-2 text-sm font-medium text-foreground">
                {formatarTelefoneSuporte(telefone)}
              </p>
            </div>
          </div>
          <a
            href={linkWhatsappSuporte(telefone)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-heading inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-4 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105"
          >
            Falar no WhatsApp
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-heading text-xl font-bold tracking-tight text-foreground">
              Tutoriais da BarberGold
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Escolha o assunto e acompanhe na prática.
            </p>
          </div>
          <a
            href={CANAL_YOUTUBE}
            target="_blank"
            rel="noopener noreferrer"
            className="font-heading inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 text-sm font-semibold text-foreground transition hover:border-brand-gold/40 hover:text-brand-gold"
          >
            Ver canal no YouTube
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Buscar um tutorial</span>
            <span className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
                placeholder="Ex.: agendamento, caixa, equipe"
                className="h-11 w-full rounded-full border border-input bg-surface-subtle pr-4 pl-10 text-sm text-foreground placeholder:text-text-subtle outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35"
              />
            </span>
          </label>

          <div
            role="group"
            aria-label="Categorias de tutorial"
            className="mt-4 flex flex-wrap gap-2"
          >
            {CATEGORIAS_TUTORIAL.map((item) => {
              const ativo = categoria === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategoria(item.id)}
                  className={cn(
                    'rounded-xl border px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    ativo
                      ? 'border-brand-gold/45 bg-brand-gold/15 text-brand-gold'
                      : 'border-border bg-surface-subtle text-foreground hover:border-brand-gold/30 hover:text-brand-gold',
                  )}
                >
                  {item.rotulo}
                </button>
              )
            })}
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            {filtrados.length}{' '}
            {filtrados.length === 1 ? 'tutorial' : 'tutoriais'}
          </p>

          {filtrados.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              Nenhum tutorial encontrado para esta busca.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {filtrados.map((tutorial) => (
                <li key={tutorial.id}>
                  <button
                    type="button"
                    onClick={() => setTutorialAberto(tutorial)}
                    className="flex w-full flex-col gap-1 rounded-2xl border border-border bg-background/40 px-4 py-3 text-left transition hover:border-brand-gold/35 hover:bg-brand-gold/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      {ROTULO_CATEGORIA[tutorial.categoria]}
                    </span>
                    <span className="font-heading text-sm font-semibold text-foreground">
                      {tutorial.titulo}
                    </span>
                    <span className="text-sm text-muted-foreground">{tutorial.resumo}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setBusca('')
            setCategoria('todos')
          }}
        >
          Limpar filtros
        </Button>
      </div>
    </div>
  )
}
