'use client'

import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Crown,
  MessageSquare,
  Palette,
  Scissors,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

type StatusOferta = 'Disponível' | 'Em desenvolvimento' | 'Planejada'

interface BeneficioOferta {
  nome: string
  status: StatusOferta
}

interface OfertaSolucao {
  id: string
  etapa: string
  titulo: string
  descricao: string
  status: StatusOferta
  icone: React.ComponentType<{ className?: string }>
  imagem?: string
  imagemAlt?: string
  beneficios?: BeneficioOferta[]
}

const OFERTAS_SOLUCOES: OfertaSolucao[] = [
  {
    id: 'agendamento-online',
    etapa: 'Captação e agenda',
    titulo: 'Agendamento online',
    descricao:
      'Seu cliente escolhe serviço, profissional, data e horário pelo celular, com bloqueio automático de conflitos e consulta rápida.',
    status: 'Disponível',
    icone: CalendarCheck,
    imagem: '/brand/login-barbergold.jpg',
    imagemAlt: 'Agenda BarberGold exibida em tablet e celular na barbearia',
    beneficios: [
      { nome: 'Reserva online por serviço, profissional, data e horário', status: 'Disponível' },
      { nome: 'Bloqueio automático de conflitos de agenda', status: 'Disponível' },
      { nome: 'Consulta e cancelamento de horários pelo cliente', status: 'Disponível' },
    ],
  },
  {
    id: 'salao-de-beleza',
    etapa: 'Segmento',
    titulo: 'Salão de Beleza',
    descricao:
      'Organize agenda de cabelo, estética e atendimento por especialista com catálogo flexível de serviços, durações e preços.',
    status: 'Disponível',
    icone: Sparkles,
    imagem: '/brand/salao-beleza-barbergold.jpg',
    imagemAlt: 'Cabeleireira realizando escova em cliente em salão de beleza moderno',
    beneficios: [
      { nome: 'Gestão de agenda online', status: 'Disponível' },
      { nome: 'Cálculo e repasse de comissões (sem Pix automático)', status: 'Disponível' },
      { nome: 'Pagamento automático de comissões via Pix/TED', status: 'Planejada' },
      { nome: 'Fluxo de caixa automatizado', status: 'Disponível' },
    ],
  },
  {
    id: 'painel-admin',
    etapa: 'Operação diária',
    titulo: 'Painel administrativo completo',
    descricao:
      'Acompanhe atendimentos, conclua ou cancele horários e gerencie serviços, preços, durações e expediente semanal em um só lugar.',
    status: 'Disponível',
    icone: ShieldCheck,
    imagem: '/brand/painel-admin-barbergold.jpg',
    imagemAlt: 'Gestora acompanhando a agenda no painel administrativo BarberGold',
    beneficios: [
      { nome: 'Painel administrativo com agenda e status de atendimentos', status: 'Disponível' },
      { nome: 'Cadastro de serviços, preços, durações e expediente semanal', status: 'Disponível' },
      { nome: 'Gestão centralizada de barbearias e auditoria na plataforma', status: 'Disponível' },
      { nome: 'Relatórios financeiros avançados, fechamento de caixa e PDF', status: 'Disponível' },
      { nome: 'Acessos Gestor, Recepção e Profissional', status: 'Disponível' },
    ],
  },
  {
    id: 'gestao-equipe',
    etapa: 'Equipe e escala',
    titulo: 'Gestão de profissionais',
    descricao:
      'Cadastre e organize sua equipe com agendas independentes por barbeiro e reagendamento assistido quando houver imprevistos.',
    status: 'Disponível',
    icone: Users,
    imagem: '/brand/gestao-profissionais-barbergold.jpg',
    imagemAlt: 'Equipe de barbeiros analisando a agenda da barbearia em um tablet',
    beneficios: [
      { nome: 'Cadastro, ativação e organização de profissionais', status: 'Disponível' },
      { nome: 'Agenda individual por profissional sem sobreposição', status: 'Disponível' },
      { nome: 'Cálculo de comissões e repasses por profissional', status: 'Disponível' },
      { nome: 'Acessos separados Gestor / Recepção / Profissional', status: 'Disponível' },
    ],
  },
  {
    id: 'identidade-propria',
    etapa: 'Marca e presença',
    titulo: 'Página exclusiva da barbearia',
    descricao:
      'Endereço próprio (/b/sua-barbearia) com seu nome, logotipo, endereço e telefone, sustentado pela plataforma BarberGold.',
    status: 'Disponível',
    icone: Palette,
    imagem: '/brand/pagina-barbearia-barbergold.jpg',
    imagemAlt: 'Barbeiro sorridente apresentando a página da barbearia no celular',
    beneficios: [
      {
        nome: 'Nome, logotipo e informações da barbearia apresentados ao cliente',
        status: 'Disponível',
      },
      {
        nome: 'Divulgue sua página de agendamento nas redes sociais e pelo WhatsApp',
        status: 'Disponível',
      },
      {
        nome: 'O cliente acessa seus serviços, profissionais e horários disponíveis pela página',
        status: 'Disponível',
      },
    ],
  },
  {
    id: 'lembretes-whatsapp',
    etapa: 'Atendimento e retenção',
    titulo: 'Lembretes via WhatsApp',
    descricao:
      'Notificações automáticas para reduzir faltas, com controle de envio por barbearia. Confirmação na conversa entra em produção quando a Meta API estiver integrada.',
    status: 'Disponível',
    icone: MessageSquare,
    imagem: '/brand/lembretes-whatsapp-barbergold.jpg',
    imagemAlt: 'Cliente sorridente consultando mensagem de lembrete no celular na cadeira da barbearia',
    beneficios: [
      {
        nome: 'Lembretes automáticos via WhatsApp (ativação controlada por barbearia)',
        status: 'Disponível',
      },
      {
        nome: 'Confirmação e remarcação automática por conversa (quando integrado à Meta)',
        status: 'Disponível',
      },
      { nome: 'Pesquisa de satisfação após o atendimento', status: 'Disponível' },
    ],
  },
  {
    id: 'fidelizacao-financeiro',
    etapa: 'Expansão',
    titulo: 'Fidelidade, assinaturas e caixa',
    descricao:
      'Programa de fidelidade, comissões por profissional e fechamento financeiro avançado.',
    status: 'Disponível',
    icone: Crown,
    imagem: '/brand/fidelizacao-financeiro-barbergold.jpg',
    imagemAlt: 'Barbeiro analisando painel de fidelidade e indicadores financeiros em tablet',
    beneficios: [
      { nome: 'Programa de fidelidade e benefícios recorrentes', status: 'Disponível' },
      { nome: 'Comissões, acertos e fechamento financeiro', status: 'Disponível' },
    ],
  },
  {
    id: 'segmento-barbearia',
    etapa: 'Segmento',
    titulo: 'Barbearia',
    descricao:
      'Agendamento rápido para corte, barba e combos com controle individual por barbeiro, expediente próprio e página exclusiva.',
    status: 'Disponível',
    icone: Scissors,
    imagem: '/brand/barbearia-segmento-barbergold.jpg',
    imagemAlt: 'Barbeiro aparando a barba de cliente em barbearia moderna',
    beneficios: [
      { nome: 'Controle de agenda online', status: 'Disponível' },
      { nome: 'Página exclusiva da barbearia', status: 'Disponível' },
      { nome: 'Rodízio de profissionais', status: 'Planejada' },
    ],
  },
]

function classeBadgeStatus(status: StatusOferta): string {
  if (status === 'Disponível') {
    return 'border-brand-gold/35 bg-brand-gold/15 text-brand-gold'
  }
  if (status === 'Em desenvolvimento') {
    return 'border-border bg-surface-elevated text-foreground/90'
  }
  return 'border-border bg-surface-subtle text-text-subtle'
}

/** Âncoras do menu → card inicial do carrossel. */
const ANCORA_PARA_INDICE: Record<string, string> = {
  // Tela principal / seção soluções: sempre Agendamento online
  '': 'agendamento-online',
  topo: 'agendamento-online',
  planos: 'agendamento-online',
  solucoes: 'agendamento-online',
  'agendamento-online': 'agendamento-online',
  'salao-de-beleza': 'salao-de-beleza',
  'lembretes-whatsapp': 'lembretes-whatsapp',
  // Trio masculino: gestão de profissionais + página da barbearia + lembretes
  barbearia: 'gestao-equipe',
}

const HASHES_SEM_ROLAR_SECAO = new Set(['', 'topo', 'planos'])

export function CarrosselSolucoes() {
  const total = OFERTAS_SOLUCOES.length
  const maxIndiceDesktop = Math.max(0, total - 3)
  const [indiceDesktop, setIndiceDesktop] = useState(0)
  const [indiceMobile, setIndiceMobile] = useState(0)
  const trilhoMobileRef = useRef<HTMLDivElement | null>(null)

  function navegarDesktop(direcao: -1 | 1) {
    setIndiceDesktop((atual) => Math.max(0, Math.min(maxIndiceDesktop, atual + direcao)))
  }

  function rolarParaCardMobile(indice: number, suave = true) {
    const limitado = Math.max(0, Math.min(total - 1, indice))
    setIndiceMobile(limitado)
    const trilho = trilhoMobileRef.current
    if (!trilho || trilho.clientWidth === 0) return
    trilho.scrollTo({
      left: limitado * trilho.clientWidth,
      behavior: suave ? 'smooth' : 'auto',
    })
  }

  function irParaOferta(idOferta: string, rolarSecao = true) {
    const indice = OFERTAS_SOLUCOES.findIndex((oferta) => oferta.id === idOferta)
    if (indice < 0) return
    // Desktop: primeiro card = início do carrossel (Agendamento + próximos)
    setIndiceDesktop(indice === 0 ? 0 : Math.min(maxIndiceDesktop, indice))
    if (rolarSecao) {
      document.getElementById('solucoes')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    window.requestAnimationFrame(() => {
      rolarParaCardMobile(indice, rolarSecao)
      // Garante o snap no mobile após o layout estabilizar
      window.setTimeout(() => rolarParaCardMobile(indice, false), 50)
    })
  }

  function aplicarAncora() {
    if (typeof window === 'undefined') return
    const hash = window.location.hash.replace(/^#/, '')
    const idOferta = ANCORA_PARA_INDICE[hash] ?? hash
    const ofertaValida = OFERTAS_SOLUCOES.some((oferta) => oferta.id === idOferta)
    // Qualquer âncora fora do carrossel (ou vazia) volta ao Agendamento online
    const destino = ofertaValida ? idOferta : 'agendamento-online'
    const rolarSecao = !HASHES_SEM_ROLAR_SECAO.has(hash)
    irParaOferta(destino, rolarSecao)
  }

  useEffect(() => {
    aplicarAncora()
    window.addEventListener('hashchange', aplicarAncora)
    return () => window.removeEventListener('hashchange', aplicarAncora)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- âncora só na montagem/hash
  }, [])

  function aoRolarMobile() {
    const trilho = trilhoMobileRef.current
    if (!trilho || trilho.clientWidth === 0) return
    const novoIndice = Math.round(trilho.scrollLeft / trilho.clientWidth)
    if (novoIndice !== indiceMobile) {
      setIndiceMobile(Math.max(0, Math.min(total - 1, novoIndice)))
    }
  }

  const cardsVisiveisDesktop = OFERTAS_SOLUCOES.slice(indiceDesktop, indiceDesktop + 3)

  return (
    <section id="solucoes" className="flex flex-col gap-6 scroll-mt-24">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex flex-col items-center gap-2">
          <span className="font-heading text-[13px] font-bold tracking-wider text-brand-gold uppercase sm:text-sm">
            Soluções BarberGold
          </span>
          <h2 className="font-heading text-[clamp(1.875rem,3vw,2.5rem)] leading-[1.15] font-bold tracking-tight text-foreground">
            Soluções para cada etapa da sua barbearia
          </h2>
          <p className="mx-auto max-w-2xl text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-muted-foreground">
            Recursos organizados por momento da operação — com transparência sobre o que já está
            disponível hoje e o que segue no roadmap da plataforma.
          </p>
        </div>

        {/* Controles de navegação no desktop (3 cartões por vez) */}
        <div className="hidden items-center justify-center gap-2 lg:flex">
          <button
            type="button"
            onClick={() => navegarDesktop(-1)}
            disabled={indiceDesktop === 0}
            aria-label="Ver soluções anteriores"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-subtle text-foreground transition hover:border-brand-gold/40 hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => navegarDesktop(1)}
            disabled={indiceDesktop >= maxIndiceDesktop}
            aria-label="Ver próximas soluções"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-subtle text-foreground transition hover:border-brand-gold/40 hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Desktop: exatamente 3 cartões por vez */}
      <div className="hidden gap-5 lg:grid lg:grid-cols-3">
        {cardsVisiveisDesktop.map((oferta) => (
          <CardSolucao key={oferta.id} oferta={oferta} />
        ))}
      </div>

      {/* Indicadores no desktop */}
      <div className="hidden items-center justify-center gap-2 lg:flex" aria-hidden="true">
        {Array.from({ length: maxIndiceDesktop + 1 }).map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setIndiceDesktop(idx)}
            className={`h-2 rounded-full transition-all ${
              idx === indiceDesktop
                ? 'w-7 bg-brand-gold'
                : 'w-2 bg-border hover:bg-muted-foreground/50'
            }`}
          />
        ))}
      </div>

      {/* Celular e tablet: 1 cartão por vez com navegação por toque (scroll-snap) */}
      <div className="flex flex-col gap-3 lg:hidden">
        <div
          ref={trilhoMobileRef}
          onScroll={aoRolarMobile}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Carrossel de soluções BarberGold"
        >
          {OFERTAS_SOLUCOES.map((oferta) => (
            <div
              key={oferta.id}
              id={oferta.id}
              className="w-full shrink-0 snap-center scroll-mt-28"
            >
              <CardSolucao oferta={oferta} />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center gap-4">
          <div className="flex items-center gap-1.5">
            {OFERTAS_SOLUCOES.map((oferta, idx) => (
              <button
                key={oferta.id}
                type="button"
                onClick={() => rolarParaCardMobile(idx)}
                aria-label={`Ir para solução ${idx + 1}: ${oferta.titulo}`}
                className={`h-2 rounded-full transition-all ${
                  idx === indiceMobile ? 'w-6 bg-brand-gold' : 'w-2 bg-border'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => rolarParaCardMobile(indiceMobile - 1)}
              disabled={indiceMobile === 0}
              aria-label="Solução anterior"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-subtle text-foreground transition hover:border-brand-gold/40 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => rolarParaCardMobile(indiceMobile + 1)}
              disabled={indiceMobile >= total - 1}
              aria-label="Próxima solução"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-subtle text-foreground transition hover:border-brand-gold/40 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function CardSolucao({ oferta }: { oferta: OfertaSolucao }) {
  const Icone = oferta.icone
  const isFotoPessoa =
    oferta.imagem?.includes('login-barbergold') ||
    oferta.imagem?.includes('painel-admin-barbergold')

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:border-brand-gold/30">
      {/* Cabeçalho visual padronizado na proporção 1.53:1 */}
      <div
        style={{ aspectRatio: '1.53 / 1' }}
        className="relative flex w-full items-center justify-center overflow-hidden border-b border-border bg-gradient-to-br from-surface-subtle via-surface-elevated to-background"
      >
        {oferta.imagem ? (
          <>
            <img
              src={oferta.imagem}
              alt={oferta.imagemAlt ?? oferta.titulo}
              className={`h-full w-full object-cover ${
                isFotoPessoa ? 'object-[50%_20%]' : 'object-center'
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/70 via-background/15 to-transparent"
            />
          </>
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-gold/25 bg-card/90 text-brand-gold shadow-sm">
            <Icone className="h-8 w-8" />
          </div>
        )}

        <span
          className={`font-heading absolute top-3 right-3 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold backdrop-blur-sm ${classeBadgeStatus(
            oferta.status,
          )}`}
        >
          {oferta.status}
        </span>
      </div>

      {/* Corpo do cartão */}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="font-heading text-[13px] font-semibold tracking-wider text-brand-gold uppercase">
          {oferta.etapa}
        </span>
        <h3 className="font-heading text-[clamp(1.25rem,1.5vw,1.375rem)] leading-snug font-bold tracking-tight text-foreground">
          {oferta.titulo}
        </h3>
        <p className="text-base leading-relaxed text-muted-foreground">{oferta.descricao}</p>

        {oferta.beneficios && oferta.beneficios.length > 0 ? (
          <ul className="mt-2 flex flex-col divide-y divide-border/60 border-t border-border/60 pt-1">
            {oferta.beneficios.map((beneficio) => (
              <li
                key={beneficio.nome}
                className="flex items-start justify-between gap-2 py-2.5 text-sm first:pt-2 last:pb-0"
              >
                <div className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-2 w-2 shrink-0 rotate-45 rounded-[1px] bg-brand-gold"
                  />
                  <span className="leading-relaxed text-foreground/90">{beneficio.nome}</span>
                </div>
                <span
                  className={`font-heading shrink-0 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${classeBadgeStatus(
                    beneficio.status,
                  )}`}
                >
                  {beneficio.status}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  )
}
