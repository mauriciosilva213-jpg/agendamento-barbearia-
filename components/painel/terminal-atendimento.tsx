'use client'

import { Gift, MonitorSmartphone, Package, Ticket, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { concluirReserva, criarAgendamentoAdmin } from '@/app/acoes'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import type { AgendamentoDetalhado, Profissional, Servico } from '@/models/tipos'
import {
  lerProdutosEstoque,
  registrarVendaProduto,
  type ProdutoEstoque,
} from '@/utils/estoque'
import {
  lerConfigFidelidade,
  lerNiveisFidelidade,
  lerRecompensasFidelidade,
  lerResgatesFidelidade,
  montarContasFidelidade,
  resgatarRecompensaFidelidade,
  type RecompensaFidelidade,
} from '@/utils/fidelidade'
import {
  gravarPagamentoTerminal,
  pagamentosNoDia,
  rotuloFormaPagamentoTerminal,
  type FormaPagamentoTerminal,
  type PagamentoTerminal,
} from '@/utils/pagamentos-terminal'
import { apenasDigitos } from '@/utils/telefone'
import {
  dataHoraLocalAtual,
  dataLocal,
  formatarPreco,
  horarioDeMinutos,
  minutosDoHorario,
} from '@/utils/tempo'
import {
  resgatarVoucher,
  validarVoucherParaUso,
  type VoucherVendido,
} from '@/utils/vouchers'

type ItemCarrinho =
  | {
      key: string
      tipo: 'servico'
      agendamentoId?: string
      servicoId: string
      nome: string
      profissionalId: string
      profissionalNome: string
      preco: number
    }
  | {
      key: string
      tipo: 'produto'
      produtoId: string
      nome: string
      quantidade: number
      precoUnitario: number
      profissionalId?: string
      profissionalNome?: string
    }

const FORMAS: { id: FormaPagamentoTerminal; rotulo: string }[] = [
  { id: 'dinheiro', rotulo: 'Dinheiro' },
  { id: 'pix', rotulo: 'Pix' },
  { id: 'debito', rotulo: 'Débito' },
  { id: 'credito', rotulo: 'Crédito' },
]

export function TerminalAtendimento({
  agenda,
  servicos,
  profissionais,
  barbeariaId,
  barbeariaSlug,
  onAtualizarAgenda,
}: {
  agenda: AgendamentoDetalhado[]
  servicos: Servico[]
  profissionais: Profissional[]
  barbeariaId: string
  barbeariaSlug: string
  onAtualizarAgenda: () => Promise<void> | void
}) {
  const hoje = dataLocal()
  const [carrinho, setCarrinho] = useState<ItemCarrinho[]>([])
  const [clienteNome, setClienteNome] = useState('Cliente balcão')
  const [telefone, setTelefone] = useState('')
  const [servicoId, setServicoId] = useState('')
  const [profissionalId, setProfissionalId] = useState('')
  const [produtoId, setProdutoId] = useState('')
  const [produtoQtd, setProdutoQtd] = useState('1')
  const [produtos, setProdutos] = useState<ProdutoEstoque[]>([])
  const [codigoVoucher, setCodigoVoucher] = useState('')
  const [voucherOk, setVoucherOk] = useState<VoucherVendido | null>(null)
  const [descontoVoucher, setDescontoVoucher] = useState(0)
  const [recompensas, setRecompensas] = useState<RecompensaFidelidade[]>([])
  const [recompensaId, setRecompensaId] = useState('')
  const [descontoFidelidade, setDescontoFidelidade] = useState(0)
  const [forma, setForma] = useState<FormaPagamentoTerminal>('pix')
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [pagamentosHoje, setPagamentosHoje] = useState<PagamentoTerminal[]>([])
  const [fidelidadeTick, setFidelidadeTick] = useState(0)

  const profissionaisAtivos = useMemo(
    () => profissionais.filter((item) => item.ativo !== false),
    [profissionais],
  )
  const servicosAtivos = useMemo(
    () => servicos.filter((item) => item.ativo !== false),
    [servicos],
  )

  const abertosHoje = useMemo(
    () =>
      agenda
        .filter((item) => item.data === hoje && item.status === 'Agendado')
        .sort((a, b) => a.horario.localeCompare(b.horario)),
    [agenda, hoje],
  )

  const configFidelidade = useMemo(
    () => lerConfigFidelidade(barbeariaId),
    [barbeariaId, fidelidadeTick],
  )

  const contaFidelidade = useMemo(() => {
    const telefoneLimpo = apenasDigitos(telefone)
    if (!telefoneLimpo || !configFidelidade.ativo) return null
    const contas = montarContasFidelidade({
      agenda,
      config: configFidelidade,
      resgates: lerResgatesFidelidade(barbeariaId),
      niveis: lerNiveisFidelidade(barbeariaId),
    })
    return contas.find((item) => apenasDigitos(item.telefone) === telefoneLimpo) ?? null
  }, [agenda, barbeariaId, telefone, configFidelidade, fidelidadeTick])

  const recarregarLocais = useCallback(() => {
    setProdutos(lerProdutosEstoque(barbeariaId).filter((item) => item.quantidade > 0))
    setPagamentosHoje(pagamentosNoDia(barbeariaId, hoje))
    setRecompensas(lerRecompensasFidelidade(barbeariaId))
    setFidelidadeTick((n) => n + 1)
  }, [barbeariaId, hoje])

  useEffect(() => {
    recarregarLocais()
    if (!profissionalId && profissionaisAtivos[0]) {
      setProfissionalId(profissionaisAtivos[0].id)
    }
    if (!servicoId && servicosAtivos[0]) {
      setServicoId(servicosAtivos[0].id)
    }
  }, [recarregarLocais, profissionalId, profissionaisAtivos, servicoId, servicosAtivos])

  const totalServicos = carrinho
    .filter((item) => item.tipo === 'servico')
    .reduce((soma, item) => soma + item.preco, 0)
  const totalProdutos = carrinho
    .filter((item) => item.tipo === 'produto')
    .reduce((soma, item) => soma + item.precoUnitario * item.quantidade, 0)
  const subtotal = totalServicos + totalProdutos
  const aPagar = Math.max(0, subtotal - descontoVoucher - descontoFidelidade)

  function limparVoucher() {
    setVoucherOk(null)
    setDescontoVoucher(0)
    setCodigoVoucher('')
  }

  function limparFidelidade() {
    setRecompensaId('')
    setDescontoFidelidade(0)
  }

  function aplicarFidelidade(id: string) {
    setRecompensaId(id)
    if (!id) {
      setDescontoFidelidade(0)
      return
    }
    const recompensa = recompensas.find((item) => item.id === id)
    if (!recompensa || !contaFidelidade) {
      setDescontoFidelidade(0)
      return
    }
    if (contaFidelidade.pontos < recompensa.pontos) {
      setErro(`Pontos insuficientes. Saldo: ${contaFidelidade.pontos}.`)
      setRecompensaId('')
      setDescontoFidelidade(0)
      return
    }
    const desconto = Math.min(subtotal - descontoVoucher, Number(recompensa.descontoReais || 0))
    setDescontoFidelidade(Math.max(0, desconto))
    setErro('')
  }

  function aplicarVoucher() {
    const validacao = validarVoucherParaUso(barbeariaId, codigoVoucher, {
      totalCentavos: Math.round(subtotal * 100),
      servicoIds: carrinho
        .filter((item): item is Extract<ItemCarrinho, { tipo: 'servico' }> => item.tipo === 'servico')
        .map((item) => item.servicoId),
    })
    if (!validacao.ok) {
      setErro(validacao.mensagem)
      setVoucherOk(null)
      setDescontoVoucher(0)
      return
    }
    setErro('')
    setVoucherOk(validacao.voucher)
    setDescontoVoucher(validacao.descontoCentavos / 100)
    setAviso(validacao.mensagem)
  }

  function carregarAgendamento(item: AgendamentoDetalhado) {
    setClienteNome(item.clienteNome)
    setTelefone(item.telefone)
    setCarrinho([
      {
        key: `ag-${item.id}`,
        tipo: 'servico',
        agendamentoId: item.id,
        servicoId: item.servicoId,
        nome: item.servicoNome,
        profissionalId: item.profissionalId,
        profissionalNome: item.profissionalNome,
        preco: Number(item.preco || 0),
      },
    ])
    limparVoucher()
    limparFidelidade()
    setErro('')
    setAviso(`Atendimento de ${item.horario} carregado no terminal.`)
  }

  function adicionarServicoAvulso() {
    const servico = servicosAtivos.find((item) => item.id === servicoId)
    const profissional = profissionaisAtivos.find((item) => item.id === profissionalId)
    if (!servico || !profissional) {
      setErro('Escolha serviço e profissional.')
      return
    }
    setCarrinho((atual) => [
      ...atual,
      {
        key: `svc-${servico.id}-${Date.now()}`,
        tipo: 'servico',
        servicoId: servico.id,
        nome: servico.nome,
        profissionalId: profissional.id,
        profissionalNome: profissional.nome,
        preco: Number(servico.preco || 0),
      },
    ])
    limparVoucher()
    setErro('')
  }

  function adicionarProduto() {
    const produto = produtos.find((item) => item.id === produtoId)
    if (!produto) {
      setErro('Escolha um produto.')
      return
    }
    const qtd = Math.max(1, Number(produtoQtd) || 1)
    if (produto.quantidade < qtd) {
      setErro(`Estoque insuficiente. Disponível: ${produto.quantidade}.`)
      return
    }
    const profissional = profissionaisAtivos.find((item) => item.id === profissionalId)
    setCarrinho((atual) => [
      ...atual,
      {
        key: `prod-${produto.id}-${Date.now()}`,
        tipo: 'produto',
        produtoId: produto.id,
        nome: produto.nome,
        quantidade: qtd,
        precoUnitario: Number(produto.precoVenda || 0),
        profissionalId: profissional?.id,
        profissionalNome: profissional?.nome,
      },
    ])
    limparVoucher()
    setErro('')
  }

  function removerItem(key: string) {
    setCarrinho((atual) => atual.filter((item) => item.key !== key))
    limparVoucher()
  }

  function limparConta() {
    setCarrinho([])
    setClienteNome('Cliente balcão')
    setTelefone('')
    limparVoucher()
    limparFidelidade()
    setErro('')
    setAviso('')
  }

  async function finalizar() {
    if (carrinho.length === 0) {
      setErro('Inclua ao menos um serviço ou produto.')
      return
    }
    if (!clienteNome.trim()) {
      setErro('Informe o nome do cliente.')
      return
    }

    let descontoFinal = descontoVoucher
    if (codigoVoucher.trim()) {
      const validacao = validarVoucherParaUso(barbeariaId, codigoVoucher, {
        totalCentavos: Math.round(subtotal * 100),
        servicoIds: carrinho
          .filter((item): item is Extract<ItemCarrinho, { tipo: 'servico' }> => item.tipo === 'servico')
          .map((item) => item.servicoId),
      })
      if (!validacao.ok) {
        setErro(validacao.mensagem)
        return
      }
      descontoFinal = validacao.descontoCentavos / 100
      setDescontoVoucher(descontoFinal)
      setVoucherOk(validacao.voucher)
    }

    const servicosNovos = carrinho.filter(
      (item): item is Extract<ItemCarrinho, { tipo: 'servico' }> =>
        item.tipo === 'servico' && !item.agendamentoId,
    )
    if (servicosNovos.length > 0 && telefone.replace(/\D/g, '').length < 10) {
      setErro('Informe o telefone com DDD para registrar serviços avulsos.')
      return
    }

    setSalvando(true)
    setErro('')
    try {
      const agora = dataHoraLocalAtual()
      const idsConcluidos: string[] = []
      let horarioCursor = agora.horaAtual.slice(0, 5)

      for (const item of carrinho) {
        if (item.tipo !== 'servico') continue
        if (item.agendamentoId) {
          const resultado = await concluirReserva(item.agendamentoId, barbeariaSlug)
          if (!resultado.ok) {
            setErro(resultado.mensagem)
            await onAtualizarAgenda()
            return
          }
          idsConcluidos.push(item.agendamentoId)
          continue
        }

        const criado = await criarAgendamentoAdmin({
          barbeariaSlug,
          servicoId: item.servicoId,
          profissionalId: item.profissionalId,
          data: hoje,
          horario: horarioCursor,
          clienteNome: clienteNome.trim(),
          telefone: telefone.trim(),
          observacoes: 'Venda no terminal',
          dataAtual: agora.dataAtual,
          horaAtual: agora.horaAtual,
        })
        if (!criado.ok) {
          setErro(criado.mensagem)
          await onAtualizarAgenda()
          return
        }
        const concluido = await concluirReserva(criado.valor.id, barbeariaSlug)
        if (!concluido.ok) {
          setErro(concluido.mensagem)
          await onAtualizarAgenda()
          return
        }
        idsConcluidos.push(criado.valor.id)
        const duracao =
          servicosAtivos.find((s) => s.id === item.servicoId)?.duracaoMinutos ?? 30
        horarioCursor = horarioDeMinutos(minutosDoHorario(horarioCursor) + duracao)
      }

      for (const item of carrinho) {
        if (item.tipo !== 'produto') continue
        const venda = registrarVendaProduto(barbeariaId, {
          produtoId: item.produtoId,
          quantidade: item.quantidade,
          valorUnitario: item.precoUnitario,
          profissionalId: item.profissionalId,
          profissionalNome: item.profissionalNome,
          agendamentoId: idsConcluidos[0],
          data: hoje,
        })
        if (!venda.ok) {
          setErro(venda.mensagem)
          await onAtualizarAgenda()
          recarregarLocais()
          return
        }
      }

      if (codigoVoucher.trim() && descontoFinal > 0) {
        const resgate = resgatarVoucher(barbeariaId, codigoVoucher, {
          descontoCentavos: Math.round(descontoFinal * 100),
          agendamentoIds: idsConcluidos,
        })
        if (!resgate.ok) {
          setErro(resgate.mensagem)
          await onAtualizarAgenda()
          return
        }
      }

      let descontoFidelidadeFinal = descontoFidelidade
      if (recompensaId) {
        const recompensa = recompensas.find((item) => item.id === recompensaId)
        if (recompensa && contaFidelidade) {
          const resgatePts = resgatarRecompensaFidelidade(barbeariaId, {
            telefone,
            clienteNome: clienteNome.trim(),
            recompensa,
            pontosDisponiveis: contaFidelidade.pontos,
            origem: 'terminal',
          })
          if (!resgatePts.ok) {
            setErro(resgatePts.mensagem)
            await onAtualizarAgenda()
            return
          }
          descontoFidelidadeFinal = Math.min(
            Math.max(0, subtotal - descontoFinal),
            Number(recompensa.descontoReais || 0),
          )
        }
      }

      const cobrado = Math.max(0, subtotal - descontoFinal - descontoFidelidadeFinal)
      gravarPagamentoTerminal(barbeariaId, {
        data: hoje,
        clienteNome: clienteNome.trim(),
        agendamentoIds: idsConcluidos,
        formaPagamento:
          cobrado === 0 && descontoFinal + descontoFidelidadeFinal > 0 ? 'vale' : forma,
        valorServicos: totalServicos,
        valorProdutos: totalProdutos,
        descontoVoucher: descontoFinal + descontoFidelidadeFinal,
        valorCobrado: cobrado,
        voucherCodigo: codigoVoucher.trim() || undefined,
        itensResumo: carrinho
          .map((item) =>
            item.tipo === 'servico'
              ? item.nome
              : `${item.nome}×${item.quantidade}`,
          )
          .join(', '),
      })

      await onAtualizarAgenda()
      recarregarLocais()
      limparConta()
      setAviso(
        cobrado === 0
          ? 'Conta fechada com vale-presente. Lançamento registrado no caixa.'
          : `Conta fechada · ${rotuloFormaPagamentoTerminal(forma)} · ${formatarPreco(cobrado)}.`,
      )
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <MonitorSmartphone className="h-3.5 w-3.5" aria-hidden="true" />
            Terminal de atendimento
          </p>
          <h2 className="mt-1 font-heading text-xl font-bold text-foreground">Fechar conta</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Serviços, produtos, vale-presente e forma de pagamento no mesmo fluxo.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={limparConta}>
          Limpar conta
        </Button>
      </header>

      {aviso ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
        >
          {aviso}
        </p>
      ) : null}
      {erro ? (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.2fr)_minmax(0,0.95fr)]">
        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Agenda de hoje
            </h3>
            {abertosHoje.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Nenhum horário aberto. Use venda avulsa ao lado.
              </p>
            ) : (
              <ul className="mt-3 flex max-h-72 flex-col gap-2 overflow-y-auto">
                {abertosHoje.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => carregarAgendamento(item)}
                      className="w-full rounded-xl border border-border px-3 py-2.5 text-left hover:border-brand-gold/50 hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <p className="text-sm font-semibold text-foreground">
                        {item.horario} · {item.clienteNome}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.servicoNome} · {item.profissionalNome} ·{' '}
                        {formatarPreco(Number(item.preco || 0))}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold text-foreground">Venda avulsa</h3>
            <div className="mt-3 flex flex-col gap-2">
              <label className="flex flex-col gap-1 text-xs">
                Cliente
                <input
                  className={classeCampo}
                  value={clienteNome}
                  onChange={(event) => setClienteNome(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                Telefone
                <input
                  className={classeCampo}
                  value={telefone}
                  onChange={(event) => setTelefone(event.target.value)}
                  placeholder="Opcional"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                Serviço
                <select
                  className={classeCampo}
                  value={servicoId}
                  onChange={(event) => setServicoId(event.target.value)}
                >
                  {servicosAtivos.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome} · {formatarPreco(item.preco)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs">
                Profissional
                <select
                  className={classeCampo}
                  value={profissionalId}
                  onChange={(event) => setProfissionalId(event.target.value)}
                >
                  {profissionaisAtivos.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                </select>
              </label>
              <Button type="button" variant="outline" onClick={adicionarServicoAvulso}>
                Adicionar serviço
              </Button>
            </div>

            <div className="mt-4 border-t border-border pt-4">
              <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Package className="h-3.5 w-3.5" aria-hidden="true" />
                Produto do inventário
              </p>
              <div className="flex flex-col gap-2">
                <select
                  className={classeCampo}
                  value={produtoId}
                  onChange={(event) => setProdutoId(event.target.value)}
                >
                  <option value="">Selecione</option>
                  {produtos.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome} · {item.quantidade} un
                      {item.precoVenda != null ? ` · ${formatarPreco(item.precoVenda)}` : ''}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    className={classeCampo}
                    type="number"
                    min={1}
                    value={produtoQtd}
                    onChange={(event) => setProdutoQtd(event.target.value)}
                  />
                  <Button type="button" variant="outline" onClick={adicionarProduto}>
                    Add
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </div>

        <section className="rounded-2xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold text-foreground">Conta atual</h3>
          {carrinho.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Selecione um horário da agenda ou adicione itens avulsos.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {carrinho.map((item) => (
                <li
                  key={item.key}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border/80 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.tipo === 'produto'
                        ? `${item.nome} × ${item.quantidade}`
                        : item.nome}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.tipo === 'servico'
                        ? item.profissionalNome
                        : item.profissionalNome || 'Balcão'}
                      {item.tipo === 'servico' && item.agendamentoId ? ' · agenda' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {formatarPreco(
                        item.tipo === 'servico'
                          ? item.preco
                          : item.precoUnitario * item.quantidade,
                      )}
                    </p>
                    <button
                      type="button"
                      className="rounded-md p-1 text-muted-foreground hover:text-destructive"
                      aria-label="Remover item"
                      onClick={() => removerItem(item.key)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Serviços</dt>
              <dd className="font-medium">{formatarPreco(totalServicos)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Produtos</dt>
              <dd className="font-medium">{formatarPreco(totalProdutos)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Vale-presente</dt>
              <dd className="font-medium text-emerald-600">
                − {formatarPreco(descontoVoucher)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Fidelidade</dt>
              <dd className="font-medium text-emerald-600">
                − {formatarPreco(descontoFidelidade)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-border pt-2">
              <dt className="font-semibold text-foreground">A pagar</dt>
              <dd className="font-heading text-lg font-bold text-foreground">
                {formatarPreco(aPagar)}
              </dd>
            </div>
          </dl>
        </section>

        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-heading inline-flex items-center gap-2 text-sm font-semibold text-foreground">
              <Ticket className="h-4 w-4 text-brand-gold" aria-hidden="true" />
              Vale-presente
            </h3>
            <div className="mt-3 flex gap-2">
              <input
                className={classeCampo}
                value={codigoVoucher}
                onChange={(event) => setCodigoVoucher(event.target.value.toUpperCase())}
                placeholder="Código ABCD-EFGH"
              />
              <Button type="button" variant="outline" onClick={aplicarVoucher}>
                Aplicar
              </Button>
            </div>
            {voucherOk ? (
              <p className="mt-2 text-xs text-muted-foreground">
                {voucherOk.modeloNome} · saldo{' '}
                {formatarPreco((voucherOk.saldoCentavos ?? 0) / 100)} · válido até{' '}
                {voucherOk.validoAte}
              </p>
            ) : null}
          </section>

          <section className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-heading inline-flex items-center gap-2 text-sm font-semibold text-foreground">
              <Gift className="h-4 w-4 text-brand-gold" aria-hidden="true" />
              Fidelidade
            </h3>
            {!configFidelidade.ativo ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Programa inativo. Ative em Fidelidade para resgatar pontos aqui.
              </p>
            ) : !apenasDigitos(telefone) ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Informe o telefone do cliente para ver o saldo.
              </p>
            ) : (
              <>
                <p className="mt-2 text-xs text-muted-foreground">
                  {contaFidelidade
                    ? `Saldo: ${contaFidelidade.pontos} pts · ${contaFidelidade.tier}`
                    : 'Cliente ainda sem pontos acumulados.'}
                </p>
                <select
                  className={`${classeCampo} mt-2`}
                  value={recompensaId}
                  onChange={(event) => aplicarFidelidade(event.target.value)}
                  disabled={!contaFidelidade || recompensas.length === 0}
                >
                  <option value="">Sem resgate</option>
                  {recompensas.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome} · {item.pontos} pts
                      {item.descontoReais ? ` · −${formatarPreco(item.descontoReais)}` : ''}
                    </option>
                  ))}
                </select>
              </>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold text-foreground">Pagamento</h3>
            <div
              role="radiogroup"
              aria-label="Forma de pagamento"
              className="mt-3 grid grid-cols-2 gap-2"
            >
              {FORMAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={forma === item.id}
                  onClick={() => setForma(item.id)}
                  className={
                    forma === item.id
                      ? 'rounded-xl border border-brand-gold bg-brand-gold/10 px-3 py-2 text-sm font-semibold text-brand-gold'
                      : 'rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-subtle'
                  }
                >
                  {item.rotulo}
                </button>
              ))}
            </div>
            <Button
              type="button"
              className="mt-4 w-full"
              disabled={salvando || carrinho.length === 0}
              onClick={() => void finalizar()}
            >
              {salvando ? 'Fechando…' : `Confirmar · ${formatarPreco(aPagar)}`}
            </Button>
          </section>

          <section className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Fechamentos de hoje
            </h3>
            {pagamentosHoje.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Nenhum fechamento ainda.</p>
            ) : (
              <ul className="mt-3 flex max-h-56 flex-col gap-2 overflow-y-auto">
                {pagamentosHoje.slice(0, 12).map((item) => (
                  <li
                    key={item.id}
                    className="rounded-lg border border-border/70 px-3 py-2 text-sm"
                  >
                    <p className="font-medium text-foreground">
                      {item.clienteNome} · {formatarPreco(item.valorCobrado)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {rotuloFormaPagamentoTerminal(item.formaPagamento)}
                      {item.descontoVoucher > 0
                        ? ` · vale −${formatarPreco(item.descontoVoucher)}`
                        : ''}
                      {' · '}
                      {item.itensResumo}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </section>
  )
}
