'use client'

import { Camera, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { AvatarCliente } from '@/components/avatar-cliente'
import { cn } from '@/lib/utils'
import {
  lerFotoCliente,
  processarFotoCliente,
  removerFotoCliente,
  salvarFotoCliente,
} from '@/utils/foto-cliente'
import { apenasDigitos } from '@/utils/telefone'

const TAMANHOS_BOTAO = {
  sm: 'h-5 w-5',
  md: 'h-6 w-6',
  lg: 'h-7 w-7',
} as const

/**
 * Avatar do cliente com foto opcional. Sem foto, exibe o avatar gerado automaticamente.
 * A foto fica somente no navegador deste dispositivo.
 */
export function FotoCliente({
  nome,
  telefone,
  tamanho = 'lg',
}: {
  nome?: string | null
  telefone?: string | null
  tamanho?: 'sm' | 'md' | 'lg'
}) {
  const [foto, setFoto] = useState<string | null>(null)
  const [erro, setErro] = useState('')
  const [processando, setProcessando] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const telefoneValido = apenasDigitos(telefone ?? '').length >= 10

  useEffect(() => {
    setFoto(telefone ? lerFotoCliente(telefone) : null)
  }, [telefone])

  async function aoSelecionar(event: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0]
    event.target.value = ''
    if (!arquivo || !telefone) return
    setErro('')
    setProcessando(true)
    try {
      const dataUrl = await processarFotoCliente(arquivo)
      salvarFotoCliente(telefone, dataUrl)
      setFoto(dataUrl)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível adicionar a foto.')
    } finally {
      setProcessando(false)
    }
  }

  function remover() {
    if (!telefone) return
    removerFotoCliente(telefone)
    setFoto(null)
    setErro('')
  }

  const dimensao = tamanho === 'lg' ? 'h-16 w-16' : tamanho === 'md' ? 'h-10 w-10' : 'h-8 w-8'

  return (
    <div className={cn('relative shrink-0', dimensao)}>
      <AvatarCliente nome={nome} semente={telefone} tamanho={tamanho} fotoUrl={foto} />

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Selecionar foto do cliente"
        onChange={aoSelecionar}
        disabled={!telefoneValido || processando}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={!telefoneValido || processando}
        aria-label={foto ? 'Trocar foto do cliente' : 'Adicionar foto do cliente'}
        title={
          telefoneValido
            ? 'Foto salva somente neste dispositivo'
            : 'Informe seu telefone para adicionar foto'
        }
        className={cn(
          'absolute -right-1 -bottom-1 flex items-center justify-center rounded-full border border-brand-gold/60 bg-card text-brand-gold shadow-md transition hover:bg-brand-gold hover:text-[#25232B] disabled:opacity-50',
          TAMANHOS_BOTAO[tamanho],
        )}
      >
        <Camera className="h-3 w-3" aria-hidden="true" />
      </button>

      {foto ? (
        <button
          type="button"
          onClick={remover}
          aria-label="Remover foto e voltar ao avatar"
          title="Remover foto"
          className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow transition hover:text-destructive"
        >
          <X className="h-2.5 w-2.5" aria-hidden="true" />
        </button>
      ) : null}

      {erro ? (
        <p role="alert" className="absolute top-full right-0 z-10 mt-1 w-56 text-[11px] text-destructive">
          {erro}
        </p>
      ) : null}
    </div>
  )
}
