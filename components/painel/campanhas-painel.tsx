'use client'

import { ArrowLeft, Copy, Plus, Share2, Trash2 } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { listarOptInWhatsappNovidades } from '@/utils/clientes'
import {
  compartilharTexto,
  copiarTexto,
  linkWhatsAppComTexto,
} from '@/utils/divulgacao'
import { formatarDataCurta } from '@/utils/tempo'

interface Campanha {
  id: string
  titulo: string
  mensagem: string
  criadoEm: string
}

const CHAVE_CAMPANHAS = 'barbergold-campanhas'

function lerCampanhas(barbeariaId: string): Campanha[] {
  if (typeof window === 'undefined') return []
  try {
    const bruto = window.localStorage.getItem(
      chaveStorageDaBarbearia(CHAVE_CAMPANHAS, barbeariaId),
    )
    if (!bruto) return []
    const parsed = JSON.parse(bruto) as Campanha[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function salvarCampanhas(barbeariaId: string, itens: Campanha[]) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_CAMPANHAS, barbeariaId),
    JSON.stringify(itens),
  )
}

export function CampanhasPainel({
  barbeariaId,
  agenda = [],
  onAbrirAgendaOnline,
  onAbrirWhatsApp,
}: {
  barbeariaId: string
  agenda?: AgendamentoDetalhado[]
  onAbrirAgendaOnline?: () => void
  onAbrirWhatsApp?: () => void
}) {
  const baseId = useId()
  const [campanhas, setCampanhas] = useState<Campanha[]>([])
  const [tela, setTela] = useState<'lista' | 'nova'>('lista')
  const [passo, setPasso] = useState(1)
  const [titulo, setTitulo] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [aviso, setAviso] = useState('')

  const optIns = useMemo(
    () => listarOptInWhatsappNovidades(agenda, barbeariaId),
    [agenda, barbeariaId],
  )

  useEffect(() => {
    setCampanhas(lerCampanhas(barbeariaId))
  }, [barbeariaId])

  function abrirNova() {
    setTela('nova')
    setPasso(1)
    setTitulo('')
    setMensagem('')
    setAviso('')
  }

  function voltarLista() {
    setTela('lista')
    setPasso(1)
    setAviso('')
  }

  function voltarPasso() {
    if (passo <= 1) {
      voltarLista()
      return
    }
    setPasso((atual) => atual - 1)
    setAviso('')
  }

  function continuar() {
    if (passo === 1) {
      setPasso(2)
      setAviso('')
      return
    }
    if (passo === 2) {
      if (!titulo.trim()) {
        setAviso('Informe o título da campanha.')
        return
      }
      if (!mensagem.trim()) {
        setAviso('Informe a mensagem da campanha.')
        return
      }
      setPasso(3)
      setAviso('')
      return
    }
    criarCampanha()
  }

  function criarCampanha() {
    const tituloLimpo = titulo.trim()
    const mensagemLimpa = mensagem.trim()
    if (!tituloLimpo || !mensagemLimpa) {
      setAviso('Preencha título e mensagem antes de criar.')
      setPasso(2)
      return
    }
    const nova: Campanha = {
      id: `campanha-${Date.now().toString(36)}`,
      titulo: tituloLimpo,
      mensagem: mensagemLimpa,
      criadoEm: new Date().toISOString(),
    }
    const proximas = [nova, ...campanhas]
    setCampanhas(proximas)
    salvarCampanhas(barbeariaId, proximas)
    voltarLista()
  }

  async function copiarMensagem(item: Campanha) {
    const ok = await copiarTexto(item.mensagem)
    setAviso(ok ? 'Mensagem copiada.' : 'Não foi possível copiar.')
  }

  async function compartilharMensagem(item: Campanha) {
    const resultado = await compartilharTexto({
      titulo: item.titulo,
      texto: item.mensagem,
    })
    if (resultado === 'falhou') {
      window.open(linkWhatsAppComTexto(item.mensagem), '_blank', 'noopener,noreferrer')
    }
    setAviso('Mensagem pronta para enviar no WhatsApp.')
  }

  function enviarParaOptIn(item: Campanha) {
    if (optIns.length === 0) {
      setAviso('Nenhum cliente com opt-in de novidades ainda.')
      return
    }
    const primeiro = optIns[0]
    window.open(
      linkWhatsAppComTexto(item.mensagem, primeiro.telefone),
      '_blank',
      'noopener,noreferrer',
    )
    setAviso(
      `Abrindo WhatsApp para ${primeiro.nome}. Há ${optIns.length} cliente(s) com opt-in — envie um a um.`,
    )
  }

  function removerCampanha(id: string) {
    const proximas = campanhas.filter((item) => item.id !== id)
    setCampanhas(proximas)
    salvarCampanhas(barbeariaId, proximas)
    setAviso('Campanha removida.')
  }

  if (tela === 'nova') {
    return (
      <div className="flex flex-col gap-4">
        <header className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 sm:px-4">
          <button
            type="button"
            aria-label="Voltar"
            onClick={voltarPasso}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
            Nova campanha
          </h2>
        </header>

        <section className="rounded-xl border border-border bg-card px-4 py-5 sm:px-5">
          <p className="text-sm text-muted-foreground">Passo {passo} de 3</p>
          <h3 className="mt-1 font-heading text-xl font-bold tracking-tight text-foreground">
            {passo === 1 ? 'Canal' : passo === 2 ? 'Conteúdo' : 'Revisão'}
          </h3>

          {passo === 1 ? (
            <div className="mt-5 flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                Campanhas saem pelo WhatsApp para quem aceitou receber novidades na reserva ou no
                cadastro.
              </p>
              <div className="rounded-xl border border-brand-gold/35 bg-brand-gold/10 px-3 py-3">
                <p className="text-[11px] font-bold tracking-wide text-brand-gold uppercase">
                  Importante · tarifas Meta
                </p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-foreground">
                  Campanha promocional = categoria marketing na Meta.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  A tarifa é cobrada diretamente pela Meta, fora da assinatura BarberGold, e em
                  geral é bem mais alta que lembretes/confirmações (utilidade). Use campanha com
                  opt-in e ciente desse custo.
                </p>
              </div>
              <p className="rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground">
                Clientes com opt-in agora: <strong>{optIns.length}</strong>
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={() => onAbrirWhatsApp?.()}>
                  Abrir painel WhatsApp
                </Button>
                <Button type="button" variant="outline" onClick={() => onAbrirAgendaOnline?.()}>
                  Ver agenda online
                </Button>
              </div>
            </div>
          ) : null}

          {passo === 2 ? (
            <div className="mt-5 flex flex-col gap-4">
              <div>
                <label htmlFor={`${baseId}-titulo`} className="text-sm font-medium">
                  Título
                </label>
                <input
                  id={`${baseId}-titulo`}
                  className={cn(classeCampo, 'mt-1')}
                  value={titulo}
                  onChange={(event) => setTitulo(event.target.value)}
                  placeholder="Promoção da semana"
                />
              </div>
              <div>
                <label htmlFor={`${baseId}-mensagem`} className="text-sm font-medium">
                  Mensagem no WhatsApp
                </label>
                <textarea
                  id={`${baseId}-mensagem`}
                  rows={5}
                  className={cn(classeCampo, 'mt-1 min-h-[8rem] resize-y')}
                  value={mensagem}
                  onChange={(event) => setMensagem(event.target.value)}
                  placeholder="Olá! Temos uma novidade especial para você…"
                />
              </div>
            </div>
          ) : null}

          {passo === 3 ? (
            <div className="mt-5 rounded-xl border border-border bg-surface-subtle px-4 py-4">
              <p className="font-heading text-base font-semibold text-foreground">
                {titulo.trim() || 'Sem título'}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                {mensagem.trim() || 'Sem mensagem'}
              </p>
            </div>
          ) : null}

          {aviso ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {aviso}
            </p>
          ) : null}

          <div className="mt-8 flex justify-end">
            <Button type="button" onClick={continuar}>
              {passo === 3 ? 'Criar campanha' : 'Continuar'}
            </Button>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Campanhas
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Novidades e promoções pelo WhatsApp para quem aceitou receber. Opt-ins atuais:{' '}
            <strong className="text-foreground">{optIns.length}</strong>
          </p>
        </div>
        <Button type="button" onClick={abrirNova}>
          <Plus className="h-4 w-4" />
          Nova campanha
        </Button>
      </header>

      {aviso ? (
        <p role="status" className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm">
          {aviso}
        </p>
      ) : null}

      {campanhas.length === 0 ? (
        <section className="rounded-xl border border-border bg-card px-4 py-6 sm:px-5">
          <p className="font-heading text-base font-semibold text-foreground">
            Nenhuma campanha ainda.
          </p>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Crie uma mensagem, copie ou envie pelo WhatsApp para clientes com opt-in na reserva.
          </p>
          <Button type="button" variant="outline" className="mt-5" onClick={abrirNova}>
            <Plus className="h-4 w-4" />
            Nova campanha
          </Button>
        </section>
      ) : (
        <ul className="flex flex-col gap-3">
          {campanhas.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-border bg-card px-4 py-3.5 sm:px-5"
            >
              <p className="font-heading text-base font-semibold text-foreground">
                {item.titulo}
              </p>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.mensagem}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Criada em {formatarDataCurta(item.criadoEm.slice(0, 10))}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => void copiarMensagem(item)}>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void compartilharMensagem(item)}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Compartilhar
                </Button>
                <Button type="button" size="sm" onClick={() => enviarParaOptIn(item)}>
                  Enviar no WhatsApp
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => removerCampanha(item.id)}
                  aria-label={`Remover campanha ${item.titulo}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
