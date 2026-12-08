'use client'

import { MessageCircle, Send, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import { FormularioContatoComercial } from '@/components/formulario-contato-comercial'
import { cn } from '@/lib/utils'

type Papel = 'usuario' | 'assistente'

type Mensagem = {
  id: string
  papel: Papel
  texto: string
  link?: { href: string; rotulo: string }
}

const CHAVE_BOAS_VINDAS = 'barbergold-assistente-boas-vindas-dispensada'
const ATRASO_BOAS_VINDAS_MS = 2800
const AVATAR_MARIA = '/brand/maria-assistente.jpg'

const TEXTO_BOAS_VINDAS =
  'Olá! 👋 Posso te ajudar? Veja nossos serviços e agende seu horário na BarberGold.'

const TEXTO_BOAS_VINDAS_COMERCIAL =
  'Olá! 👋 Quer ver a BarberGold na sua barbearia? Preencha seus dados — leva menos de 1 minuto.'

const MENSAGENS_ABERTURA: Mensagem[] = [
  {
    id: 'm1',
    papel: 'assistente',
    texto: 'Oi! 👋 Eu sou a Maria, da equipe BarberGold.',
  },
  {
    id: 'm2',
    papel: 'assistente',
    texto:
      'Vou te fazer umas perguntas rapidinhas pra entender sua barbearia e te mostrar como a gente pode lotar sua agenda. Leva menos de 1 minuto!',
  },
  {
    id: 'm3',
    papel: 'assistente',
    texto: 'E se tiver qualquer dúvida no caminho, é só me perguntar 😉',
  },
  {
    id: 'm4',
    papel: 'assistente',
    texto: 'Pra começar, como posso te chamar?',
  },
]

function extrairSlug(caminho: string): string | null {
  const match = caminho.match(/^\/b\/([a-z0-9-]+)(?:\/|$)/)
  return match?.[1] ?? null
}

function deveExibirAssistente(caminho: string): boolean {
  if (caminho.startsWith('/plataforma')) return false
  if (caminho === '/admin' || /^\/b\/[a-z0-9-]+\/admin$/.test(caminho)) return false
  if (caminho.startsWith('/api')) return false
  if (caminho === '/confirmar-email') return false
  if (caminho === '/privacidade' || caminho.startsWith('/privacidade/')) return false
  if (caminho === '/termos' || caminho.startsWith('/termos/')) return false
  return true
}

function modoDaRota(caminho: string): 'plataforma' | 'barbearia' {
  if (caminho.startsWith('/b/')) return 'barbearia'
  if (caminho === '/' || caminho === '/agendar' || caminho === '/consultar') return 'barbearia'
  return 'plataforma'
}

function slugPadraoSeNecessario(caminho: string): string | null {
  const slug = extrairSlug(caminho)
  if (slug) return slug
  if (caminho === '/' || caminho === '/agendar' || caminho === '/consultar') {
    return 'joao-guilherme'
  }
  return null
}

function AvatarMaria({ className }: { className?: string }) {
  return (
    <span className={cn('relative shrink-0', className)}>
      <img
        src={AVATAR_MARIA}
        alt="Maria, assistente virtual da BarberGold"
        className="size-full rounded-full border-2 border-brand-gold object-cover"
      />
      <span
        aria-hidden="true"
        className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-[#111] bg-emerald-500"
      />
    </span>
  )
}

export function AssistenteBarberGold() {
  const caminho = usePathname() ?? '/'
  const tituloId = useId()
  const listaRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const [montado, setMontado] = useState(false)
  const [mostrarBoasVindas, setMostrarBoasVindas] = useState(false)
  const [chatAberto, setChatAberto] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [historico, setHistorico] = useState<Mensagem[]>([])
  const [nomeVisitante, setNomeVisitante] = useState<string | null>(null)
  const [nomeBarbearia, setNomeBarbearia] = useState<string | null>(null)
  const [whatsappVisitante, setWhatsappVisitante] = useState<string | null>(null)
  const [cidadeVisitante, setCidadeVisitante] = useState<string | null>(null)
  const [aceitouPrivacidade, setAceitouPrivacidade] = useState(false)
  const [erro, setErro] = useState('')

  const visivel = deveExibirAssistente(caminho)
  const modo = modoDaRota(caminho)
  const modoFormularioComercial = modo === 'plataforma'
  const barbeariaSlug = slugPadraoSeNecessario(caminho)
  const aguardandoNome = chatAberto && !nomeVisitante
  const aguardandoBarbearia = chatAberto && !!nomeVisitante && !nomeBarbearia
  const aguardandoWhatsapp =
    chatAberto && !!nomeVisitante && !!nomeBarbearia && !whatsappVisitante
  const aguardandoCidade =
    chatAberto &&
    !!nomeVisitante &&
    !!nomeBarbearia &&
    !!whatsappVisitante &&
    !cidadeVisitante
  const aguardandoPrivacidade =
    chatAberto &&
    !!nomeVisitante &&
    !!nomeBarbearia &&
    !!whatsappVisitante &&
    !!cidadeVisitante &&
    !aceitouPrivacidade

  useEffect(() => {
    setMontado(true)
  }, [])

  useEffect(() => {
    if (!montado || !visivel) return
    if (typeof window === 'undefined') return
    if (sessionStorage.getItem(CHAVE_BOAS_VINDAS) === '1') return

    const timer = window.setTimeout(() => {
      if (sessionStorage.getItem(CHAVE_BOAS_VINDAS) === '1') return
      setMostrarBoasVindas(true)
    }, ATRASO_BOAS_VINDAS_MS)

    return () => window.clearTimeout(timer)
  }, [montado, visivel, caminho])

  useEffect(() => {
    if (!chatAberto) return
    listaRef.current?.scrollTo({ top: listaRef.current.scrollHeight, behavior: 'smooth' })
    inputRef.current?.focus()
  }, [chatAberto, historico, enviando])

  function dispensarBoasVindas() {
    try {
      sessionStorage.setItem(CHAVE_BOAS_VINDAS, '1')
    } catch {
      // ignora
    }
    setMostrarBoasVindas(false)
  }

  function abrirChat() {
    dispensarBoasVindas()
    setChatAberto(true)
    setErro('')
    if (!modoFormularioComercial) {
      setHistorico((atual) => (atual.length > 0 ? atual : MENSAGENS_ABERTURA))
    }
  }

  function fecharChat() {
    setChatAberto(false)
  }

  async function enviarMensagem(event?: FormEvent) {
    event?.preventDefault()
    const texto = mensagem.trim()
    if (!texto || enviando) return

    const mensagemUsuario: Mensagem = {
      id: `u-${Date.now()}`,
      papel: 'usuario',
      texto,
    }
    setHistorico((atual) => [...atual, mensagemUsuario])
    setMensagem('')
    setErro('')

    if (!nomeVisitante) {
      const nome = texto.slice(0, 60)
      setNomeVisitante(nome)
      setEnviando(true)
      window.setTimeout(() => {
        setHistorico((atual) => [
          ...atual,
          {
            id: `a-nome-${Date.now()}`,
            papel: 'assistente',
            texto: `Prazer, ${nome}! Qual é o nome da sua barbearia?`,
          },
        ])
        setEnviando(false)
      }, 650)
      return
    }

    if (!nomeBarbearia) {
      const barbearia = texto.slice(0, 80)
      setNomeBarbearia(barbearia)
      setEnviando(true)
      window.setTimeout(() => {
        setHistorico((atual) => [
          ...atual,
          {
            id: `a-barbearia-${Date.now()}`,
            papel: 'assistente',
            texto:
              'Show! Qual é o seu WhatsApp com DDD? É por lá que nosso time vai falar com você.',
          },
        ])
        setEnviando(false)
      }, 650)
      return
    }

    if (!whatsappVisitante) {
      const whatsapp = texto.slice(0, 40)
      setWhatsappVisitante(whatsapp)
      setEnviando(true)
      window.setTimeout(() => {
        setHistorico((atual) => [
          ...atual,
          {
            id: `a-whatsapp-${Date.now()}`,
            papel: 'assistente',
            texto: 'Anotado! E em qual cidade vocês ficam?',
          },
        ])
        setEnviando(false)
      }, 650)
      return
    }

    if (!cidadeVisitante) {
      const cidade = texto.slice(0, 80)
      setCidadeVisitante(cidade)
      setEnviando(true)
      window.setTimeout(() => {
        setHistorico((atual) => [
          ...atual,
          {
            id: `a-privacidade-${Date.now()}`,
            papel: 'assistente',
            texto:
              'Última coisinha, preciso do seu ok: “Aceito receber contato e concordo com a Política de Privacidade.”',
            link: { href: '/privacidade', rotulo: 'Ler a Política de Privacidade' },
          },
        ])
        setEnviando(false)
      }, 650)
      return
    }

    if (!aceitouPrivacidade) {
      const normalizado = texto.toLowerCase()
      const aceitou =
        normalizado.includes('aceit') ||
        normalizado.includes('concordo') ||
        normalizado === 'ok' ||
        normalizado === 'sim'
      setEnviando(true)
      if (!aceitou) {
        window.setTimeout(() => {
          setHistorico((atual) => [
            ...atual,
            {
              id: `a-privacidade-retry-${Date.now()}`,
              papel: 'assistente',
              texto:
                'Para seguir, preciso do seu ok. Responda “Aceito” se concorda em receber contato e com a Política de Privacidade.',
              link: { href: '/privacidade', rotulo: 'Ler a Política de Privacidade' },
            },
          ])
          setEnviando(false)
        }, 500)
        return
      }
      setAceitouPrivacidade(true)
      window.setTimeout(() => {
        setHistorico((atual) => [
          ...atual,
          {
            id: `a-privacidade-ok-${Date.now()}`,
            papel: 'assistente',
            texto: `Obrigada, ${nomeVisitante}! Nosso time pode falar com você no WhatsApp. Enquanto isso, pode me perguntar o que quiser sobre a BarberGold.`,
          },
        ])
        setEnviando(false)
      }, 650)
      return
    }

    setEnviando(true)
    const historicoEnvio = [...historico, mensagemUsuario]

    try {
      const resposta = await fetch('/api/assistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mensagem: texto,
          modo,
          barbeariaSlug,
          historico: historicoEnvio
            .filter((item) => !item.id.startsWith('m'))
            .map((item) => ({ papel: item.papel, texto: item.texto })),
        }),
      })
      const json = (await resposta.json()) as {
        ok?: boolean
        texto?: string
        mensagem?: string
      }
      if (!resposta.ok || !json.ok || !json.texto) {
        throw new Error(json.mensagem || 'Falha ao obter resposta.')
      }
      setHistorico((atual) => [
        ...atual,
        { id: `a-${Date.now()}`, papel: 'assistente', texto: json.texto as string },
      ])
    } catch {
      setErro('Não consegui responder agora. Tente de novo ou fale com a equipe.')
      setHistorico((atual) => [
        ...atual,
        {
          id: `a-erro-${Date.now()}`,
          papel: 'assistente',
          texto:
            'Desculpe — ocorreu um problema ao gerar a resposta. Tente novamente em instantes ou fale com a equipe BarberGold. Não confirmo agendamentos pelo chat.',
        },
      ])
    } finally {
      setEnviando(false)
    }
  }

  if (!montado || !visivel) return null

  return (
    <div
      className={cn(
        'pointer-events-none fixed z-[60] flex flex-col items-end gap-3',
        'right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] sm:right-5 sm:bottom-5',
        'max-w-[calc(100vw-1.5rem)]',
      )}
    >
      {mostrarBoasVindas && !chatAberto ? (
        <div
          role="dialog"
          aria-labelledby={tituloId}
          className="pointer-events-auto w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-border bg-[#f4f4f5] shadow-xl shadow-black/30"
        >
          <div className="flex items-start gap-3 p-3.5 sm:p-4">
            <AvatarMaria className="mt-0.5 size-11" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p id={tituloId} className="font-heading text-sm font-bold text-[#1a1a1a]">
                    Maria
                  </p>
                  <p className="text-[11px] font-medium text-emerald-600">
                    Atendimento BarberGold · online
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Fechar mensagem de boas-vindas"
                  onClick={dispensarBoasVindas}
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[#666] hover:bg-black/5 hover:text-[#111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={abrirChat}
                className="mt-2 w-full rounded-xl border border-black/5 bg-white px-3 py-2.5 text-left text-sm leading-relaxed text-[#222] shadow-sm transition hover:bg-[#fafafa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
              >
                {modoFormularioComercial ? TEXTO_BOAS_VINDAS_COMERCIAL : TEXTO_BOAS_VINDAS}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {chatAberto && modoFormularioComercial ? (
        <FormularioContatoComercial onFechar={fecharChat} />
      ) : null}

      {chatAberto && !modoFormularioComercial ? (
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${tituloId}-chat`}
          className={cn(
            'pointer-events-auto flex w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-black/10 bg-[#f4f4f5] shadow-2xl shadow-black/40',
            'h-[min(32rem,calc(100dvh-6.5rem))] sm:h-[min(34rem,calc(100dvh-7rem))]',
          )}
        >
          <header className="flex items-center gap-3 bg-[#111] px-3.5 py-3 text-white">
            <AvatarMaria className="size-11" />
            <div className="min-w-0 flex-1">
              <h2
                id={`${tituloId}-chat`}
                className="font-heading truncate text-sm font-bold text-white"
              >
                Maria
              </h2>
              <p className="text-[11px] text-white/65">Atendimento BarberGold · online</p>
            </div>
            <button
              type="button"
              aria-label="Fechar chat"
              onClick={fecharChat}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={listaRef} className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
            {historico.map((item) => (
              <div
                key={item.id}
                className={cn('flex', item.papel === 'usuario' ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
                    item.papel === 'usuario'
                      ? 'rounded-br-md bg-brand-gold text-primary-foreground'
                      : 'rounded-bl-md border border-black/5 bg-white text-[#222] shadow-sm',
                  )}
                >
                  <p>{item.texto}</p>
                  {item.link ? (
                    <a
                      href={item.link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-sm font-semibold text-brand-gold underline underline-offset-2"
                    >
                      {item.link.rotulo}
                    </a>
                  ) : null}
                </div>
              </div>
            ))}

            {enviando ? (
              <div className="flex justify-start" aria-live="polite">
                <div className="rounded-2xl rounded-bl-md border border-black/5 bg-white px-3.5 py-2.5 text-sm text-[#666] shadow-sm">
                  <span className="inline-flex items-center gap-2">
                    <span className="flex gap-1" aria-hidden="true">
                      <span className="size-1.5 animate-bounce rounded-full bg-brand-gold [animation-delay:-0.2s]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-brand-gold [animation-delay:-0.1s]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-brand-gold" />
                    </span>
                    Maria está digitando…
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {erro ? (
            <p className="border-t border-black/10 bg-white px-3.5 py-2 text-xs text-red-600" role="alert">
              {erro}
            </p>
          ) : null}

          <form
            onSubmit={(event) => void enviarMensagem(event)}
            className="flex items-center gap-2 border-t border-black/10 bg-white p-3"
          >
            <label className="sr-only" htmlFor={`${tituloId}-input`}>
              {aguardandoNome
                ? 'Seu nome'
                : aguardandoBarbearia
                  ? 'Nome da barbearia'
                  : aguardandoWhatsapp
                    ? 'WhatsApp com DDD'
                    : aguardandoCidade
                      ? 'Cidade'
                      : aguardandoPrivacidade
                        ? 'Aceito'
                        : 'Sua mensagem'}
            </label>
            <input
              ref={inputRef}
              id={`${tituloId}-input`}
              value={mensagem}
              onChange={(event) => setMensagem(event.target.value)}
              disabled={enviando}
              placeholder={
                aguardandoNome
                  ? 'Seu nome'
                  : aguardandoBarbearia
                    ? 'Nome da barbearia'
                    : aguardandoWhatsapp
                      ? 'WhatsApp com DDD'
                      : aguardandoCidade
                        ? 'Cidade'
                        : aguardandoPrivacidade
                          ? 'Aceito'
                          : 'Digite sua mensagem…'
              }
              className="h-11 min-w-0 flex-1 rounded-full border border-black/10 bg-[#f7f7f8] px-4 text-sm text-[#111] outline-none placeholder:text-[#9a9a9a] focus-visible:border-brand-gold focus-visible:ring-2 focus-visible:ring-brand-gold/35 disabled:opacity-60"
              maxLength={800}
              autoComplete="off"
            />
            <button
              type="submit"
              disabled={enviando || !mensagem.trim()}
              aria-label="Enviar mensagem"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-gold text-primary-foreground shadow-sm transition hover:bg-brand-gold-metallic disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => (chatAberto ? fecharChat() : abrirChat())}
        aria-label={
          chatAberto
            ? modoFormularioComercial
              ? 'Fechar formulário de contato'
              : 'Fechar chat com Maria'
            : modoFormularioComercial
              ? 'Abrir formulário de contato'
              : 'Abrir chat com Maria'
        }
        aria-expanded={chatAberto}
        className={cn(
          'pointer-events-auto relative inline-flex size-14 items-center justify-center overflow-hidden rounded-full',
          'border-2 border-brand-gold bg-[#111] shadow-lg shadow-black/35 transition hover:brightness-110',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        )}
      >
        {chatAberto ? (
          <X className="h-6 w-6 text-white" />
        ) : (
          <>
            <img
              src={AVATAR_MARIA}
              alt=""
              className="absolute inset-0 size-full object-cover"
            />
            <span className="sr-only">
              <MessageCircle />
            </span>
          </>
        )}
      </button>
    </div>
  )
}
