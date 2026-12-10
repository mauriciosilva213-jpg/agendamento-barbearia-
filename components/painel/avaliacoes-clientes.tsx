'use client'

import { Sparkles, Star } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { listarAvaliacoesAdmin } from '@/app/acoes'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, BarbeariaPublica, Profissional } from '@/models/tipos'
import {
  EVENTO_AVALIACOES_ALTERADAS,
  filtrarAvaliacoes,
  inicioDoMesAtual,
  lerAvaliacoesLocais,
  mesclarAvaliacoes,
  simularPesquisasSatisfacao,
  type AvaliacaoCliente,
} from '@/utils/avaliacoes'
import { dataLocal, formatarDataCurta } from '@/utils/tempo'

function montarProfissionaisFiltro(
  profissionais: Profissional[],
  agenda: AgendamentoDetalhado[],
  avaliacoes: AvaliacaoCliente[],
): { id: string; nome: string }[] {
  const mapa = new Map<string, string>()

  for (const profissional of profissionais) {
    if (!profissional.id) continue
    mapa.set(profissional.id, profissional.nome)
  }
  for (const item of agenda) {
    if (!item.profissionalId) continue
    if (!mapa.has(item.profissionalId)) {
      mapa.set(item.profissionalId, item.profissionalNome)
    }
  }
  for (const item of avaliacoes) {
    if (!mapa.has(item.profissionalId)) {
      mapa.set(item.profissionalId, item.profissionalNome)
    }
  }

  return [...mapa.entries()]
    .map(([id, nome]) => ({ id, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

function EstrelasNota({ nota }: { nota: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${nota} de 5`}>
      {Array.from({ length: 5 }, (_, indice) => {
        const preenchida = indice < nota
        return (
          <Star
            key={indice}
            className={cn(
              'h-3.5 w-3.5',
              preenchida ? 'fill-brand-gold text-brand-gold' : 'text-muted-foreground/40',
            )}
            aria-hidden="true"
          />
        )
      })}
    </span>
  )
}

export function AvaliacoesClientes({
  agenda,
  barbearia,
  profissionais = [],
}: {
  agenda: AgendamentoDetalhado[]
  barbearia: BarbeariaPublica
  profissionais?: Profissional[]
}) {
  const hoje = dataLocal()

  const [avaliacoesServidor, setAvaliacoesServidor] = useState<AvaliacaoCliente[]>([])
  const [avaliacoesLocais, setAvaliacoesLocais] = useState<AvaliacaoCliente[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')
  const [avisoLocal, setAvisoLocal] = useState('')
  const [profissionalId, setProfissionalId] = useState('todos')
  const [de, setDe] = useState(() => inicioDoMesAtual())
  const [ate, setAte] = useState(hoje)

  const avaliacoes = useMemo(
    () => mesclarAvaliacoes(avaliacoesServidor, avaliacoesLocais),
    [avaliacoesServidor, avaliacoesLocais],
  )

  useEffect(() => {
    setAvaliacoesLocais(lerAvaliacoesLocais(barbearia.id))
    function sincronizar(event: Event) {
      const detalhe = (event as CustomEvent<{ barbeariaId?: string }>).detail
      if (detalhe?.barbeariaId && detalhe.barbeariaId !== barbearia.id) return
      setAvaliacoesLocais(lerAvaliacoesLocais(barbearia.id))
    }
    window.addEventListener(EVENTO_AVALIACOES_ALTERADAS, sincronizar)
    return () => window.removeEventListener(EVENTO_AVALIACOES_ALTERADAS, sincronizar)
  }, [barbearia.id])

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    setErroCarga('')
    listarAvaliacoesAdmin(barbearia.slug)
      .then((resultado) => {
        if (!ativo) return
        if (!resultado.ok) {
          setErroCarga(resultado.mensagem)
          setAvaliacoesServidor([])
          return
        }
        setAvaliacoesServidor(resultado.valor)
      })
      .catch(() => {
        if (!ativo) return
        setErroCarga('Não foi possível carregar as avaliações.')
        setAvaliacoesServidor([])
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [barbearia.slug])

  function simularFicticios() {
    const resultado = simularPesquisasSatisfacao(barbearia.id, agenda, 3)
    setAvaliacoesLocais(lerAvaliacoesLocais(barbearia.id))
    setAvisoLocal(
      `${resultado.enviadas} avaliação(ões) fictícia(s) gerada(s) via pesquisa WhatsApp.`,
    )
  }

  const profissionaisFiltro = useMemo(
    () => montarProfissionaisFiltro(profissionais, agenda, avaliacoes),
    [profissionais, agenda, avaliacoes],
  )

  const filtradas = useMemo(
    () =>
      filtrarAvaliacoes(avaliacoes, {
        profissionalId,
        de,
        ate,
      }),
    [avaliacoes, profissionalId, de, ate],
  )

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Clientes <span className="mx-1 text-muted-foreground/60">/</span> Avaliações
        </p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
              Avaliações
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Notas de Meus horários e respostas simuladas da pesquisa WhatsApp.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={simularFicticios}>
            <Sparkles className="h-4 w-4" />
            Simular fictícios
          </Button>
        </div>

        {avisoLocal ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
          >
            {avisoLocal}
          </p>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">
            Profissional
            <select
              value={profissionalId}
              onChange={(event) => setProfissionalId(event.target.value)}
              className={classeCampo}
              aria-label="Profissional"
            >
              <option value="todos">Todos</option>
              {profissionaisFiltro.map((profissional) => (
                <option key={profissional.id} value={profissional.id}>
                  {profissional.nome}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            De
            <input
              type="date"
              value={de}
              max={ate || undefined}
              onChange={(event) => setDe(event.target.value)}
              className={classeCampo}
              aria-label="Data inicial"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Até
            <input
              type="date"
              value={ate}
              min={de || undefined}
              onChange={(event) => setAte(event.target.value)}
              className={classeCampo}
              aria-label="Data final"
            />
          </label>
        </div>
      </header>

      {erroCarga ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {erroCarga}
        </p>
      ) : null}

      {carregando ? (
        <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
          Carregando avaliações…
        </p>
      ) : filtradas.length === 0 ? (
        <section className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
            <Star className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
            Nenhuma avaliação nesse período
          </h3>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            O cliente avalia em Meus horários ou pela pesquisa WhatsApp. Use “Simular fictícios”
            para testar o fluxo.
          </p>
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {filtradas.length}{' '}
            {filtradas.length === 1 ? 'avaliação' : 'avaliações'} nos filtros atuais
          </p>
          {filtradas.map((avaliacao) => (
            <article
              key={avaliacao.id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-sm font-semibold text-foreground">
                    {avaliacao.clienteNome}
                  </h3>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border border-brand-gold/30 bg-brand-gold/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand-gold',
                    )}
                  >
                    <EstrelasNota nota={avaliacao.nota} />
                    <span>{avaliacao.nota}/5</span>
                  </span>
                  {avaliacao.ficticio || avaliacao.origem === 'simulacao' ? (
                    <span className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      simulação
                    </span>
                  ) : null}
                </div>
                {avaliacao.comentario ? (
                  <p className="mt-2 text-sm text-foreground">{avaliacao.comentario}</p>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">Sem comentário.</p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  {avaliacao.profissionalNome}
                  {' · '}
                  Atendimento em {formatarDataCurta(avaliacao.dataAtendimento)}
                  {avaliacao.origem === 'whatsapp' || avaliacao.origem === 'simulacao'
                    ? ' · pesquisa WhatsApp'
                    : ''}
                </p>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
