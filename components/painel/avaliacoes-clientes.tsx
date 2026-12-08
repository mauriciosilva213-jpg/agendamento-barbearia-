'use client'

import { Star } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { listarAvaliacoesAdmin } from '@/app/acoes'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, BarbeariaPublica, Profissional } from '@/models/tipos'
import {
  filtrarAvaliacoes,
  inicioDoMesAtual,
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

  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoCliente[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')
  const [profissionalId, setProfissionalId] = useState('todos')
  const [de, setDe] = useState(() => inicioDoMesAtual())
  const [ate, setAte] = useState(hoje)

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    setErroCarga('')
    listarAvaliacoesAdmin(barbearia.slug)
      .then((resultado) => {
        if (!ativo) return
        if (!resultado.ok) {
          setErroCarga(resultado.mensagem)
          setAvaliacoes([])
          return
        }
        setAvaliacoes(resultado.valor)
      })
      .catch(() => {
        if (!ativo) return
        setErroCarga('Não foi possível carregar as avaliações.')
        setAvaliacoes([])
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [barbearia.slug])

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
        <div className="mt-3 min-w-0">
          <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
            Avaliações
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Notas e comentários que os clientes enviam em Meus horários depois do atendimento
            concluído.
          </p>
        </div>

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
            O cliente avalia em Meus horários após o status Concluído. Troque as datas ou o
            profissional se precisar.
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
                </p>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
