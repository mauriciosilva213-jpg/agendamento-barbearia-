'use client'

import { CalendarCheck, Clock, Menu, Search, ShieldCheck, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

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
  const [erro, setErro] = useState('')

  useEffect(() => {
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

        {/* Barra superior: Menu hambúrguer + Busca (Meus horários) */}
        <header className="relative z-20 flex items-center justify-between px-6 pt-6 pb-2">
          <button
            type="button"
            onClick={() => setMenuAberto((aberto) => !aberto)}
            aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuAberto}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#e69b38] transition hover:bg-white/10"
          >
            {menuAberto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <Link
            href="/consultar"
            aria-label="Consultar meus horários"
            title="Meus horários"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white/80 transition hover:bg-white/10 hover:text-white"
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
          <div className="mb-6 h-[1.5px] w-40 bg-gradient-to-r from-transparent via-[#e69b38] to-transparent" />

          {/* 1 - Logo da barbearia em moldura circular */}
          <div className="relative flex flex-col items-center">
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

            <div className="flex h-52 w-52 items-center justify-center rounded-full border border-dashed border-white/35 bg-[#24212c] p-5 shadow-inner">
              <img
                src="/logo-jg-barbearia.png"
                alt="João Guilherme Barbearia"
                className="h-full w-full object-contain mix-blend-screen"
              />
            </div>
          </div>

          {/* Linha dourada inferior + subtítulo */}
          <div className="mt-6 h-[1.5px] w-40 bg-gradient-to-r from-transparent via-[#e69b38] to-transparent" />
          <p className="mt-2.5 text-xs font-medium tracking-[0.22em] text-[#e69b38] uppercase italic">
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

            <button
              type="submit"
              className="mt-2 w-full rounded-full bg-gradient-to-r from-[#e69b38] to-[#f0ad4e] px-6 py-3.5 text-sm font-semibold text-[#1b1922] shadow-lg shadow-[#e69b38]/25 transition hover:brightness-105 active:scale-[0.99]"
            >
              Agendar horário
            </button>
          </form>

          <Link
            href="/consultar"
            className="mt-4 text-xs text-white/60 transition hover:text-[#e69b38]"
          >
            Já tem agendamento? Consultar meus horários
          </Link>
        </main>
      </div>
    </div>
  )
}
