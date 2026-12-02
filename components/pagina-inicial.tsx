'use client'

import { CalendarCheck, Clock, Menu, Phone, Search, ShieldCheck, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { carregarTelefoneContato } from '@/app/acoes'
import { TELEFONE_CONTATO_INICIAL } from '@/constants/barbearia'
import { apenasDigitos, formatarTelefone, telefoneValido } from '@/utils/telefone'

export const CHAVE_CLIENTE_INICIAL = 'barbershop_cliente_inicial'

const ITENS_MENU = [
  { href: '/agendar', rotulo: 'Agendar horário', icone: CalendarCheck },
  { href: '/consultar', rotulo: 'Meus horários', icone: Clock },
  { href: '/admin', rotulo: 'Administração', icone: ShieldCheck },
]

export function PaginaInicial() {
  const router = useRouter()
  const [menuAberto, setMenuAberto] = useState(false)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [telefoneContato, setTelefoneContato] = useState<string>(TELEFONE_CONTATO_INICIAL)
  const [erro, setErro] = useState('')

  useEffect(() => {
    carregarTelefoneContato()
      .then((valor) => {
        if (valor) setTelefoneContato(valor)
      })
      .catch(() => {
        // mantém o telefone padrão caso falhe
      })
    try {
      const salvo = window.localStorage.getItem(CHAVE_CLIENTE_INICIAL)
      if (!salvo) return
      const dados = JSON.parse(salvo) as { nome?: string; telefone?: string }
      if (dados.nome) setNome(dados.nome)
      if (dados.telefone) setTelefone(dados.telefone)
    } catch {
      // ignora erro de leitura do storage
    }
  }, [])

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
        CHAVE_CLIENTE_INICIAL,
        JSON.stringify({
          nome: nomeLimpo,
          telefone: formatarTelefone(telefone),
        }),
      )
    } catch {
      // ignora erro de escrita
    }

    router.push('/agendar')
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#1b1922] px-4 py-6 text-white">
      {/* Container principal estilo app mobile da referência */}
      <div className="relative flex w-full max-w-sm flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#2e2b36] shadow-2xl">
        {/* Reflexo sutil diagonal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.06] via-transparent to-black/25"
        />

        {/* Barra superior: Menu hambúrguer + Logo BarberGold + Busca (Meus horários) */}
        <header className="relative z-20 flex items-center justify-between gap-2 px-6 pt-6 pb-2">
          <button
            type="button"
            onClick={() => setMenuAberto((aberto) => !aberto)}
            aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuAberto}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#e69b38] transition hover:bg-white/10"
          >
            {menuAberto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <div className="flex items-center justify-center rounded-xl border border-[#C58A2B] bg-[#38353F]/60 px-3 py-1.5 shadow-sm shadow-[#C58A2B]/20">
            <img
              src="/logo-barbergold-horizontal.png"
              alt="BarberGold Gestão Inteligente"
              className="h-8 w-auto max-w-[185px] object-contain"
            />
          </div>

          <Link
            href="/consultar"
            aria-label="Consultar meus horários"
            title="Meus horários"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <Search className="h-5 w-5" />
          </Link>
        </header>

        {/* Menu suspenso */}
        {menuAberto && (
          <nav
            aria-label="Menu principal"
            className="relative z-20 mx-5 mb-2 rounded-2xl border border-[#e69b38]/30 bg-[#23202a]/95 p-2 shadow-lg backdrop-blur"
          >
            {ITENS_MENU.map((item) => {
              const Icone = item.icone
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuAberto(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/90 transition hover:bg-[#e69b38]/15 hover:text-[#f3b55a]"
                >
                  <Icone className="h-4 w-4 text-[#e69b38]" />
                  <span>{item.rotulo}</span>
                </Link>
              )
            })}
          </nav>
        )}

        {/* Conteúdo central */}
        <main className="relative z-10 flex flex-1 flex-col items-center px-6 pt-3 pb-8">
          {/* Linha dourada superior */}
          <div className="pulso-linha mb-6 h-[2px] w-40 bg-gradient-to-r from-transparent via-[#e69b38] to-transparent" />

          {/* 1 - Logo da barbearia em moldura circular */}
          <div className="pulso-logo relative flex flex-col items-center">
            {/* Detalhes losango dourados */}
            <span
              aria-hidden="true"
              className="absolute -top-1 right-5 h-2.5 w-2.5 rotate-45 bg-[#e69b38]"
            />
            <span
              aria-hidden="true"
              className="absolute top-1/2 -left-2 h-2 w-2 -translate-y-1/2 rotate-45 bg-[#e69b38]"
            />
            <span
              aria-hidden="true"
              className="absolute right-1 bottom-10 h-2 w-2 rotate-45 bg-[#e69b38]"
            />

            <div className="flex h-52 w-52 items-center justify-center overflow-hidden rounded-full border border-dashed border-[#e69b38]/60 bg-[#24212c] p-5 shadow-inner">
              <img
                src="/logo-jg-barbearia.png"
                alt="João Guilherme Barbearia"
                className="h-full w-full object-contain mix-blend-screen"
              />
            </div>
          </div>

          {/* Linha dourada inferior + subtítulo */}
          <div className="pulso-linha mt-6 h-[2px] w-40 bg-gradient-to-r from-transparent via-[#e69b38] to-transparent" />
          <p className="pulso-nome mt-2.5 text-xs font-medium tracking-[0.22em] text-[#e69b38] uppercase italic">
            João Guilherme · Barbearia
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
                className="w-full rounded-xl border border-white/15 bg-[#23202a] px-4 py-3 text-sm text-white placeholder:text-white/45 focus:border-[#e69b38] focus:outline-none"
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
                className="w-full rounded-xl border border-white/15 bg-[#23202a] px-4 py-3 text-sm text-white placeholder:text-white/45 focus:border-[#e69b38] focus:outline-none"
              />
            </div>

            {erro && (
              <p role="alert" className="text-center text-xs text-amber-300">
                {erro}
              </p>
            )}

            {/* Caixa 1: Agende seu corte (com o botão Agendar horário dentro) */}
            <div className="relative mt-2 overflow-hidden rounded-2xl border border-[#e69b38]/75 bg-gradient-to-br from-[#23202a] via-[#1b1922] to-[#26222e] p-5 shadow-lg shadow-black/40">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-[#e69b38]/10 blur-2xl"
              />
              <div className="relative flex flex-col items-center text-center">
                <h2 className="text-lg leading-tight font-semibold text-white">
                  Agende seu corte
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-white/65">
                  Reserve seu horário para um corte de cabelo ou barba.
                </p>
                <button
                  type="submit"
                  className="mt-4 w-full rounded-full bg-gradient-to-r from-[#e69b38] to-[#f0ad4e] px-5 py-3 text-sm font-semibold text-[#1b1922] shadow-lg shadow-[#e69b38]/25 transition hover:brightness-105 active:scale-[0.99]"
                >
                  Agendar horário
                </button>
              </div>
            </div>
          </form>

          {/* Caixa 2: Consultar meus horários */}
          <section aria-label="Consultar horários" className="mt-4 w-full">
            <div className="relative overflow-hidden rounded-2xl border border-[#e69b38]/75 bg-gradient-to-br from-[#23202a] via-[#1b1922] to-[#26222e] p-5 shadow-lg shadow-black/40">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-[#e69b38]/10 blur-2xl"
              />
              <div className="relative flex flex-col items-center text-center">
                <h2 className="text-base leading-tight font-extrabold tracking-wide text-white uppercase">
                  Estilo e horários
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-white/65">
                  Já tem agendamento? Acompanhe ou cancele seus horários marcados.
                </p>
                <Link
                  href="/consultar"
                  className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#e69b38] to-[#f0ad4e] px-5 py-3 text-sm font-semibold text-[#1b1922] shadow-lg shadow-[#e69b38]/25 transition hover:brightness-105"
                >
                  Consultar meus horários
                </Link>
              </div>
            </div>
          </section>

          {/* Telefone de contato (editável apenas pelo administrador) */}
          <footer className="mt-5 flex flex-col items-center gap-1 text-center">
            <span className="text-[10px] font-medium tracking-[0.2em] text-white/45 uppercase">
              Contato
            </span>
            <a
              href={`tel:${telefoneContato.replace(/[^\d+]/g, '')}`}
              className="inline-flex items-center gap-2 rounded-full border border-[#e69b38]/35 bg-[#23202a]/90 px-4 py-2 text-xs font-medium text-[#e69b38] transition hover:border-[#e69b38] hover:bg-[#e69b38]/10"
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
