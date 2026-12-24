'use client'

import { ImagePlus, Images, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  adicionarFotoPortfolioAdmin,
  listarPortfolioAdmin,
  removerFotoPortfolioAdmin,
} from '@/app/acoes'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import type { Servico } from '@/models/tipos'
import type { FotoPortfolio } from '@/services/portfolio'

interface Props {
  barbeariaSlug: string
  servicos: Servico[]
}

const LADO_MAXIMO_PX = 1280
const QUALIDADE_JPEG = 0.82

// Server actions aceitam até 1 MB por requisição; reduzir a foto no navegador evita esse limite.
async function reduzirImagem(arquivo: File): Promise<File> {
  const bitmap = await createImageBitmap(arquivo)
  const escala = Math.min(1, LADO_MAXIMO_PX / Math.max(bitmap.width, bitmap.height))
  const largura = Math.round(bitmap.width * escala)
  const altura = Math.round(bitmap.height * escala)
  const canvas = document.createElement('canvas')
  canvas.width = largura
  canvas.height = altura
  const contexto = canvas.getContext('2d')
  if (!contexto) throw new Error('Não foi possível processar a imagem.')
  contexto.drawImage(bitmap, 0, 0, largura, altura)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', QUALIDADE_JPEG),
  )
  if (!blob) throw new Error('Não foi possível processar a imagem.')
  return new File([blob], 'foto.jpg', { type: 'image/jpeg' })
}

export function PortfolioPainel({ barbeariaSlug, servicos }: Props) {
  const [fotos, setFotos] = useState<FotoPortfolio[]>([])
  const [carregando, setCarregando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [removendoId, setRemovendoId] = useState<string | null>(null)
  const [erro, setErro] = useState('')
  const [titulo, setTitulo] = useState('')
  const [servicoId, setServicoId] = useState('')
  const entradaArquivo = useRef<HTMLInputElement>(null)

  const servicosAtivos = servicos.filter((s) => s.ativo)

  const carregar = useCallback(async () => {
    setCarregando(true)
    const res = await listarPortfolioAdmin(barbeariaSlug)
    if (res.ok) {
      setFotos(res.valor)
      setErro('')
    } else {
      setErro(res.mensagem)
    }
    setCarregando(false)
  }, [barbeariaSlug])

  useEffect(() => {
    void carregar()
  }, [carregar])

  async function enviar(arquivo: File) {
    setErro('')
    setEnviando(true)
    try {
      const reduzida = await reduzirImagem(arquivo)
      const formData = new FormData()
      formData.set('barbeariaSlug', barbeariaSlug)
      formData.set('arquivo', reduzida)
      formData.set('titulo', titulo)
      formData.set('servicoId', servicoId)
      const res = await adicionarFotoPortfolioAdmin(formData)
      if (!res.ok) {
        setErro(res.mensagem)
        return
      }
      setTitulo('')
      setServicoId('')
      await carregar()
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível enviar a foto.')
    } finally {
      setEnviando(false)
      if (entradaArquivo.current) entradaArquivo.current.value = ''
    }
  }

  async function remover(id: string) {
    setRemovendoId(id)
    const res = await removerFotoPortfolioAdmin(id, barbeariaSlug)
    if (res.ok) {
      setFotos((atual) => atual.filter((foto) => foto.id !== id))
    } else {
      setErro(res.mensagem)
    }
    setRemovendoId(null)
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <Images className="h-4 w-4 text-brand-gold" />
        <h3 className="font-heading text-sm font-semibold text-foreground">Portfólio de cortes</h3>
        <span className="rounded-full bg-brand-gold/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-brand-gold uppercase">
          Novo
        </span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        As fotos aparecem na página da barbearia. Ligue a foto a um serviço para o cliente tocar em
        &quot;Agendar esse corte&quot; e cair direto na reserva.
      </p>

      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input
          value={titulo}
          onChange={(event) => setTitulo(event.target.value)}
          maxLength={80}
          placeholder="Legenda (ex.: Degradê navalhado)"
          className={classeCampo}
        />
        <select
          value={servicoId}
          onChange={(event) => setServicoId(event.target.value)}
          className={classeCampo}
        >
          <option value="">Sem serviço vinculado</option>
          {servicosAtivos.map((servico) => (
            <option key={servico.id} value={servico.id}>
              {servico.nome}
            </option>
          ))}
        </select>
        <Button
          type="button"
          size="sm"
          disabled={enviando}
          onClick={() => entradaArquivo.current?.click()}
        >
          <ImagePlus className="mr-1.5 h-4 w-4" />
          {enviando ? 'Enviando…' : 'Adicionar foto'}
        </Button>
        <input
          ref={entradaArquivo}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            const arquivo = event.target.files?.[0]
            if (arquivo) void enviar(arquivo)
          }}
        />
      </div>

      {erro ? <p className="mt-2 text-xs text-red-500">{erro}</p> : null}

      {carregando ? (
        <p className="mt-4 text-xs text-muted-foreground">Carregando portfólio…</p>
      ) : fotos.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
          Nenhuma foto ainda. Adicione seus melhores cortes para atrair novos clientes.
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {fotos.map((foto) => (
            <li key={foto.id} className="overflow-hidden rounded-lg border border-border bg-surface-subtle">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto.url} alt={foto.titulo || 'Corte'} className="aspect-square w-full object-cover" />
              <div className="flex items-start justify-between gap-2 p-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-foreground">
                    {foto.titulo || 'Sem legenda'}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {foto.servicoNome ?? 'Sem serviço'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void remover(foto.id)}
                  disabled={removendoId === foto.id}
                  aria-label="Remover foto"
                  className="shrink-0 rounded-md p-1 text-muted-foreground transition hover:text-red-500 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
