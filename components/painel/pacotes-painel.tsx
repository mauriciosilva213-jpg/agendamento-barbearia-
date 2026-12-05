'use client'

import {
  Boxes,
  Check,
  CreditCard,
  FileText,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  ShoppingBag,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import {
  criarIdOferta,
  lerConfigPacotes,
  salvarConfigPacotes,
  type AbaPacotes,
  type FiltroOfertas,
  type FormaCobrancaPacote,
  type OfertaPacote,
  type OrdenacaoOfertas,
  type TipoOfertaPacote,
  type VistaOfertas,
} from '@/utils/pacotes-ofertas'
import { formatarPreco } from '@/utils/tempo'

function MetricCard({
  rotulo,
  valor,
  detalhe,
  icone,
  tom,
}: {
  rotulo: string
  valor: string
  detalhe: string
  icone: ReactNode
  tom: 'azul' | 'verde' | 'roxo' | 'ciano'
}) {
  const fundo =
    tom === 'verde'
      ? 'bg-emerald-50 text-emerald-700'
      : tom === 'roxo'
        ? 'bg-violet-50 text-violet-700'
        : tom === 'ciano'
          ? 'bg-sky-50 text-sky-700'
          : 'bg-brand-gold/15 text-brand-gold'

  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{rotulo}</p>
        <span className={cn('inline-flex size-8 items-center justify-center rounded-full', fundo)}>
          {icone}
        </span>
      </div>
      <p className="mt-3 font-heading text-2xl font-bold tracking-tight text-foreground">{valor}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detalhe}</p>
    </article>
  )
}

export function PacotesPainel({ barbeariaId }: { barbeariaId: string }) {
  const baseId = useId()
  const [aba, setAba] = useState<AbaPacotes>('ofertas')
  const [formaCobranca, setFormaCobranca] = useState<FormaCobrancaPacote>('online')
  const [quemVendeuAtende, setQuemVendeuAtende] = useState(true)
  const [ofertas, setOfertas] = useState<OfertaPacote[]>([])
  const [filtro, setFiltro] = useState<FiltroOfertas>('todos')
  const [ordenacao, setOrdenacao] = useState<OrdenacaoOfertas>('vendidos')
  const [vista, setVista] = useState<VistaOfertas>('grade')
  const [criando, setCriando] = useState<TipoOfertaPacote | null>(null)
  const [nomeNovo, setNomeNovo] = useState('')
  const [precoNovo, setPrecoNovo] = useState('')
  const [sessoesNovo, setSessoesNovo] = useState('10')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    const config = lerConfigPacotes(barbeariaId)
    setFormaCobranca(config.formaCobranca)
    setQuemVendeuAtende(config.quemVendeuAtende)
    setOfertas(config.ofertas)
  }, [barbeariaId])

  function persistir(proximo: {
    formaCobranca?: FormaCobrancaPacote
    quemVendeuAtende?: boolean
    ofertas?: OfertaPacote[]
  }) {
    const atual = {
      formaCobranca: proximo.formaCobranca ?? formaCobranca,
      quemVendeuAtende: proximo.quemVendeuAtende ?? quemVendeuAtende,
      ofertas: proximo.ofertas ?? ofertas,
    }
    salvarConfigPacotes(atual, barbeariaId)
  }

  function escolherCobranca(valor: FormaCobrancaPacote) {
    setFormaCobranca(valor)
    persistir({ formaCobranca: valor })
  }

  function alternarQuemVendeu() {
    const proximo = !quemVendeuAtende
    setQuemVendeuAtende(proximo)
    persistir({ quemVendeuAtende: proximo })
  }

  function abrirCriacao(tipo: TipoOfertaPacote) {
    setCriando(tipo)
    setNomeNovo('')
    setPrecoNovo('')
    setSessoesNovo(tipo === 'pacote' ? '10' : '1')
    setAviso('')
    setAba('ofertas')
  }

  function salvarOferta() {
    if (!criando) return
    const nome = nomeNovo.trim()
    const preco = Number(precoNovo.replace(',', '.'))
    const sessoes = Math.max(1, Math.round(Number(sessoesNovo) || 1))
    if (!nome) {
      setAviso('Informe um nome para a oferta.')
      return
    }
    if (!Number.isFinite(preco) || preco <= 0) {
      setAviso('Informe um preço válido.')
      return
    }
    const nova: OfertaPacote = {
      id: criarIdOferta(),
      tipo: criando,
      nome,
      descricao:
        criando === 'pacote'
          ? `${sessoes} sessões do mesmo serviço`
          : 'Serviços diferentes no mesmo atendimento',
      precoCentavos: Math.round(preco * 100),
      sessoes,
      ativo: true,
      criadoEm: new Date().toISOString(),
      vendas: 0,
    }
    const proximas = [nova, ...ofertas]
    setOfertas(proximas)
    persistir({ ofertas: proximas })
    setCriando(null)
    setAviso('')
  }

  const filtradas = useMemo(() => {
    let lista = ofertas
    if (filtro === 'pacotes') lista = lista.filter((item) => item.tipo === 'pacote')
    if (filtro === 'combos') lista = lista.filter((item) => item.tipo === 'combo')
    const copia = [...lista]
    if (ordenacao === 'vendidos') copia.sort((a, b) => b.vendas - a.vendas || a.nome.localeCompare(b.nome))
    if (ordenacao === 'recentes') copia.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    if (ordenacao === 'nome') copia.sort((a, b) => a.nome.localeCompare(b.nome))
    return copia
  }, [ofertas, filtro, ordenacao])

  const qtdPacotes = ofertas.filter((item) => item.tipo === 'pacote').length
  const qtdCombos = ofertas.filter((item) => item.tipo === 'combo').length

  const abas: { id: AbaPacotes; rotulo: string }[] = [
    { id: 'ofertas', rotulo: 'Ofertas' },
    { id: 'clientes', rotulo: 'Clientes e saldos' },
    { id: 'receber', rotulo: 'A receber' },
  ]

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
              <Boxes className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-brand-gold uppercase">
                Monetização
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Pacotes e combos
              </h2>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                Ofertas inteligentes para aumentar ticket médio e fidelizar clientes.
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[18rem]">
            <button
              type="button"
              onClick={() => abrirCriacao('combo')}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-left transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">Criar combo</span>
                <span className="block text-xs text-muted-foreground">
                  Serviços diferentes no mesmo atendimento
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => abrirCriacao('pacote')}
              className="flex items-center gap-3 rounded-xl bg-primary px-3 py-2.5 text-left text-primary-foreground transition hover:bg-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/20">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold">Criar pacote</span>
                <span className="block text-xs text-primary-foreground/80">
                  Várias sessões do mesmo serviço
                </span>
              </span>
            </button>
          </div>
        </div>
      </header>

      <div
        role="tablist"
        aria-label="Seções de pacotes"
        className="flex flex-wrap gap-2"
      >
        {abas.map((item) => {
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
                'rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                selecionada
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-foreground hover:bg-muted/80',
              )}
            >
              {item.rotulo}
            </button>
          )
        })}
      </div>

      {aba === 'ofertas' ? (
        <div
          id={`${baseId}-painel-ofertas`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-ofertas`}
          className="flex flex-col gap-4"
        >
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wide text-brand-gold uppercase">
                  Forma de cobrança
                </p>
                <h3 className="mt-0.5 font-heading text-lg font-bold text-foreground">
                  Como você vai receber dos clientes
                </h3>
                <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
                  Escolha como o cliente paga ao comprar um pacote ou combo pelo seu link público.
                  Essa decisão afeta se o pacote libera sozinho ou precisa da sua confirmação.
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              <button
                type="button"
                onClick={() => escolherCobranca('online')}
                aria-pressed={formaCobranca === 'online'}
                className={cn(
                  'relative flex h-full flex-col rounded-xl border-2 p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  formaCobranca === 'online'
                    ? 'border-brand-gold bg-brand-gold/5'
                    : 'border-border bg-card hover:bg-surface-subtle',
                )}
              >
                <span className="absolute top-3 right-3 rounded-md bg-brand-gold px-2 py-0.5 text-[10px] font-bold tracking-wide text-primary-foreground uppercase">
                  Mais conversão
                </span>
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 font-heading text-base font-semibold text-foreground">
                  Pagamento online (Mercado Pago)
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Cliente paga na hora pelo site e o pacote libera automaticamente após a
                  confirmação do pagamento.
                </p>
                <ul className="mt-3 flex flex-col gap-1.5 text-sm text-foreground">
                  {[
                    'Pacote ativa sozinho, sem trabalho manual',
                    'Cliente pode pagar no cartão ou Pix',
                    'Você recebe direto na sua conta Mercado Pago',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-gold">
                  {formaCobranca === 'online' ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Selecionado
                    </>
                  ) : (
                    'Forma de cobrança'
                  )}
                </p>
              </button>

              <button
                type="button"
                onClick={() => escolherCobranca('estabelecimento')}
                aria-pressed={formaCobranca === 'estabelecimento'}
                className={cn(
                  'relative flex h-full flex-col rounded-xl border-2 p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  formaCobranca === 'estabelecimento'
                    ? 'border-brand-gold bg-brand-gold/5'
                    : 'border-border bg-card hover:bg-surface-subtle',
                )}
              >
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-sky-50 text-sky-700">
                  <Store className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 font-heading text-base font-semibold text-foreground">
                  Pagamento no estabelecimento
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Cliente reserva pelo site e paga presencialmente na unidade. O crédito já vale
                  para agendar; você confirma o pagamento aqui quando o cliente pagar. Com sinal
                  ligado, o cliente paga o sinal online e o resto no balcão.
                </p>
                <ul className="mt-3 flex flex-col gap-1.5 text-sm text-foreground">
                  {[
                    'Cliente reserva agora e paga quando chegar',
                    'Você confirma o pagamento manualmente',
                    'Ideal para quem prefere receber em dinheiro ou maquininha',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p
                  className={cn(
                    'mt-4 inline-flex items-center gap-1.5 text-sm font-semibold',
                    formaCobranca === 'estabelecimento'
                      ? 'text-brand-gold'
                      : 'text-muted-foreground',
                  )}
                >
                  {formaCobranca === 'estabelecimento' ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Selecionado
                    </>
                  ) : (
                    <>
                      <span
                        className="inline-block size-4 rounded-full border border-border"
                        aria-hidden="true"
                      />
                      Forma de cobrança
                    </>
                  )}
                </p>
              </button>
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Quem vendeu atende as sessões
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Ligado: o crédito do pacote fica vinculado a quem vendeu. Desligado: qualquer
                profissional da equipe pode atender as sessões do pacote.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={quemVendeuAtende}
              aria-label="Quem vendeu atende as sessões"
              onClick={alternarQuemVendeu}
              className={cn(
                'relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                quemVendeuAtende ? 'bg-brand-gold' : 'bg-muted',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
                  quemVendeuAtende && 'translate-x-5',
                )}
              />
            </button>
          </section>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              rotulo="Receita gerada por pacotes"
              valor="R$ 0,00"
              detalhe="vendas confirmadas no mês"
              tom="azul"
              icone={<Wallet className="h-4 w-4" aria-hidden="true" />}
            />
            <MetricCard
              rotulo="Pacotes vendidos (mês)"
              valor="0"
              detalhe="compras confirmadas"
              tom="verde"
              icone={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
            />
            <MetricCard
              rotulo="Taxa de recompra"
              valor="—"
              detalhe="sem base suficiente"
              tom="roxo"
              icone={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            />
            <MetricCard
              rotulo="Ticket médio com pacote"
              valor="—"
              detalhe="sem base avulsa no mês"
              tom="ciano"
              icone={<TrendingUp className="h-4 w-4" aria-hidden="true" />}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2">
            <div role="tablist" aria-label="Filtro de ofertas" className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'todos', rotulo: `Todos (${ofertas.length})` },
                  { id: 'pacotes', rotulo: `Pacotes (${qtdPacotes})` },
                  { id: 'combos', rotulo: `Combos (${qtdCombos})` },
                ] as const
              ).map((item) => {
                const selecionada = filtro === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selecionada}
                    onClick={() => setFiltro(item.id)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selecionada
                        ? 'border-b-2 border-brand-gold text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {item.rotulo}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor={`${baseId}-ordenar`}>
                Ordenar ofertas
              </label>
              <select
                id={`${baseId}-ordenar`}
                value={ordenacao}
                onChange={(event) => setOrdenacao(event.target.value as OrdenacaoOfertas)}
                className={cn(classeCampo, 'h-8 w-auto text-xs')}
              >
                <option value="vendidos">Ordenar por: Mais vendidos</option>
                <option value="recentes">Ordenar por: Mais recentes</option>
                <option value="nome">Ordenar por: Nome</option>
              </select>
              <div className="inline-flex rounded-lg border border-border p-0.5">
                <button
                  type="button"
                  aria-pressed={vista === 'grade'}
                  aria-label="Vista em grade"
                  onClick={() => setVista('grade')}
                  className={cn(
                    'rounded-md p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    vista === 'grade' ? 'bg-brand-gold/15 text-brand-gold' : 'text-muted-foreground',
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-pressed={vista === 'lista'}
                  aria-label="Vista em lista"
                  onClick={() => setVista('lista')}
                  className={cn(
                    'rounded-md p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    vista === 'lista' ? 'bg-brand-gold/15 text-brand-gold' : 'text-muted-foreground',
                  )}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {filtradas.length === 0 ? (
            <section className="flex min-h-[16rem] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle px-4 py-10 text-center">
              <span className="inline-flex size-14 items-center justify-center rounded-2xl border border-brand-gold/30 text-brand-gold">
                <Boxes className="h-7 w-7" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-heading text-lg font-bold text-foreground">
                Crie seu primeiro pacote
              </h3>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Pacotes ajudam você a vender mais e fidelizar clientes. Exemplo: 10 sessões por R$
                300 com economia clara para o cliente.
              </p>
              <Button type="button" className="mt-5" onClick={() => abrirCriacao('pacote')}>
                <Plus className="h-4 w-4" />
                Criar pacote
              </Button>
            </section>
          ) : (
            <ul
              className={cn(
                vista === 'grade'
                  ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'
                  : 'flex flex-col gap-3',
              )}
            >
              {filtradas.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        {item.tipo === 'pacote' ? 'Pacote' : 'Combo'}
                      </p>
                      <h3 className="mt-1 font-heading text-base font-semibold text-foreground">
                        {item.nome}
                      </h3>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-700 uppercase">
                      Ativo
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{item.descricao}</p>
                  <p className="mt-3 font-heading text-lg font-bold text-foreground">
                    {formatarPreco(item.precoCentavos / 100)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.sessoes} {item.sessoes === 1 ? 'sessão' : 'sessões'} · {item.vendas}{' '}
                    {item.vendas === 1 ? 'venda' : 'vendas'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {aba === 'clientes' ? (
        <section
          id={`${baseId}-painel-clientes`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-clientes`}
          className="rounded-xl border border-border bg-card px-4 py-10 text-center"
        >
          <h3 className="font-heading text-base font-semibold text-foreground">
            Clientes e saldos
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Quando houver pacotes vendidos, os créditos e saldos dos clientes aparecem aqui.
          </p>
        </section>
      ) : null}

      {aba === 'receber' ? (
        <section
          id={`${baseId}-painel-receber`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-receber`}
          className="rounded-xl border border-border bg-card px-4 py-10 text-center"
        >
          <h3 className="font-heading text-base font-semibold text-foreground">A receber</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Reservas com pagamento no estabelecimento aguardando confirmação vão aparecer nesta
            lista.
          </p>
        </section>
      ) : null}

      {criando ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-dialog-titulo`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setCriando(null)
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-xl">
            <h3
              id={`${baseId}-dialog-titulo`}
              className="font-heading text-lg font-bold text-foreground"
            >
              {criando === 'pacote' ? 'Criar pacote' : 'Criar combo'}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {criando === 'pacote'
                ? 'Várias sessões do mesmo serviço com preço fechado.'
                : 'Serviços diferentes reunidos no mesmo atendimento.'}
            </p>

            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label htmlFor={`${baseId}-nome`} className="text-sm font-medium text-foreground">
                  Nome
                </label>
                <input
                  id={`${baseId}-nome`}
                  className={cn(classeCampo, 'mt-1')}
                  value={nomeNovo}
                  onChange={(event) => setNomeNovo(event.target.value)}
                  placeholder={criando === 'pacote' ? 'Ex.: 10 cortes' : 'Ex.: Corte + barba'}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor={`${baseId}-preco`} className="text-sm font-medium text-foreground">
                    Preço (R$)
                  </label>
                  <input
                    id={`${baseId}-preco`}
                    className={cn(classeCampo, 'mt-1')}
                    inputMode="decimal"
                    value={precoNovo}
                    onChange={(event) => setPrecoNovo(event.target.value)}
                    placeholder="300"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${baseId}-sessoes`}
                    className="text-sm font-medium text-foreground"
                  >
                    Sessões
                  </label>
                  <input
                    id={`${baseId}-sessoes`}
                    className={cn(classeCampo, 'mt-1')}
                    inputMode="numeric"
                    value={sessoesNovo}
                    onChange={(event) => setSessoesNovo(event.target.value)}
                  />
                </div>
              </div>
              {aviso ? (
                <p role="alert" className="text-sm text-destructive">
                  {aviso}
                </p>
              ) : null}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCriando(null)}>
                Cancelar
              </Button>
              <Button type="button" onClick={salvarOferta}>
                Salvar oferta
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
