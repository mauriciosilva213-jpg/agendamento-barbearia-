'use client'

import { Star, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { registrarAvaliacaoCliente } from '@/app/acoes'
import { useIdioma } from '@/components/provedor-idioma'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { formatarData } from '@/utils/tempo'

export function ModalAvaliacaoAtendimento({
  aberto,
  agendamento,
  barbeariaSlug,
  onFechar,
  onSalvo,
}: {
  aberto: boolean
  agendamento: AgendamentoDetalhado | null
  barbeariaSlug?: string
  onFechar: () => void
  onSalvo: (agendamentoId: string) => void
}) {
  const { vitrine } = useIdioma()
  const a = vitrine.avaliacao
  const com = vitrine.consulta.com
  const [nota, setNota] = useState(0)
  const [hover, setHover] = useState(0)
  const [comentario, setComentario] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!aberto) return
    setNota(0)
    setHover(0)
    setComentario('')
    setAviso('')
    setSalvando(false)
  }, [aberto, agendamento?.id])

  useEffect(() => {
    if (!aberto) return
    function aoTecla(event: KeyboardEvent) {
      if (event.key === 'Escape' && !salvando) onFechar()
    }
    window.addEventListener('keydown', aoTecla)
    return () => window.removeEventListener('keydown', aoTecla)
  }, [aberto, salvando, onFechar])

  if (!aberto || !agendamento) return null

  async function enviar() {
    if (!agendamento) return
    setAviso('')
    if (nota < 1) {
      setAviso(a.erroNota)
      return
    }
    setSalvando(true)
    try {
      const resultado = await registrarAvaliacaoCliente({
        agendamentoId: agendamento.id,
        nota,
        comentario,
        barbeariaSlug,
      })
      if (!resultado.ok) {
        setAviso(resultado.mensagem)
        return
      }
      onSalvo(agendamento.id)
      onFechar()
    } catch {
      setAviso('Não foi possível enviar a avaliação agora.')
    } finally {
      setSalvando(false)
    }
  }

  const destaque = hover || nota

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-avaliar-atendimento"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !salvando) onFechar()
      }}
    >
      <div className="relative w-full max-w-sm rounded-3xl border border-brand-gold/25 bg-card p-6 text-foreground shadow-xl shadow-black/25">
        <button
          type="button"
          aria-label="Fechar"
          disabled={salvando}
          onClick={onFechar}
          className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-elevated hover:text-foreground disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>

        <h2
          id="titulo-avaliar-atendimento"
          className="pr-8 text-xl font-semibold italic text-brand-gold"
        >
          {a.titulo}
        </h2>
        <p className="mt-2 text-sm text-foreground/90">
          {agendamento.servicoNome} {com} {agendamento.profissionalNome}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatarData(agendamento.data)} · {agendamento.horario}
        </p>

        <div className="mt-5 flex flex-col items-center gap-2">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {a.descricao}
          </p>
          <div
            className="flex items-center gap-1.5"
            role="radiogroup"
            aria-label="Nota de 1 a 5 estrelas"
          >
            {Array.from({ length: 5 }, (_, indice) => {
              const valor = indice + 1
              const preenchida = valor <= destaque
              return (
                <button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={nota === valor}
                  aria-label={`${valor} estrela${valor > 1 ? 's' : ''}`}
                  disabled={salvando}
                  onMouseEnter={() => setHover(valor)}
                  onMouseLeave={() => setHover(0)}
                  onFocus={() => setHover(valor)}
                  onBlur={() => setHover(0)}
                  onClick={() => setNota(valor)}
                  className="rounded-lg p-1 transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 disabled:opacity-60"
                >
                  <Star
                    className={cn(
                      'h-8 w-8 transition',
                      preenchida
                        ? 'fill-brand-gold text-brand-gold'
                        : 'text-muted-foreground/35',
                    )}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </div>
        </div>

        <label className="mt-5 flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{a.comentario}</span>
          <textarea
            value={comentario}
            onChange={(event) => setComentario(event.target.value.slice(0, 500))}
            rows={3}
            disabled={salvando}
            placeholder="Conte como foi o atendimento"
            className="w-full resize-none rounded-xl border border-input bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground placeholder:text-text-subtle focus:border-brand-gold/60 focus:outline-none disabled:opacity-60"
          />
        </label>

        {aviso ? (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
          >
            {aviso}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => void enviar()}
            disabled={salvando}
            className="w-full rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-105 disabled:opacity-60"
          >
            {salvando ? a.enviando : a.enviar}
          </button>
          <button
            type="button"
            onClick={onFechar}
            disabled={salvando}
            className="w-full rounded-full border border-border bg-surface-subtle px-5 py-2.5 text-sm font-medium text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated disabled:opacity-60"
          >
            Agora não
          </button>
        </div>
      </div>
    </div>
  )
}
