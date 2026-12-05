'use client'

import {
  ArrowDownRight,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Crown,
  Gauge,
  Info,
  PiggyBank,
  Plus,
  Scissors,
  TriangleAlert,
  TrendingDown,
  Users,
  Wallet,
} from 'lucide-react'
import { useId, useMemo, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatarPreco } from '@/utils/tempo'

type AbaClube = 'visao' | 'assinantes' | 'cobrancas' | 'planos' | 'config'
type FiltroCobranca = 'todas' | 'normais' | 'falha'

const ABAS: { id: AbaClube; rotulo: string }[] = [
  { id: 'visao', rotulo: 'Visão geral' },
  { id: 'assinantes', rotulo: 'Assinantes' },
  { id: 'cobrancas', rotulo: 'Cobranças' },
  { id: 'planos', rotulo: 'Planos' },
  { id: 'config', rotulo: 'Configurações' },
]

const MESES_CURTOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

function MetricMini({
  titulo,
  valor,
  detalhe,
  icone,
  tom,
  extra,
}: {
  titulo: string
  valor: string
  detalhe: string
  icone: ReactNode
  tom: 'azul' | 'verde' | 'vermelho' | 'roxo' | 'ciano'
  extra?: ReactNode
}) {
  const fundo =
    tom === 'verde'
      ? 'bg-emerald-50 text-emerald-700'
      : tom === 'vermelho'
        ? 'bg-red-50 text-red-700'
        : tom === 'roxo'
          ? 'bg-violet-50 text-violet-700'
          : tom === 'ciano'
            ? 'bg-sky-50 text-sky-700'
            : 'bg-brand-gold/15 text-brand-gold'

  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{titulo}</p>
        <span className={cn('inline-flex size-8 items-center justify-center rounded-lg', fundo)}>
          {icone}
        </span>
      </div>
      <p className="mt-3 font-heading text-2xl font-bold tracking-tight text-foreground">{valor}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detalhe}</p>
      {extra}
    </article>
  )
}

export function ClubePainel() {
  const baseId = useId()
  const [aba, setAba] = useState<AbaClube>('visao')
  const [mesRecebido, setMesRecebido] = useState(() => new Date().getMonth())
  const [anoAgenda, setAnoAgenda] = useState(() => new Date().getFullYear())
  const [mesAgenda, setMesAgenda] = useState(() => new Date().getMonth())
  const [filtroCobranca, setFiltroCobranca] = useState<FiltroCobranca>('todas')

  const mesesSpark = useMemo(() => {
    const base = new Date()
    const lista: { indice: number; rotulo: string }[] = []
    for (let i = 5; i >= 0; i -= 1) {
      const data = new Date(base.getFullYear(), base.getMonth() - i, 1)
      lista.push({ indice: data.getMonth(), rotulo: MESES_CURTOS[data.getMonth()] })
    }
    return lista
  }, [])

  const nomeMesAgenda = new Date(anoAgenda, mesAgenda, 1).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  })
  const nomeMesAgendaCap =
    nomeMesAgenda.charAt(0).toUpperCase() + nomeMesAgenda.slice(1)

  const nomeMesUso = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  const nomeMesUsoCap = nomeMesUso.charAt(0).toUpperCase() + nomeMesUso.slice(1)

  function mudarMesAgenda(delta: number) {
    const data = new Date(anoAgenda, mesAgenda + delta, 1)
    setAnoAgenda(data.getFullYear())
    setMesAgenda(data.getMonth())
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-brand-gold uppercase">
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            Clube de Assinatura
          </p>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">
            Clube
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie as assinaturas do seu negócio.
          </p>
        </div>
        <Button type="button">
          <Plus className="h-4 w-4" />
          Novo assinante
        </Button>
      </header>

      <div
        role="tablist"
        aria-label="Seções do clube"
        className="flex flex-wrap gap-1 rounded-full border border-border bg-card p-1"
      >
        {ABAS.map((item) => {
          const selecionada = aba === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selecionada}
              id={`${baseId}-aba-${item.id}`}
              aria-controls={`${baseId}-painel-${item.id}`}
              onClick={() => setAba(item.id)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                selecionada
                  ? 'bg-muted text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.rotulo}
            </button>
          )
        })}
      </div>

      {aba === 'visao' ? (
        <div
          id={`${baseId}-painel-visao`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-visao`}
          className="flex flex-col gap-4"
        >
          {/* Figura 1 */}
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-heading text-base font-semibold text-foreground">
                  Dinheiro do clube
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                  Quanto o clube rende por mês, o que está vencido e quem saiu em {nomeMesUsoCap}.
                </p>
              </div>
              <button
                type="button"
                className="text-sm font-semibold text-brand-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Ver relatórios
              </button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <MetricMini
                titulo="Receita recorrente"
                valor={formatarPreco(0)}
                detalhe="por mês · 0 assinaturas com o ciclo pago"
                tom="azul"
                icone={<Wallet className="h-4 w-4" aria-hidden="true" />}
              />
              <MetricMini
                titulo="Assinantes ativos"
                valor="0"
                detalhe="Inclui assinaturas em período de teste"
                tom="verde"
                icone={<Users className="h-4 w-4" aria-hidden="true" />}
                extra={
                  <svg
                    viewBox="0 0 80 24"
                    className="mt-2 h-6 w-full text-emerald-500"
                    aria-hidden="true"
                  >
                    <polyline
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      points="0,18 12,16 24,17 36,14 48,15 60,12 72,13 80,10"
                    />
                  </svg>
                }
              />
              <MetricMini
                titulo="Em atraso"
                valor={formatarPreco(0)}
                detalhe="0 cobranças vencidas"
                tom="vermelho"
                icone={<TriangleAlert className="h-4 w-4" aria-hidden="true" />}
              />
              <MetricMini
                titulo="Cancelamentos do mês"
                valor="—"
                detalhe="Nenhuma assinatura paga no dia 1"
                tom="roxo"
                icone={<TrendingDown className="h-4 w-4" aria-hidden="true" />}
              />
              <MetricMini
                titulo="Pacotes pagos sem sessão"
                valor={formatarPreco(0)}
                detalhe="0 pacotes"
                tom="ciano"
                icone={<Boxes className="h-4 w-4" aria-hidden="true" />}
              />
            </div>
          </section>

          {/* Figura 2 */}
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h3 className="font-heading text-base font-semibold text-foreground">
              Recebido por mês
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Os últimos seis meses. Escolha um mês para ver a agenda dele.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
              {MESES_CURTOS[mesRecebido]}: {formatarPreco(0)}
              <Info className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </p>

            <div className="mt-4 flex h-28 items-end justify-between gap-2 rounded-lg border border-dashed border-border bg-surface-subtle px-3 py-2">
              {mesesSpark.map((mes) => (
                <button
                  key={mes.rotulo}
                  type="button"
                  onClick={() => {
                    setMesRecebido(mes.indice)
                    setMesAgenda(mes.indice)
                  }}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1 rounded-md px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-pressed={mesRecebido === mes.indice}
                >
                  <span
                    className={cn(
                      'w-full max-w-8 rounded-t-sm',
                      mesRecebido === mes.indice ? 'bg-brand-gold/40' : 'bg-muted',
                    )}
                    style={{ height: '12%' }}
                  />
                </button>
              ))}
            </div>

            <div className="mt-2 flex justify-between gap-2 border-t border-border pt-2">
              {mesesSpark.map((mes) => (
                <button
                  key={`rotulo-${mes.rotulo}`}
                  type="button"
                  onClick={() => {
                    setMesRecebido(mes.indice)
                    setMesAgenda(mes.indice)
                  }}
                  className={cn(
                    'flex-1 text-center text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    mesRecebido === mes.indice ? 'text-brand-gold' : 'text-muted-foreground',
                  )}
                >
                  {mes.rotulo}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h3 className="font-heading text-base font-semibold text-foreground">
              Agenda de cobranças
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              O que entrou e o que falta receber em cada dia do mês.
            </p>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Mês anterior"
                    onClick={() => mudarMesAgenda(-1)}
                    className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <p className="min-w-[10rem] text-center text-sm font-semibold text-foreground">
                    {nomeMesAgendaCap}
                  </p>
                  <button
                    type="button"
                    aria-label="Próximo mês"
                    onClick={() => mudarMesAgenda(1)}
                    className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  Recebido <span className="font-semibold text-emerald-700">{formatarPreco(0)}</span>
                  {' · '}A receber {formatarPreco(0)}
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filtro de cobranças"
                className="inline-flex rounded-full border border-border bg-surface-subtle p-1"
              >
                {(
                  [
                    { id: 'todas', rotulo: 'Todas' },
                    { id: 'normais', rotulo: 'Normais' },
                    { id: 'falha', rotulo: 'Com falha' },
                  ] as const
                ).map((item) => {
                  const selecionada = filtroCobranca === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selecionada}
                      onClick={() => setFiltroCobranca(item.id)}
                      className={cn(
                        'rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        selecionada
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {item.rotulo}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-4 flex min-h-[10rem] items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle px-4 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                Nenhuma cobrança em {nomeMesAgendaCap}.
              </p>
            </div>
          </section>

          {/* Figura 3 */}
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h3 className="font-heading text-base font-semibold text-foreground">Uso do clube</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Utilização, créditos e atendimentos em {nomeMesUsoCap}.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricMini
                titulo="Taxa de utilização"
                valor="Não se aplica"
                detalhe="Sem créditos concedidos no período"
                tom="azul"
                icone={<Gauge className="h-4 w-4" aria-hidden="true" />}
              />
              <MetricMini
                titulo="Créditos não utilizados"
                valor="—"
                detalhe="Nenhum crédito concedido no período"
                tom="ciano"
                icone={<PiggyBank className="h-4 w-4" aria-hidden="true" />}
              />
              <MetricMini
                titulo="Atendimentos pelo Clube"
                valor="0"
                detalhe={`Em ${nomeMesUsoCap}`}
                tom="verde"
                icone={<Scissors className="h-4 w-4" aria-hidden="true" />}
              />
              <MetricMini
                titulo="Equivalente avulso"
                valor={formatarPreco(0)}
                detalhe="Se fossem cobrados no avulso, no mês calendário"
                tom="verde"
                icone={<Wallet className="h-4 w-4" aria-hidden="true" />}
              />
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card px-4 py-4 sm:px-5">
            <div className="flex items-start gap-2">
              <ArrowDownRight className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <div>
                <h3 className="font-heading text-base font-semibold text-foreground">
                  Precisa de atenção
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">Nada exige ação agora.</p>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <section
          id={`${baseId}-painel-${aba}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-${aba}`}
          className="rounded-xl border border-border bg-card px-4 py-10 text-center"
        >
          <h3 className="font-heading text-base font-semibold text-foreground">
            {ABAS.find((item) => item.id === aba)?.rotulo}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Esta aba ainda está em preparação. Use a visão geral para acompanhar o dinheiro e o uso
            do clube.
          </p>
        </section>
      )}
    </div>
  )
}
