'use client'

import { User } from 'lucide-react'

import { cn } from '@/lib/utils'

const PALETAS_AVATAR = [
  'from-[#EBA33C] to-[#C58A2B] text-[#25232B]',
  'from-[#C58A2B] to-[#8C5E18] text-white',
  'from-[#393640] to-[#25232B] text-[#EBA33C]',
  'from-[#D9912E] to-[#9E6418] text-[#25232B]',
  'from-[#4A4554] to-[#25232B] text-[#EBA33C]',
  'from-[#B87D24] to-[#6E4912] text-white',
] as const

function extrairIniciais(nome?: string | null): string {
  const limpo = (nome ?? '').trim()
  if (!limpo) return ''
  const palavras = limpo.split(/\s+/).filter(Boolean)
  if (palavras.length === 1) {
    return palavras[0].slice(0, 2).toUpperCase()
  }
  return `${palavras[0][0]}${palavras[palavras.length - 1][0]}`.toUpperCase()
}

function hashTexto(texto: string): number {
  let hash = 0
  for (let i = 0; i < texto.length; i++) {
    hash = (hash * 31 + texto.charCodeAt(i)) >>> 0
  }
  return hash
}

const TAMANHOS = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-xl',
} as const

export function AvatarCliente({
  nome,
  semente,
  tamanho = 'lg',
  fotoUrl,
  className,
}: {
  nome?: string | null
  semente?: string | null
  tamanho?: keyof typeof TAMANHOS
  fotoUrl?: string | null
  className?: string
}) {
  const iniciais = extrairIniciais(nome)
  const chaveCor = `${(nome ?? '').trim().toLowerCase()}|${(semente ?? '').trim()}`
  const paleta = PALETAS_AVATAR[hashTexto(chaveCor) % PALETAS_AVATAR.length]

  return (
    <div
      aria-label={nome?.trim() ? `Avatar de ${nome.trim()}` : 'Perfil do usuário'}
      title={nome?.trim() || 'Visitante'}
      className={cn(
        'font-heading flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#EBA33C] bg-gradient-to-br font-bold tracking-wide shadow-md select-none',
        iniciais && !fotoUrl ? paleta : 'from-[#25232B] to-[#393640] text-[#EBA33C]',
        TAMANHOS[tamanho],
        className,
      )}
    >
      {fotoUrl ? (
        <img src={fotoUrl} alt="" className="h-full w-full object-cover" />
      ) : iniciais ? (
        <span>{iniciais}</span>
      ) : (

        <User
          className={cn(
            tamanho === 'lg' ? 'h-8 w-8' : tamanho === 'md' ? 'h-5 w-5' : 'h-4 w-4',
            'fill-[#EBA33C] text-[#EBA33C]',
          )}
        />
      )}
    </div>
  )
}
