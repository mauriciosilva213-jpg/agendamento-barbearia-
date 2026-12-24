'use client'

import { CheckCircle2, Clock, Hourglass, MessageCircle, RefreshCw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  atualizarStatusListaEsperaAdmin,
  listarListaEsperaAdmin,
  removerListaEsperaAdmin,
} from '@/app/acoes'
import { Button } from '@/components/ui/button'
import type { ItemListaEspera, PeriodoListaEspera, StatusListaEspera } from '@/services/lista-espera'
import { apenasDigitos, formatarTelefone } from '@/utils/telefone'

interface Props {
  barbeariaSlug: string
  barbeariaNome: string
}

const ROTULO_PERIODO: Record<PeriodoListaEspera, string> = {
  qualquer: 'Qualquer horário',
  manha: 'Manhã',
  tarde: 'Tarde',
  noite: 'Noite',
}

const ROTULO_STATUS: Record<StatusListaEspera, string> = {
  aguardando: 'Aguardando',
  avisado: 'Avisado',
  agendado: 'Agendado',
  cancelado: 'Cancelado',
}

const COR_STATUS: Record<StatusListaEspera, string> = {
  aguardando: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  avisado: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  agendado: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  cancelado: 'bg-muted text-muted-foreground border-border',
}

function formatarDataBr(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split('-')
  if (!ano || !mes || !dia) return dataIso
  return `${dia}/${mes}/${ano}`
}

function montarLinkWhatsappVaga(
  item: ItemListaEspera,
  barbeariaNome: string,
  barbeariaSlug: string,
): string | null {
  const digitos = apenasDigitos(item.telefone)
  if (digitos.length < 10) return null
  const numero = digitos.startsWith('55') ? digitos : `55${digitos}`
  const origem = typeof window !== 'undefined' ? window.location.origin : ''
  const linkAgendar = origem ? `${origem}/b/${barbeariaSlug}/agendar` : ''
  const primeiroNome = item.clienteNome.trim().split(/\s+/)[0] || item.clienteNome
  const texto = `Olá, ${primeiroNome}! Abriu uma vaga na ${barbeariaNome} para ${item.servicoNome} com ${item.profissionalNome} no dia ${formatarDataBr(item.data)}. Quer reservar?${linkAgendar ? ` ${linkAgendar}` : ''}`
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}

export function ListaEsperaPainel({ barbeariaSlug, barbeariaNome }: Props) {
  const [itens, setItens] = useState<ItemListaEspera[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [filtro, setFiltro] = useState<'ativos' | 'todos'>('ativos')
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro('')
    const res = await listarListaEsperaAdmin(barbeariaSlug)
    if (res.ok) {
      setItens(res.valor)
    } else {
      setErro(res.mensagem)
    }
    setCarregando(false)
  }, [barbeariaSlug])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const filtrados = useMemo(() => {
    if (filtro === 'todos') return itens
    return itens.filter((item) => item.status === 'aguardando' || item.status === 'avisado')
  }, [itens, filtro])

  const totalAguardando = useMemo(
    () => itens.filter((i) => i.status === 'aguardando').length,
    [itens],
  )

  async function mudarStatus(id: string, status: StatusListaEspera) {
    setOcupadoId(id)
    setErro('')
    const res = await atualizarStatusListaEsperaAdmin(id, status, barbeariaSlug)
    if (res.ok) {
      setItens((atual) =>
        atual.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                avisadoEm: status === 'avisado' ? new Date().toISOString() : item.avisadoEm,
              }
            : item,
        ),
      )
    } else {
      setErro(res.mensagem)
    }
    setOcupadoId(null)
  }

  async function remover(id: string) {
    setOcupadoId(id)
    setErro('')
    const res = await removerListaEsperaAdmin(id, barbeariaSlug)
    if (res.ok) {
      setItens((atual) => atual.filter((item) => item.id !== id))
    } else {
      setErro(res.mensagem)
    }
    setOcupadoId(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5">
        <div>
          <div className="flex items-center gap-2">
            <Hourglass className="h-5 w-5 text-brand-gold" />
            <h2 className="text-lg font-semibold text-foreground">Lista de espera</h2>
            {totalAguardando > 0 ? (
              <span className="rounded-full bg-brand-gold/15 px-2.5 py-0.5 text-xs font-semibold text-brand-gold">
                {totalAguardando} aguardando
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Clientes interessados em datas lotadas. Quando alguém cancela, quem informou e-mail é
            avisado automaticamente — e você também pode chamar no WhatsApp com 1 clique.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-border bg-surface-subtle p-1 text-xs">
            <button
              type="button"
              onClick={() => setFiltro('ativos')}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                filtro === 'ativos'
                  ? 'bg-brand-gold text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Aguardando / Avisados
            </button>
            <button
              type="button"
              onClick={() => setFiltro('todos')}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                filtro === 'todos'
                  ? 'bg-brand-gold text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Todos ({itens.length})
            </button>
          </div>

          <Button variant="outline" size="sm" onClick={() => void carregar()} disabled={carregando}>
            <RefreshCw className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {erro ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {erro}
        </div>
      ) : null}

      {carregando ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Carregando lista de espera…
        </div>
      ) : filtrados.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <Clock className="mx-auto h-8 w-8 text-muted-foreground/60" />
          <p className="mt-2 text-sm font-medium text-foreground">
            Nenhum cliente na lista de espera.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Quando um cliente não encontrar horário livre na página de agendamento, ele poderá se
            inscrever aqui.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {filtrados.map((item) => {
            const linkWa = montarLinkWhatsappVaga(item, barbeariaNome, barbeariaSlug)
            const desabilitado = ocupadoId === item.id
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">{item.clienteNome}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${COR_STATUS[item.status]}`}
                    >
                      {ROTULO_STATUS[item.status]}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <strong className="text-foreground">{formatarDataBr(item.data)}</strong> ·{' '}
                    {ROTULO_PERIODO[item.periodo]} · {item.servicoNome} com {item.profissionalNome}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tel: {formatarTelefone(item.telefone)}
                    {item.email ? ` · ${item.email}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {linkWa ? (
                    <a
                      href={linkWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (item.status === 'aguardando') {
                          void mudarStatus(item.id, 'avisado')
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Avisar no WhatsApp
                    </a>
                  ) : null}

                  {item.status !== 'agendado' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={desabilitado}
                      onClick={() => void mudarStatus(item.id, 'agendado')}
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      Agendado
                    </Button>
                  ) : null}

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={desabilitado}
                    onClick={() => void remover(item.id)}
                    title="Remover da lista"
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
