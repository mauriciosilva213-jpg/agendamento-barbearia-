'use client'

import { CalendarCheck, Clock, Menu, Phone, Search, ShieldCheck, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { carregarTelefoneContato } from '@/app/acoes'
import { TELEFONE_CONTATO_INICIAL } from '@/constants/barbearia'
import {
  BARBEARIA_PADRAO_PUBLICA,
  chaveStorageDaBarbearia,
  rotasDaBarbearia,
} from '@/lib/tenant'
import type { BarbeariaPublica } from '@/models/tipos'
import { apenasDigitos, formatarTelefone, telefoneValido } from '@/utils/telefone'

export const CHAVE_CLIENTE_INICIAL = 'barbershop_cliente_inicial'

function iniciaisDaBarbearia(nome: string): string {
  const palavras = nome
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0)
  if (palavras.length === 0) return 'BG'
  if (palavras.length === 1) return palavras[0].slice(0, 2).toUpperCase()
  return `${palavras[0][0]}${palavras[palavras.length - 1][0]}`.toUpperCase()
}

export function PaginaInicial({
  barbearia = BARBEARIA_PADRAO_PUBLICA,
}: {
  barbearia?: BarbeariaPublica
}) {
  const router = useRouter()
  const rotas = rotasDaBarbearia(barbearia.slug)
  const chaveCliente = chaveStorageDaBarbearia(CHAVE_CLIENTE_INICIAL, barbearia.id)
  const itensMenu = [
    { href: rotas.agendar, rotulo: 'Agendar horário', icone: CalendarCheck },
    { href: rotas.consultar, rotulo: 'Meus horários', icone: Clock },
    { href: rotas.admin, rotulo: 'Administração', icone: ShieldCheck },
  ]
  const [menuAberto, setMenuAberto] = useState(false)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [telefoneContato, setTelefoneContato] = useState<string>(TELEFONE_CONTATO_INICIAL)
  const [erro, setErro] = useState('')

  useEffect(() => {
    carregarTelefoneContato(barbearia.slug)
      .then((valor) => {
        if (valor) setTelefoneContato(valor)
      })
      .catch(() => {
        // mantém o telefone padrão caso falhe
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
  }, [barbearia.slug, chaveCliente])

  function atualizarTelefone(valor: string) {
    const digitos = apenasDigitos(valor).slice(0, 11)
    setTelefone(digitos.length >= 10 ? formatarTelefone(digitos) : digitos)
    if (erro) setErro('')
  }

  function acessarAgendamento(event: React.FormEvent) {
    event.preventDefault()
    const nomeLimpo = nome.trim()

    if (!nomeLimpo) {
      setErro('Informe seu nome para continuar.')
      return
    }
    if (!telefoneValido(telefone)) {
      setErro('Informe um telefone válido com DDD (10 ou 11 dígitos).')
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
    <div className="relative flex min-h-screen items-center justify-center bg-[#25232B] px-4 py-6 text-white">
      {/* Container principal estilo app mobile da referência */}
      <div className="relative flex w-full max-w-sm flex-col overflow-hidden rounded-[2rem] border border-white/14 bg-[#393640] shadow-2xl">
        {/* Reflexo sutil diagonal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.05] via-transparent to-black/25"
        />

        {/* Barra superior: Menu hambúrguer + Logo BarberGold + Busca (Meus horários) */}
        <header className="relative z-20 flex items-center justify-between gap-2 px-6 pt-6 pb-2">
          <button
            type="button"
            onClick={() => setMenuAberto((aberto) => !aberto)}
            aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuAberto}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#EBA33C] transition hover:bg-white/10"
          >
            {menuAberto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <div className="flex flex-1 items-center justify-center px-2">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt="BarberGold Gestão Inteligente"
              className="h-10 w-auto max-w-full object-contain"
            />
          </div>

          <Link
            href={rotas.consultar}
            aria-label="Consultar meus horários"
            title="Meus horários"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white/85 transition hover:bg-white/10 hover:text-white"
          >
            <Search className="h-5 w-5" />
          </Link>
        </header>

        {/* Menu suspenso */}
        {menuAberto && (
          <nav
            aria-label="Menu principal"
            className="relative z-20 mx-5 mb-2 rounded-2xl border border-[#EBA33C]/35 bg-[#25232B]/95 p-2 shadow-lg backdrop-blur"
          >
            {itensMenu.map((item) => {
              const Icone = item.icone
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuAberto(false)}
                  className="font-heading flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/90 transition hover:bg-[#EBA33C]/15 hover:text-[#EBA33C]"
                >
                  <Icone className="h-4 w-4 text-[#EBA33C]" />
                  <span>{item.rotulo}</span>
                </Link>
              )
            })}
          </nav>
        )}

        {/* Conteúdo central */}
        <main className="relative z-10 flex flex-1 flex-col items-center px-6 pt-3 pb-8">
          {barbearia.ficticia && (
            <span className="font-heading mb-3 inline-flex items-center rounded-full border border-[#EBA33C]/60 bg-[#25232B] px-3 py-0.5 text-[11px] font-semibold tracking-wider text-[#EBA33C] uppercase">
              Demo
            </span>
          )}

          {/* Linha dourada superior */}
          <div className="pulso-linha mb-6 h-[2px] w-40 bg-gradient-to-r from-transparent via-[#EBA33C] to-transparent" />

          {/* 1 - Logo da barbearia em moldura circular */}
          <div className="pulso-logo relative flex flex-col items-center">
            {/* Detalhes losango dourados */}
            <span
              aria-hidden="true"
              className="absolute -top-1 right-5 h-2.5 w-2.5 rotate-45 bg-[#EBA33C]"
            />
            <span
              aria-hidden="true"
              className="absolute top-1/2 -left-2 h-2 w-2 -translate-y-1/2 rotate-45 bg-[#EBA33C]"
            />
            <span
              aria-hidden="true"
              className="absolute right-1 bottom-10 h-2 w-2 rotate-45 bg-[#EBA33C]"
            />

            <div className="flex h-52 w-52 items-center justify-center overflow-hidden rounded-full border border-dashed border-[#EBA33C]/65 bg-[#25232B] p-5 shadow-inner">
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
                <div className="flex flex-col items-center justify-center gap-2 text-center">
                  <span className="font-heading flex h-16 w-16 items-center justify-center rounded-full border border-[#EBA33C]/50 bg-[#393640] text-2xl font-bold tracking-wider text-[#EBA33C]">
                    {iniciaisDaBarbearia(barbearia.nome)}
                  </span>
                  <span className="font-heading line-clamp-2 text-sm font-bold tracking-wide text-white">
                    {barbearia.nome}
                  </span>
                  <span className="text-[10px] tracking-[0.16em] text-white/55 uppercase">
                    Identidade da barbearia
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Linha dourada inferior + subtítulo */}
          <div className="pulso-linha mt-6 h-[2px] w-40 bg-gradient-to-r from-transparent via-[#EBA33C] to-transparent" />
          <p className="pulso-nome font-heading mt-2.5 text-xs font-semibold tracking-[0.22em] text-[#EBA33C] uppercase italic">
            {barbearia.subtitulo}
          </p>

          {/* 2 - Acesso inicial (Nome e Telefone) */}
          <form onSubmit={acessarAgendamento} className="mt-6 w-full space-y-3">
            <div>
              <label htmlFor="inicio-nome" className="sr-only">
                Seu nome
              </label>
              <input
                id="inicio-nome"
                type="text"
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value)
                  if (erro) setErro('')
                }}
                placeholder="Seu nome"
                autoComplete="name"
                className="w-full rounded-xl border border-white/18 bg-[#25232B] px-4 py-3 text-sm text-white placeholder:text-white/55 focus:border-[#EBA33C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="inicio-telefone" className="sr-only">
                Seu telefone
              </label>
              <input
                id="inicio-telefone"
                type="tel"
                value={telefone}
                onChange={(e) => atualizarTelefone(e.target.value)}
                placeholder="Seu telefone (DDD + número)"
                autoComplete="tel"
                className="w-full rounded-xl border border-white/18 bg-[#25232B] px-4 py-3 text-sm text-white placeholder:text-white/55 focus:border-[#EBA33C] focus:outline-none"
              />
            </div>

            {erro && (
              <p role="alert" className="text-center text-xs text-[#EBA33C]">
                {erro}
              </p>
            )}

            {/* Caixa 1: Agende seu corte (com o botão Agendar horário dentro) */}
            <div className="relative mt-2 overflow-hidden rounded-2xl border border-[#EBA33C]/70 bg-gradient-to-br from-[#25232B] via-[#25232B] to-[#393640] p-5 shadow-lg shadow-black/40">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-[#EBA33C]/12 blur-2xl"
              />
              <div className="relative flex flex-col items-center text-center">
                <h2 className="font-heading text-lg leading-tight font-bold text-white">
                  Agende seu corte
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-white/75">
                  Reserve seu horário para um corte de cabelo ou barba.
                </p>
                <button
                  type="submit"
                  className="font-heading mt-4 w-full rounded-full bg-gradient-to-r from-[#EBA33C] to-[#C58A2B] px-5 py-3 text-sm font-bold text-[#25232B] shadow-lg shadow-[#EBA33C]/20 transition hover:brightness-105 active:scale-[0.99]"
                >
                  Agendar horário
                </button>
              </div>
            </div>
          </form>

          {/* Caixa 2: Consultar meus horários */}
          <section aria-label="Consultar horários" className="mt-4 w-full">
            <div className="relative overflow-hidden rounded-2xl border border-[#EBA33C]/70 bg-gradient-to-br from-[#25232B] via-[#25232B] to-[#393640] p-5 shadow-lg shadow-black/40">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-[#EBA33C]/12 blur-2xl"
              />
              <div className="relative flex flex-col items-center text-center">
                <h2 className="font-heading text-base leading-tight font-extrabold tracking-wide text-white uppercase">
                  Estilo e horários
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-white/75">
                  Já tem agendamento? Acompanhe ou cancele seus horários marcados.
                </p>
                <Link
                  href={rotas.consultar}
                  className="font-heading mt-4 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#EBA33C] to-[#C58A2B] px-5 py-3 text-sm font-bold text-[#25232B] shadow-lg shadow-[#EBA33C]/20 transition hover:brightness-105"
                >
                  Consultar meus horários
                </Link>
              </div>
            </div>
          </section>

          {/* Telefone de contato (editável apenas pelo administrador) */}
          <footer className="mt-5 flex flex-col items-center gap-1 text-center">
            <span className="text-[10px] font-medium tracking-[0.2em] text-white/55 uppercase">
              Contato
            </span>
            <a
              href={`tel:${telefoneContato.replace(/[^\d+]/g, '')}`}
              className="font-heading inline-flex items-center gap-2 rounded-full border border-[#EBA33C]/40 bg-[#25232B]/90 px-4 py-2 text-xs font-semibold text-[#EBA33C] transition hover:border-[#EBA33C] hover:bg-[#EBA33C]/10"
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
