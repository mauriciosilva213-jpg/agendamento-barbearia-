'use client'

import { CalendarCheck, Clock, Menu, Phone, Scissors, Search, ShieldCheck, Star, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { carregarTelefoneContato } from '@/app/acoes'
import { PortfolioVitrine } from '@/components/portfolio-vitrine'
import { useIdioma } from '@/components/provedor-idioma'
import { SeletorIdioma } from '@/components/seletor-idioma'
import { TELEFONE_CONTATO_INICIAL } from '@/constants/barbearia'
import {
  BARBEARIA_PADRAO_PUBLICA,
  chaveStorageDaBarbearia,
  rotasDaBarbearia,
} from '@/lib/tenant'
import type { BarbeariaPublica } from '@/models/tipos'
import { apenasDigitos, formatarTelefone, telefoneValido } from '@/utils/telefone'

export const CHAVE_CLIENTE_INICIAL = 'barbershop_cliente_inicial'

const PREPOSICOES = new Set(['da', 'de', 'do', 'dos', 'das', 'e'])

const PALETAS_AVATAR_BARBEARIA = [
  'from-[#393640] via-[#25232B] to-[#1D1B22]',
  'from-[#3E352B] via-[#25232B] to-[#1C1A20]',
  'from-[#34323D] via-[#282530] to-[#1D1B22]',
  'from-[#3B332A] via-[#27242C] to-[#1C1A20]',
] as const

function hashSlug(texto: string): number {
  let hash = 0
  for (let i = 0; i < texto.length; i++) {
    hash = (hash * 31 + texto.charCodeAt(i)) >>> 0
  }
  return hash
}

function limparNomeExibicao(nome: string): string {
  return nome.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
}

function iniciaisDaBarbearia(nome: string): string {
  const limpo = limparNomeExibicao(nome)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
  const palavras = limpo
    .split(/\s+/)
    .filter((p) => p.length > 0 && !PREPOSICOES.has(p.toLowerCase()))
  if (palavras.length === 0) return 'BG'
  if (palavras.length === 1) return palavras[0].slice(0, 2).toUpperCase()
  return `${palavras[0][0]}${palavras[palavras.length - 1][0]}`.toUpperCase()
}

export function PaginaInicial({
  barbearia = BARBEARIA_PADRAO_PUBLICA,
}: {
  barbearia?: BarbeariaPublica
}) {
  const { vitrine } = useIdioma()
  const v = vitrine
  const router = useRouter()
  const rotas = rotasDaBarbearia(barbearia.slug)
  const chaveCliente = chaveStorageDaBarbearia(CHAVE_CLIENTE_INICIAL, barbearia.id)
  const itensMenu = [
    { href: rotas.agendar, rotulo: v.menu.agendar, icone: CalendarCheck },
    { href: rotas.consultar, rotulo: v.menu.meusHorarios, icone: Clock },
    { href: rotas.admin, rotulo: v.menu.administracao, icone: ShieldCheck },
  ]
  const [menuAberto, setMenuAberto] = useState(false)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [telefoneContato, setTelefoneContato] = useState<string>(TELEFONE_CONTATO_INICIAL)
  const [erro, setErro] = useState('')
  const [redes, setRedes] = useState<{ tipo: string; valor: string; rotulo: string }[]>([])

  useEffect(() => {
    carregarTelefoneContato(barbearia.slug)
      .then((valor) => {
        if (valor) setTelefoneContato(valor)
      })
      .catch(() => {
        // mantém o telefone padrão caso falhe
      })
    void fetch(
      `/api/divulgacao/perfil-publico?barbeariaId=${encodeURIComponent(barbearia.id)}`,
      { cache: 'no-store' },
    )
      .then(async (resposta) => {
        if (!resposta.ok) return
        const dados = (await resposta.json()) as {
          ok?: boolean
          perfil?: { redes?: { tipo: string; valor: string; rotulo: string }[] }
        }
        if (dados.ok && Array.isArray(dados.perfil?.redes)) setRedes(dados.perfil.redes)
      })
      .catch(() => {
        // vitrine segue sem redes
      })
    try {
      const salvo = window.localStorage.getItem(chaveCliente)
      if (!salvo) return
      const dados = JSON.parse(salvo) as { nome?: string; telefone?: string }
      if (dados.nome) setNome(dados.nome)
      if (dados.telefone) setTelefone(dados.telefone)
    } catch {
      // ignora erro de leitura do storage
    }
  }, [barbearia.slug, barbearia.id, chaveCliente])

  function hrefRede(tipo: string, valor: string) {
    const limpo = valor.trim()
    if (/^https?:\/\//i.test(limpo)) return limpo
    if (tipo === 'instagram') return `https://instagram.com/${limpo.replace(/^@/, '')}`
    if (tipo === 'facebook') return `https://facebook.com/${limpo.replace(/^@/, '')}`
    if (tipo === 'tiktok') return `https://tiktok.com/@${limpo.replace(/^@/, '')}`
    if (tipo === 'youtube') return `https://youtube.com/${limpo.replace(/^@/, '')}`
    if (tipo === 'whatsapp') {
      const digitos = limpo.replace(/\D/g, '')
      return digitos ? `https://wa.me/${digitos}` : limpo
    }
    return limpo.startsWith('http') ? limpo : `https://${limpo}`
  }

  function atualizarTelefone(valor: string) {
    const digitos = apenasDigitos(valor).slice(0, 11)
    setTelefone(digitos.length >= 10 ? formatarTelefone(digitos) : digitos)
    if (erro) setErro('')
  }

  function acessarAgendamento(event: React.FormEvent) {
    event.preventDefault()
    const nomeLimpo = nome.trim()

    if (!nomeLimpo) {
      setErro(v.inicio.erroNome)
      return
    }
    if (!telefoneValido(telefone)) {
      setErro(v.inicio.erroTelefone)
      return
    }

    try {
      window.localStorage.setItem(
        chaveCliente,
        JSON.stringify({
          nome: nomeLimpo,
          telefone: formatarTelefone(telefone),
        }),
      )
    } catch {
      // ignora erro de escrita
    }

    router.push(rotas.agendar)
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-6 text-foreground">
      {/* Container principal estilo app mobile da referência */}
      <div className="relative flex w-full max-w-sm flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-lg shadow-black/20">
        {/* Reflexo sutil diagonal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-white/[0.03] via-transparent to-black/10"
        />

        {/* Barra superior: Menu hambúrguer + Logo BarberGold + Busca (Meus horários) */}
        <header className="relative z-20 flex items-center justify-between gap-2 px-6 pt-6 pb-2">
          <button
            type="button"
            onClick={() => setMenuAberto((aberto) => !aberto)}
            aria-label={menuAberto ? v.menu.fechar : v.menu.abrir}
            aria-expanded={menuAberto}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand-gold transition hover:bg-surface-elevated/70"
          >
            {menuAberto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-2">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt="BarberGold Gestão Inteligente"
              className="h-10 w-auto max-w-full object-contain"
            />
            <SeletorIdioma />
          </div>

          <Link
            href={rotas.consultar}
            aria-label={v.menu.consultarAria}
            title={v.menu.meusHorarios}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-surface-elevated/70 hover:text-foreground"
          >
            <Search className="h-5 w-5" />
          </Link>
        </header>

        {/* Menu suspenso */}
        {menuAberto && (
          <nav
            aria-label={v.menu.principal}
            className="relative z-20 mx-5 mb-2 rounded-2xl border border-brand-gold/25 bg-surface-subtle/95 p-2 shadow-md shadow-black/15 backdrop-blur-sm"
          >
            {itensMenu.map((item) => {
              const Icone = item.icone
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuAberto(false)}
                  className="font-heading flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/90 transition hover:bg-brand-gold/10 hover:text-brand-gold"
                >
                  <Icone className="h-4 w-4 text-brand-gold" />
                  <span>{item.rotulo}</span>
                </Link>
              )
            })}
          </nav>
        )}

        {/* Conteúdo central */}
        <main className="relative z-10 flex flex-1 flex-col items-center px-6 pt-3 pb-8">
          {barbearia.ficticia && (
            <span className="font-heading mb-3 inline-flex items-center rounded-full border border-brand-gold/40 bg-surface-subtle px-3 py-0.5 text-[11px] font-semibold tracking-wider text-brand-gold uppercase">
              {v.inicio.demo}
            </span>
          )}

          {/* Linha dourada superior */}
          <div className="pulso-linha mb-6 h-[1.5px] w-40 bg-gradient-to-r from-transparent via-brand-gold/75 to-transparent" />

          {/* 1 - Logo da barbearia em moldura circular */}
          <div className="pulso-logo relative flex flex-col items-center">
            {/* Detalhes losango dourados */}
            <span
              aria-hidden="true"
              className="absolute -top-1 right-5 h-2 w-2 rotate-45 bg-brand-gold/75"
            />
            <span
              aria-hidden="true"
              className="absolute top-1/2 -left-2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-brand-gold/70"
            />
            <span
              aria-hidden="true"
              className="absolute right-1 bottom-10 h-1.5 w-1.5 rotate-45 bg-brand-gold/70"
            />

            <div className="flex h-52 w-52 items-center justify-center overflow-hidden rounded-full border border-dashed border-brand-gold/35 bg-surface-subtle p-5">
              {barbearia.logoUrl ? (
                <img
                  src={barbearia.logoUrl}
                  alt={barbearia.nome}
                  className={
                    barbearia.logoUrl === '/logo-jg-barbearia.png'
                      ? 'h-full w-full object-contain mix-blend-screen'
                      : 'h-full w-full object-contain'
                  }
                />
              ) : (
                <div
                  aria-label={`Avatar de ${barbearia.nome}`}
                  className={`flex h-full w-full flex-col items-center justify-center rounded-full border-2 border-[#EBA33C]/65 bg-gradient-to-br p-4 text-center shadow-inner ${
                    PALETAS_AVATAR_BARBEARIA[
                      hashSlug(barbearia.slug || barbearia.nome) % PALETAS_AVATAR_BARBEARIA.length
                    ]
                  }`}
                >
                  <Scissors className="mb-1.5 h-5 w-5 text-[#EBA33C]/90" aria-hidden="true" />
                  <span className="font-heading text-4xl leading-none font-extrabold tracking-wider text-[#EBA33C]">
                    {iniciaisDaBarbearia(barbearia.nome)}
                  </span>
                  <span className="mt-2 h-[1.5px] w-14 bg-gradient-to-r from-transparent via-[#EBA33C]/70 to-transparent" />
                  <span className="font-heading mt-2 line-clamp-2 px-2 text-xs font-semibold tracking-wide text-white/95">
                    {limparNomeExibicao(barbearia.nome) || barbearia.nome}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Linha dourada inferior + subtítulo */}
          <div className="pulso-linha mt-6 h-[1.5px] w-40 bg-gradient-to-r from-transparent via-brand-gold/75 to-transparent" />
          <p className="pulso-nome font-heading mt-2.5 text-xs font-semibold tracking-[0.22em] text-brand-gold/90 uppercase italic">
            {barbearia.subtitulo}
          </p>

          {redes.length > 0 ? (
            <nav
              aria-label={v.inicio.redesAria}
              className="mt-4 flex flex-wrap items-center justify-center gap-2"
            >
              {redes.map((rede) => (
                <a
                  key={`${rede.tipo}-${rede.valor}`}
                  href={hrefRede(rede.tipo, rede.valor)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-brand-gold/30 bg-surface-subtle px-3 py-1 text-[11px] font-semibold tracking-wide text-brand-gold uppercase transition hover:border-brand-gold/55 hover:bg-brand-gold/10"
                >
                  {rede.rotulo?.trim() || rede.tipo}
                </a>
              ))}
            </nav>
          ) : null}

          {/* 2 - Acesso inicial (Nome e Telefone) */}
          <form onSubmit={acessarAgendamento} className="mt-6 w-full space-y-3">
            <div>
              <label htmlFor="inicio-nome" className="sr-only">
                {v.inicio.seuNome}
              </label>
              <input
                id="inicio-nome"
                type="text"
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value)
                  if (erro) setErro('')
                }}
                placeholder={v.inicio.seuNome}
                autoComplete="name"
                className="w-full rounded-xl border border-input bg-surface-subtle px-4 py-3 text-sm text-foreground placeholder:text-text-subtle focus:border-brand-gold/60 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="inicio-telefone" className="sr-only">
                {v.inicio.seuTelefone}
              </label>
              <input
                id="inicio-telefone"
                type="tel"
                value={telefone}
                onChange={(e) => atualizarTelefone(e.target.value)}
                placeholder={v.inicio.placeholderTelefone}
                autoComplete="tel"
                className="w-full rounded-xl border border-input bg-surface-subtle px-4 py-3 text-sm text-foreground placeholder:text-text-subtle focus:border-brand-gold/60 focus:outline-none"
              />
            </div>

            {erro && (
              <p role="alert" className="text-center text-xs text-brand-gold">
                {erro}
              </p>
            )}

            {/* Caixa 1: Agende seu corte (com o botão Agendar horário dentro) */}
            <div className="relative mt-2 overflow-hidden rounded-2xl border border-brand-gold/25 bg-surface-subtle p-5 shadow-sm">
              <div className="relative flex flex-col items-center text-center">
                <h2 className="font-heading text-lg leading-tight font-bold text-foreground">
                  {v.inicio.agendeTitulo}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {v.inicio.agendeDesc}
                </p>
                <button
                  type="submit"
                  className="font-heading mt-4 w-full rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-5 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 active:scale-[0.99]"
                >
                  {v.inicio.agendarHorario}
                </button>
              </div>
            </div>
          </form>

          {/* Caixa 2: Consultar meus horários */}
          <section aria-label={v.menu.consultarAria} className="mt-4 w-full">
            <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-subtle p-5 shadow-sm">
              <div className="relative flex flex-col items-center text-center">
                <h2 className="font-heading text-base leading-tight font-extrabold tracking-wide text-foreground uppercase">
                  {v.inicio.estiloTitulo}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {v.inicio.estiloDesc}
                </p>
                <Link
                  href={rotas.consultar}
                  className="font-heading mt-4 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-5 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105"
                >
                  {v.inicio.consultarHorarios}
                </Link>
              </div>
            </div>
          </section>

          {/* Caixa 3: Avaliar atendimento concluído */}
          <section aria-label={v.inicio.avaliarAtendimento} className="mt-4 w-full">
            <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-subtle p-5 shadow-sm">
              <div className="relative flex flex-col items-center text-center">
                <span className="mb-2 inline-flex size-9 items-center justify-center rounded-full border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
                  <Star className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="font-heading text-base leading-tight font-extrabold tracking-wide text-foreground uppercase">
                  {v.inicio.avaliarTitulo}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {v.inicio.avaliarDesc}
                </p>
                <Link
                  href={rotas.consultar}
                  className="font-heading mt-4 inline-flex w-full items-center justify-center rounded-full border border-brand-gold/40 bg-card px-5 py-3 text-sm font-bold text-brand-gold transition hover:bg-brand-gold/10"
                >
                  {v.inicio.avaliarAtendimento}
                </Link>
              </div>
            </div>
          </section>

          <PortfolioVitrine barbeariaSlug={barbearia.slug} rotaAgendar={rotas.agendar} />

          {/* Telefone de contato (editável apenas pelo administrador) */}
          <footer className="mt-5 flex flex-col items-center gap-1 text-center">
            <span className="text-[10px] font-medium tracking-[0.2em] text-text-subtle uppercase">
              {v.inicio.contato}
            </span>
            <a
              href={`tel:${telefoneContato.replace(/[^\d+]/g, '')}`}
              className="font-heading inline-flex items-center gap-2 rounded-full border border-brand-gold/25 bg-surface-subtle px-4 py-2 text-xs font-semibold text-brand-gold transition hover:border-brand-gold/50 hover:bg-brand-gold/10"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{telefoneContato}</span>
            </a>
          </footer>
        </main>
      </div>
    </div>
  )
}
