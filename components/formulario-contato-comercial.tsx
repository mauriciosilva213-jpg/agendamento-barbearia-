'use client'

import Link from 'next/link'
import { Check, X } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'

import { cn } from '@/lib/utils'
import { apenasDigitos, formatarTelefone } from '@/utils/telefone'

type Props = {
  onFechar?: () => void
  className?: string
}

type ErrosCampo = {
  nome?: string
  whatsapp?: string
  cidade?: string
  aceite?: string
}

const PARTICULAS_NOME = new Set(['da', 'de', 'do', 'das', 'dos', 'e', 'di', 'du'])

function numeroComercial(): string {
  return (
    process.env.NEXT_PUBLIC_BARBERGOLD_WHATSAPP_COMERCIAL?.replace(/\D/g, '') ||
    '5524998179981'
  )
}

function formatarCelularDigitando(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 11)
  if (digitos.length === 0) return ''
  if (digitos.length <= 2) return `(${digitos}`
  if (digitos.length <= 7) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
}

function capitalizarNomeProprio(valor: string): string {
  return valor
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((parte) => {
      const lower = parte.toLocaleLowerCase('pt-BR')
      if (PARTICULAS_NOME.has(lower)) return lower
      if (lower.includes('-')) {
        return lower
          .split('-')
          .map((p) => (p ? p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1) : p))
          .join('-')
      }
      return lower ? lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1) : lower
    })
    .join(' ')
}

function capitalizarCidade(valor: string): string {
  return valor
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((parte) => {
      const lower = parte.toLocaleLowerCase('pt-BR')
      if (PARTICULAS_NOME.has(lower)) return lower
      return lower ? lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1) : lower
    })
    .join(' ')
}

/** Nome próprio: só letras/acentos, com pelo menos nome e sobrenome. */
function validarNomeProprio(valor: string): string | null {
  const nome = valor.trim().replace(/\s+/g, ' ')
  if (!nome) return 'Informe seu nome próprio.'
  if (nome.length < 3 || nome.length > 60) return 'Informe um nome próprio válido.'
  if (!/^[\p{L}]+(?:[ '\-][\p{L}]+)+$/u.test(nome)) {
    return 'Use nome e sobrenome, sem números ou símbolos.'
  }
  const partes = nome.split(/[ '\-]/).filter(Boolean)
  const principais = partes.filter((p) => !PARTICULAS_NOME.has(p.toLocaleLowerCase('pt-BR')))
  if (principais.length < 2) return 'Informe nome e sobrenome.'
  if (principais.some((p) => p.length < 2)) return 'Informe um nome próprio válido.'
  return null
}

/** Celular BR: (DD) 9XXXX-XXXX — 11 dígitos, terceiro dígito = 9. */
function validarCelular(valor: string): string | null {
  const digitos = apenasDigitos(valor)
  if (!digitos) return 'Informe seu celular com DDD.'
  if (digitos.length !== 11) return 'Celular deve estar no padrão (11) 98888-7777.'
  const ddd = Number(digitos.slice(0, 2))
  if (ddd < 11 || ddd > 99) return 'DDD inválido. Use o padrão brasileiro.'
  if (digitos[2] !== '9') return 'Informe um celular válido (começa com 9 após o DDD).'
  return null
}

/** Cidade: letras/acentos, sem números. */
function validarCidade(valor: string): string | null {
  const cidade = valor.trim().replace(/\s+/g, ' ')
  if (!cidade) return 'Informe a cidade.'
  if (cidade.length < 2 || cidade.length > 60) return 'Informe uma cidade válida.'
  if (!/^[\p{L}]+(?:[ '\-][\p{L}]+)*$/u.test(cidade)) {
    return 'Cidade sem números ou símbolos. Ex.: Belém, São Paulo.'
  }
  return null
}

export function FormularioContatoComercial({ onFechar, className }: Props) {
  const id = useId()
  const [nome, setNome] = useState('')
  const [barbearia, setBarbearia] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [cidade, setCidade] = useState('')
  const [aceitou, setAceitou] = useState(false)
  const [erros, setErros] = useState<ErrosCampo>({})
  const [enviado, setEnviado] = useState(false)

  function enviar(event: FormEvent) {
    event.preventDefault()

    const nomeFormatado = capitalizarNomeProprio(nome)
    const cidadeFormatada = capitalizarCidade(cidade)
    const whatsappFormatado = formatarTelefone(whatsapp)

    setNome(nomeFormatado)
    setCidade(cidadeFormatada)
    setWhatsapp(whatsappFormatado)

    const proximos: ErrosCampo = {
      nome: validarNomeProprio(nomeFormatado) ?? undefined,
      whatsapp: validarCelular(whatsappFormatado) ?? undefined,
      cidade: validarCidade(cidadeFormatada) ?? undefined,
      aceite: aceitou ? undefined : 'É preciso aceitar o contato e a Política de Privacidade.',
    }
    setErros(proximos)
    if (proximos.nome || proximos.whatsapp || proximos.cidade || proximos.aceite) return

    const destino = numeroComercial()
    const linhas = [
      'Olá! Quero conhecer a BarberGold.',
      `Nome: ${nomeFormatado}`,
      barbearia.trim() ? `Barbearia: ${barbearia.trim()}` : null,
      `WhatsApp: ${whatsappFormatado}`,
      `Cidade: ${cidadeFormatada}`,
      'Aceito receber contato e concordo com a Política de Privacidade.',
    ].filter(Boolean)

    const url = `https://wa.me/${destino}?text=${encodeURIComponent(linhas.join('\n'))}`
    setEnviado(true)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-titulo`}
      className={cn(
        'pointer-events-auto flex w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-black/10 bg-white text-[#1a1a1a] shadow-2xl shadow-black/40',
        'max-h-[min(42rem,calc(100dvh-5.5rem))]',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2 px-5 pt-4 pb-1">
        <div className="min-w-0 flex-1">
          <p className="font-heading text-[11px] font-bold tracking-[0.14em] text-[#EBA33C] uppercase">
            Fale com um especialista
          </p>
          <h2
            id={`${id}-titulo`}
            className="font-heading mt-1.5 text-[1.25rem] leading-snug font-bold tracking-tight text-[#111]"
          >
            Quer ver a BarberGold na sua barbearia?
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#5c5c5c]">
            Preencha seus dados e a gente te chama no WhatsApp para tirar suas dúvidas e mostrar o
            sistema funcionando.
          </p>
        </div>
        {onFechar ? (
          <button
            type="button"
            aria-label="Fechar formulário"
            onClick={onFechar}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[#666] hover:bg-black/5 hover:text-[#111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <ul className="flex flex-col gap-1 px-5 pt-2.5 pb-3">
        {['Sem compromisso', 'Leva menos de 1 minuto'].map((item) => (
          <li key={item} className="flex items-center gap-2 text-sm text-[#222]">
            <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            {item}
          </li>
        ))}
      </ul>

      <div className="mx-5 border-t border-[#e8e8e8]" />

      {enviado ? (
        <div className="px-5 py-6">
          <p className="font-heading text-base font-semibold text-[#111]">Pronto!</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5c5c5c]">
            Abrimos o WhatsApp com seus dados. Se a janela não abriu, use o botão abaixo.
          </p>
          <a
            href={`https://wa.me/${numeroComercial()}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-heading mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#EBA33C] text-sm font-bold text-[#111] transition hover:bg-[#C58A2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            Abrir WhatsApp
          </a>
        </div>
      ) : (
        <form onSubmit={enviar} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-3.5" noValidate>
          <Campo
            id={`${id}-nome`}
            label="Nome"
            obrigatorio
            value={nome}
            erro={erros.nome}
            onChange={(valor) => {
              setNome(valor)
              if (erros.nome) setErros((atual) => ({ ...atual, nome: undefined }))
            }}
            onBlur={() => setNome((atual) => (atual.trim() ? capitalizarNomeProprio(atual) : atual))}
            placeholder="Ex.: João Silva"
            autoComplete="name"
            autoCapitalize="words"
          />
          <Campo
            id={`${id}-barbearia`}
            label="Nome da barbearia"
            value={barbearia}
            onChange={setBarbearia}
            placeholder="Ex.: Barbearia do João"
            autoComplete="organization"
          />
          <Campo
            id={`${id}-whatsapp`}
            label="Celular / WhatsApp"
            obrigatorio
            value={whatsapp}
            erro={erros.whatsapp}
            onChange={(valor) => {
              setWhatsapp(formatarCelularDigitando(valor))
              if (erros.whatsapp) setErros((atual) => ({ ...atual, whatsapp: undefined }))
            }}
            placeholder="(11) 98888-7777"
            inputMode="tel"
            autoComplete="tel"
          />
          <Campo
            id={`${id}-cidade`}
            label="Cidade"
            obrigatorio
            value={cidade}
            erro={erros.cidade}
            onChange={(valor) => {
              setCidade(valor)
              if (erros.cidade) setErros((atual) => ({ ...atual, cidade: undefined }))
            }}
            onBlur={() => setCidade((atual) => (atual.trim() ? capitalizarCidade(atual) : atual))}
            placeholder="Ex.: São Paulo"
            autoComplete="address-level2"
            autoCapitalize="words"
          />

          <label className="flex items-start gap-2.5 pt-1 text-sm leading-snug text-[#333]">
            <input
              type="checkbox"
              checked={aceitou}
              onChange={(event) => {
                setAceitou(event.target.checked)
                if (erros.aceite) setErros((atual) => ({ ...atual, aceite: undefined }))
              }}
              className="mt-0.5 size-4 shrink-0 rounded border-[#ccc] accent-[#EBA33C]"
            />
            <span>
              Aceito receber contato e concordo com a{' '}
              <Link
                href="/privacidade"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#EBA33C] underline underline-offset-2"
              >
                Política de Privacidade
              </Link>
              .{' '}
              <span className="text-red-500" aria-hidden="true">
                *
              </span>
            </span>
          </label>

          {erros.aceite ? (
            <p className="text-xs text-red-600" role="alert">
              {erros.aceite}
            </p>
          ) : null}

          <button
            type="submit"
            className="font-heading mt-1 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#EBA33C] text-sm font-bold text-[#111] shadow-sm transition hover:bg-[#C58A2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            Quero ser contatado
          </button>
        </form>
      )}
    </section>
  )
}

function Campo({
  id,
  label,
  obrigatorio,
  value,
  erro,
  onChange,
  onBlur,
  placeholder,
  autoComplete,
  autoCapitalize,
  inputMode,
}: {
  id: string
  label: string
  obrigatorio?: boolean
  value: string
  erro?: string
  onChange: (valor: string) => void
  onBlur?: () => void
  placeholder: string
  autoComplete?: string
  autoCapitalize?: 'words' | 'off'
  inputMode?: 'tel' | 'text'
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-[#222]">
        {label}
        {obrigatorio ? (
          <span className="text-red-500" aria-hidden="true">
            {' '}
            *
          </span>
        ) : null}
      </label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        inputMode={inputMode}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={cn(
          'h-11 rounded-xl border bg-white px-3.5 text-sm text-[#111] outline-none placeholder:text-[#9a9a9a] focus-visible:ring-2',
          erro
            ? 'border-red-400 focus-visible:border-red-500 focus-visible:ring-red-200'
            : 'border-[#e0e0e0] focus-visible:border-[#EBA33C] focus-visible:ring-[#EBA33C]/30',
        )}
      />
      {erro ? (
        <p id={`${id}-erro`} className="text-xs text-red-600" role="alert">
          {erro}
        </p>
      ) : null}
    </div>
  )
}
