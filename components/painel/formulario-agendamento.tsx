'use client'

import { CheckCircle2, CircleHelp, Clock, Plus, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { concluirReserva, criarAgendamentoAdmin, horariosParaData } from '@/app/acoes'
import { FormularioClienteBalcao } from '@/components/painel/formulario-cliente-balcao'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, Profissional, Servico } from '@/models/tipos'
import {
  CHAVE_CLIENTES_MANUAIS,
  CHAVE_CLIENTES_METADADOS,
  montarListaClientes,
  type ClienteListagem,
  type ClienteManual,
  type MetadadosCliente,
} from '@/utils/clientes'
import {
  gravarPagamentoTerminal,
  type FormaPagamentoTerminal,
} from '@/utils/pagamentos-terminal'
import {
  dataHoraLocalAtual,
  dataLocal,
  formatarPreco,
  horarioDeMinutos,
  minutosDoHorario,
} from '@/utils/tempo'
import { apenasDigitos, formatarTelefone } from '@/utils/telefone'
import { resgatarVoucher, validarVoucherParaUso } from '@/utils/vouchers'

type LinhaServico = {
  chave: string
  profissionalId: string
  servicoId: string
  /** Quando true, o profissional acompanha o da primeira linha. */
  mesmoProfissional: boolean
}

function novaChaveLinha(): string {
  return `svc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

function isoParaBr(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split('-')
  if (!ano || !mes || !dia) return ''
  return `${dia}/${mes}/${ano}`
}

function brParaIso(dataBr: string): string | null {
  const limpo = dataBr.trim()
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(limpo)
  if (!m) return null
  const [, dia, mes, ano] = m
  const iso = `${ano}-${mes}-${dia}`
  const data = new Date(Number(ano), Number(mes) - 1, Number(dia))
  if (
    data.getFullYear() !== Number(ano) ||
    data.getMonth() !== Number(mes) - 1 ||
    data.getDate() !== Number(dia)
  ) {
    return null
  }
  return iso
}

/** Digita 930 → 09:30; limita hora 00–23 e minuto 00–59. */
function mascaraHorario(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 4)
  if (!digitos) return ''

  let hora = digitos.slice(0, Math.min(2, digitos.length))
  let minuto = digitos.slice(2)

  if (hora.length === 1) {
    if (Number(hora) > 2) hora = `0${hora}`
  } else if (hora.length === 2) {
    if (Number(hora) > 23) hora = '23'
  }

  if (minuto.length === 1 && Number(minuto) > 5) {
    minuto = `0${minuto}`
  } else if (minuto.length === 2 && Number(minuto) > 59) {
    minuto = '59'
  }

  if (digitos.length <= 2 && hora.length < 2) return hora
  if (minuto.length === 0) return hora.length === 2 ? `${hora}` : hora
  return `${hora.padStart(2, '0')}:${minuto}`
}

function normalizarHorario(valor: string): string {
  const digitos = apenasDigitos(valor)
  if (!digitos) return ''
  if (digitos.length < 3) {
    const hora = Math.min(23, Number(digitos))
    if (Number.isNaN(hora)) return ''
    return `${String(hora).padStart(2, '0')}:00`
  }
  let hora = Number(digitos.slice(0, 2))
  let minuto = Number(digitos.slice(2, 4).padEnd(2, '0'))
  if (Number.isNaN(hora) || Number.isNaN(minuto)) return ''
  if (hora > 23) hora = 23
  if (minuto > 59) minuto = 59
  return `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`
}

export function FormularioAgendamento({
  aberto,
  onFechar,
  onSalvo,
  onContaFechada,
  agenda,
  profissionais,
  servicos,
  barbeariaId,
  barbeariaSlug,
  dataInicial,
  horarioInicial,
  profissionalIdInicial,
}: {
  aberto: boolean
  onFechar: () => void
  onSalvo: () => void | Promise<void>
  /** Chamado depois de salvar e marcar os horários como concluídos (entrou no caixa). */
  onContaFechada?: () => void
  agenda: AgendamentoDetalhado[]
  profissionais: Profissional[]
  servicos: Servico[]
  barbeariaId: string
  barbeariaSlug: string
  dataInicial?: string
  horarioInicial?: string
  profissionalIdInicial?: string
}) {
  const ativos = useMemo(() => profissionais.filter((p) => p.ativo), [profissionais])
  const servicosAtivos = useMemo(() => servicos.filter((s) => s.ativo), [servicos])

  const [buscaCliente, setBuscaCliente] = useState('')
  const [cliente, setCliente] = useState<ClienteListagem | null>(null)
  const [modalClienteAberto, setModalClienteAberto] = useState(false)
  const [linhas, setLinhas] = useState<LinhaServico[]>([])
  const [dataBr, setDataBr] = useState('')
  const [horario, setHorario] = useState('')
  const [duracao, setDuracao] = useState('')
  const [valor, setValor] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [manuais, setManuais] = useState<ClienteManual[]>([])
  const [metadados, setMetadados] = useState<Record<string, MetadadosCliente>>({})
  const [aviso, setAviso] = useState('')
  const [sucesso, setSucesso] = useState(false)
  const [contaFechada, setContaFechada] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [codigoVoucher, setCodigoVoucher] = useState('')
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamentoTerminal>('pix')
  const [sugestoesAbertas, setSugestoesAbertas] = useState(false)
  const [horariosAbertos, setHorariosAbertos] = useState(false)
  const [horariosLivres, setHorariosLivres] = useState<string[]>([])
  const [carregandoHorarios, setCarregandoHorarios] = useState(false)
  const seletorHorarioRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!aberto) return
    const chaveManuais = chaveStorageDaBarbearia(CHAVE_CLIENTES_MANUAIS, barbeariaId)
    const chaveMetadados = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbeariaId)
    setManuais(lerJson<ClienteManual[]>(chaveManuais, []))
    setMetadados(lerJson<Record<string, MetadadosCliente>>(chaveMetadados, {}))

    const hoje = dataLocal()
    const profissionalId = profissionalIdInicial || ativos[0]?.id || ''
    const servicoId = servicosAtivos[0]?.id || ''
    setBuscaCliente('')
    setCliente(null)
    setModalClienteAberto(false)
    setLinhas([
      {
        chave: novaChaveLinha(),
        profissionalId,
        servicoId,
        mesmoProfissional: false,
      },
    ])
    setDataBr(isoParaBr(dataInicial || hoje))
    setHorario(horarioInicial || '')
    setObservacoes('')
    setCodigoVoucher('')
    setFormaPagamento('pix')
    setAviso('')
    setSucesso(false)
    setContaFechada(false)
    setSugestoesAbertas(false)
    setHorariosAbertos(false)
    setHorariosLivres([])
    setCarregandoHorarios(false)

    const servico = servicosAtivos.find((s) => s.id === servicoId)
    setDuracao(String(servico?.duracaoMinutos ?? ''))
    setValor(servico ? String(servico.preco) : '')
  }, [
    aberto,
    ativos,
    barbeariaId,
    dataInicial,
    horarioInicial,
    profissionalIdInicial,
    servicosAtivos,
  ])

  const linhaPrincipal = linhas[0]
  const profissionalId = linhaPrincipal?.profissionalId ?? ''
  const servicoId = linhaPrincipal?.servicoId ?? ''

  useEffect(() => {
    if (!horariosAbertos) return
    function fecharFora(event: MouseEvent) {
      if (!seletorHorarioRef.current?.contains(event.target as Node)) {
        setHorariosAbertos(false)
      }
    }
    document.addEventListener('mousedown', fecharFora)
    return () => document.removeEventListener('mousedown', fecharFora)
  }, [horariosAbertos])

  async function abrirHorariosDisponiveis() {
    const dataIso = brParaIso(dataBr)
    if (!dataIso) {
      setAviso('Selecione a data.')
      return
    }
    if (!profissionalId) {
      setAviso('Selecione o profissional.')
      return
    }
    if (!servicoId) {
      setAviso('Selecione o serviço.')
      return
    }

    setAviso('')
    setHorariosAbertos(true)
    setCarregandoHorarios(true)
    try {
      const agora = dataHoraLocalAtual()
      const livres = await horariosParaData({
        barbeariaSlug,
        servicoId,
        profissionalId,
        data: dataIso,
        dataAtual: agora.dataAtual,
        horaAtual: agora.horaAtual,
      })
      setHorariosLivres(livres)
    } finally {
      setCarregandoHorarios(false)
    }
  }

  const clientes = useMemo(
    () => montarListaClientes(agenda, manuais, metadados),
    [agenda, manuais, metadados],
  )

  const sugestoes = useMemo(() => {
    const termo = buscaCliente.trim().toLowerCase()
    const digitos = apenasDigitos(buscaCliente)
    if (termo.length < 2 && digitos.length < 3) return []
    return clientes
      .filter((item) => {
        const nome = item.nome.toLowerCase().includes(termo)
        const email = item.email.toLowerCase().includes(termo)
        const tel = digitos ? item.telefone.includes(digitos) : false
        return nome || email || tel
      })
      .slice(0, 8)
  }, [buscaCliente, clientes])

  useEffect(() => {
    let totalMinutos = 0
    let totalPreco = 0
    for (const linha of linhas) {
      const servico = servicosAtivos.find((s) => s.id === linha.servicoId)
      if (!servico) continue
      totalMinutos += servico.duracaoMinutos
      totalPreco += servico.preco
    }
    setDuracao(totalMinutos > 0 ? String(totalMinutos) : '')
    setValor(totalPreco > 0 ? String(totalPreco) : '')
  }, [linhas, servicosAtivos])

  function atualizarLinha(chave: string, patch: Partial<LinhaServico>) {
    setLinhas((atual) => {
      const proximo = atual.map((linha) =>
        linha.chave === chave ? { ...linha, ...patch } : linha,
      )
      const principal = proximo[0]
      if (!principal) return proximo
      return proximo.map((linha, indice) =>
        indice > 0 && linha.mesmoProfissional
          ? { ...linha, profissionalId: principal.profissionalId }
          : linha,
      )
    })
  }

  function adicionarServico(mesmoProfissional: boolean) {
    const principal = linhas[0]
    const profissionalBase = principal?.profissionalId || ativos[0]?.id || ''
    const servicoBase =
      servicosAtivos.find((s) => !linhas.some((l) => l.servicoId === s.id))?.id ||
      servicosAtivos[0]?.id ||
      ''
    setLinhas((atual) => [
      ...atual,
      {
        chave: novaChaveLinha(),
        profissionalId: profissionalBase,
        servicoId: servicoBase,
        mesmoProfissional,
      },
    ])
  }

  function removerLinha(chave: string) {
    setLinhas((atual) => (atual.length <= 1 ? atual : atual.filter((l) => l.chave !== chave)))
  }

  function escolherCliente(item: ClienteListagem) {
    setCliente(item)
    setBuscaCliente(item.nome)
    setSugestoesAbertas(false)
  }

  function abrirNovoCliente() {
    setSugestoesAbertas(false)
    setModalClienteAberto(true)
  }

  function aoSalvarCliente(novo: ClienteListagem) {
    const chaveManuais = chaveStorageDaBarbearia(CHAVE_CLIENTES_MANUAIS, barbeariaId)
    const chaveMetadados = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbeariaId)
    setManuais(lerJson<ClienteManual[]>(chaveManuais, []))
    setMetadados(lerJson<Record<string, MetadadosCliente>>(chaveMetadados, {}))
    setCliente(novo)
    setBuscaCliente(novo.nome)
    setAviso('')
  }

  async function salvar(opcoes?: { fecharConta?: boolean }) {
    const fecharConta = opcoes?.fecharConta === true
    setAviso('')
    const dataIso = brParaIso(dataBr)
    if (!dataIso) {
      setAviso('Selecione a data.')
      return
    }
    if (!/^\d{2}:\d{2}$/.test(horario)) {
      setAviso('Informe a hora no formato HH:MM.')
      return
    }
    if (!cliente) {
      setAviso('Selecione ou cadastre um cliente.')
      return
    }
    if (linhas.length === 0) {
      setAviso('Inclua ao menos um serviço.')
      return
    }
    for (const [indice, linha] of linhas.entries()) {
      if (!linha.profissionalId) {
        setAviso(`Selecione o profissional do serviço ${indice + 1}.`)
        return
      }
      if (!linha.servicoId) {
        setAviso(`Selecione o serviço ${indice + 1}.`)
        return
      }
    }

    setSalvando(true)
    try {
      const agora = dataHoraLocalAtual()
      let horarioAtual = horario
      let criados = 0
      const idsCriados: string[] = []

      for (const [indice, linha] of linhas.entries()) {
        const servico = servicosAtivos.find((s) => s.id === linha.servicoId)
        const duracaoLinha = servico?.duracaoMinutos ?? (Number(duracao) || 30)
        const observacaoLinha =
          linhas.length > 1
            ? [observacoes.trim(), `Pacote ${indice + 1}/${linhas.length}`].filter(Boolean).join(' · ')
            : observacoes

        const resultado = await criarAgendamentoAdmin({
          barbeariaSlug,
          servicoId: linha.servicoId,
          profissionalId: linha.profissionalId,
          data: dataIso,
          horario: horarioAtual,
          clienteNome: cliente.nome,
          telefone: cliente.telefone,
          observacoes: observacaoLinha,
          dataAtual: agora.dataAtual,
          horaAtual: agora.horaAtual,
        })
        if (!resultado.ok) {
          setAviso(
            criados > 0
              ? `${criados} serviço(s) salvos. Falha no ${indice + 1}: ${resultado.mensagem}`
              : resultado.mensagem,
          )
          if (criados > 0) await onSalvo()
          return
        }
        idsCriados.push(resultado.valor.id)
        criados += 1
        horarioAtual = horarioDeMinutos(minutosDoHorario(horarioAtual) + duracaoLinha)
      }

      if (fecharConta) {
        for (const [indice, id] of idsCriados.entries()) {
          const concluido = await concluirReserva(id, barbeariaSlug)
          if (!concluido.ok) {
            setAviso(
              `Agendamento salvo, mas a conta do serviço ${indice + 1} não fechou: ${concluido.mensagem}`,
            )
            await onSalvo()
            return
          }
        }

        const totalServicos = linhas.reduce((soma, linha) => {
          const servico = servicosAtivos.find((s) => s.id === linha.servicoId)
          return soma + Number(servico?.preco || 0)
        }, 0)
        let desconto = 0
        if (codigoVoucher.trim()) {
          const validacao = validarVoucherParaUso(barbeariaId, codigoVoucher, {
            totalCentavos: Math.round(totalServicos * 100),
            servicoIds: linhas.map((linha) => linha.servicoId),
          })
          if (!validacao.ok) {
            setAviso(`Conta fechada, mas o vale não aplicou: ${validacao.mensagem}`)
            await onSalvo()
            setContaFechada(true)
            setSucesso(true)
            window.setTimeout(() => {
              onFechar()
              onContaFechada?.()
            }, 1600)
            return
          }
          desconto = validacao.descontoCentavos / 100
          const resgate = resgatarVoucher(barbeariaId, codigoVoucher, {
            descontoCentavos: validacao.descontoCentavos,
            agendamentoIds: idsCriados,
          })
          if (!resgate.ok) {
            setAviso(`Conta fechada, mas o vale não resgatou: ${resgate.mensagem}`)
          }
        }

        const cobrado = Math.max(0, totalServicos - desconto)
        gravarPagamentoTerminal(barbeariaId, {
          data: dataIso,
          clienteNome: cliente.nome,
          agendamentoIds: idsCriados,
          formaPagamento: cobrado === 0 && desconto > 0 ? 'vale' : formaPagamento,
          valorServicos: totalServicos,
          valorProdutos: 0,
          descontoVoucher: desconto,
          valorCobrado: cobrado,
          voucherCodigo: codigoVoucher.trim() || undefined,
          itensResumo: linhas
            .map((linha) => servicosAtivos.find((s) => s.id === linha.servicoId)?.nome || 'Serviço')
            .join(', '),
        })
      }

      await onSalvo()
      setContaFechada(fecharConta)
      setSucesso(true)
      window.setTimeout(() => {
        onFechar()
        if (fecharConta) onContaFechada?.()
      }, 1400)
    } finally {
      setSalvando(false)
    }
  }

  if (!aberto) return null

  return (
    <>
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-cadastrar-agendamento"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-3 py-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !salvando && !sucesso && !modalClienteAberto) {
          onFechar()
        }
      }}
    >
      <div className="flex max-h-[min(92vh,52rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <header className="flex items-center justify-between border-b border-primary/40 px-5 py-3">
          <h2
            id="titulo-cadastrar-agendamento"
            className="font-heading text-sm font-bold tracking-[0.08em] text-primary uppercase sm:text-base"
          >
            Cadastrar agendamento
          </h2>
          <div className="flex items-center gap-1">
            <span
              title="Ajuda"
              className="inline-flex size-8 items-center justify-center rounded-full text-primary"
            >
              <CircleHelp className="h-4 w-4" aria-hidden="true" />
            </span>
            <button
              type="button"
              aria-label="Fechar"
              disabled={salvando || sucesso}
              onClick={onFechar}
              className="inline-flex size-8 items-center justify-center rounded-full text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <section className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-start">
              <label className="pt-2 text-sm font-semibold text-foreground sm:text-right">
                Cliente:
              </label>
              <div className="min-w-0 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative min-w-0 flex-1">
                    <input
                      className={cn(classeCampo, 'pr-10')}
                      value={buscaCliente}
                      onChange={(event) => {
                        setBuscaCliente(event.target.value)
                        setCliente(null)
                        setSugestoesAbertas(true)
                      }}
                      onFocus={() => setSugestoesAbertas(true)}
                      placeholder="Buscar cliente"
                      autoComplete="off"
                    />
                    <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    {sugestoesAbertas && sugestoes.length > 0 ? (
                      <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-border bg-card shadow-lg">
                        {sugestoes.map((item) => (
                          <li key={item.telefone}>
                            <button
                              type="button"
                              className="flex w-full flex-col gap-0.5 px-3 py-2 text-left text-sm hover:bg-surface-subtle"
                              onClick={() => escolherCliente(item)}
                            >
                              <span className="font-medium text-foreground">{item.nome}</span>
                              <span className="text-xs text-muted-foreground">
                                {formatarTelefone(item.telefone)}
                                {item.email ? ` · ${item.email}` : ''}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label="Novo cliente"
                    onClick={abrirNovoCliente}
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                  >
                    <Plus className="h-5 w-5" strokeWidth={2.5} />
                  </button>
                </div>

                <div className="rounded-lg border-l-4 border-primary bg-primary/10 px-3 py-2 text-sm text-foreground">
                  <ul className="list-disc space-y-1 pl-4">
                    <li>
                      Busque o cliente por <strong>nome, email, telefone</strong> ou{' '}
                      <strong>CPF completo</strong>.
                    </li>
                    <li>
                      Adicione um novo cliente clicando em{' '}
                      <Plus className="inline size-3.5 text-emerald-400" strokeWidth={2.5} />
                    </li>
                  </ul>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={abrirNovoCliente}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:underline"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                    Novo Cliente
                  </button>
                </div>

                {cliente ? (
                  <p className="text-xs text-muted-foreground">
                    Selecionado: <strong className="text-foreground">{cliente.nome}</strong> ·{' '}
                    {formatarTelefone(cliente.telefone)}
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <div className="my-4 border-t border-dashed border-border" />

          <section className="space-y-3">
            {linhas.map((linha, indice) => (
              <div key={linha.chave} className="space-y-3">
                {indice > 0 ? (
                  <div className="flex items-center justify-between gap-2 border-t border-dashed border-border pt-3 sm:pl-[6.5rem]">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Serviço {indice + 1}
                      {linha.mesmoProfissional ? ' · mesmo profissional' : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => removerLinha(linha.chave)}
                      className="text-xs font-semibold text-destructive hover:underline"
                    >
                      Remover
                    </button>
                  </div>
                ) : null}

                <CampoRotulo rotulo={indice === 0 ? 'Profissional:' : 'Profissional:'}>
                  <select
                    className={classeCampo}
                    value={linha.profissionalId}
                    disabled={indice > 0 && linha.mesmoProfissional}
                    onChange={(event) =>
                      atualizarLinha(linha.chave, {
                        profissionalId: event.target.value,
                        mesmoProfissional: false,
                      })
                    }
                  >
                    <option value="">Selecione</option>
                    {ativos.map((prof) => (
                      <option key={prof.id} value={prof.id}>
                        {prof.nome}
                      </option>
                    ))}
                  </select>
                </CampoRotulo>

                <CampoRotulo rotulo={indice === 0 ? 'Serviço:' : 'Serviço:'}>
                  <select
                    className={classeCampo}
                    value={linha.servicoId}
                    onChange={(event) =>
                      atualizarLinha(linha.chave, { servicoId: event.target.value })
                    }
                  >
                    <option value="">Selecione</option>
                    {servicosAtivos.map((servico) => (
                      <option key={servico.id} value={servico.id}>
                        {servico.nome} · {formatarPreco(servico.preco)}
                      </option>
                    ))}
                  </select>
                </CampoRotulo>
              </div>
            ))}

            <CampoRotulo rotulo="Data:">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  aria-label="Escolher data no calendário"
                  className="h-10 rounded-lg border border-input bg-surface-subtle px-2 text-sm"
                  value={brParaIso(dataBr) ?? ''}
                  onChange={(event) => setDataBr(isoParaBr(event.target.value))}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9"
                  onClick={() => setDataBr(isoParaBr(dataLocal()))}
                >
                  Hoje
                </Button>
              </div>
            </CampoRotulo>

            <CampoRotulo rotulo="Hora:">
              <div ref={seletorHorarioRef} className="flex flex-wrap items-start gap-2">
                <input
                  className={cn(classeCampo, 'max-w-[8rem] tabular-nums')}
                  value={horario}
                  onChange={(event) => setHorario(mascaraHorario(event.target.value))}
                  onBlur={() => setHorario((atual) => normalizarHorario(atual))}
                  placeholder="09:30"
                  inputMode="numeric"
                  maxLength={5}
                  autoComplete="off"
                  aria-label="Horário no formato hora e minuto"
                />
                <button
                  type="button"
                  aria-label="Ver horários disponíveis"
                  aria-expanded={horariosAbertos}
                  onClick={() => {
                    if (horariosAbertos) {
                      setHorariosAbertos(false)
                      return
                    }
                    void abrirHorariosDisponiveis()
                  }}
                  className={cn(
                    'inline-flex size-10 shrink-0 items-center justify-center rounded-lg border bg-card text-foreground transition',
                    horariosAbertos
                      ? 'border-primary shadow-[0_0_0_2px_color-mix(in_oklab,var(--primary)_35%,transparent)]'
                      : 'border-input hover:border-primary/50',
                  )}
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </button>

                {horariosAbertos ? (
                  <div className="min-w-0 flex-1 rounded-xl border border-border bg-card p-3 shadow-lg sm:max-w-md">
                    <p className="mb-2 text-xs font-semibold text-muted-foreground">
                      Horários disponíveis
                    </p>
                    {carregandoHorarios ? (
                      <p className="text-xs text-text-subtle">Buscando horários…</p>
                    ) : horariosLivres.length > 0 ? (
                      <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                        {horariosLivres.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => {
                              setHorario(item)
                              setHorariosAbertos(false)
                            }}
                            className={cn(
                              'rounded-lg border px-2 py-2 text-sm font-medium transition',
                              item === horario
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-surface-subtle text-foreground hover:border-primary/40 hover:bg-surface-elevated/70',
                            )}
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-text-subtle">
                        Não há horário livre neste dia para esse serviço e profissional.
                      </p>
                    )}
                  </div>
                ) : null}
              </div>
            </CampoRotulo>

            <CampoRotulo rotulo="Duração:">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  className={cn(classeCampo, 'max-w-[8rem]')}
                  value={duracao}
                  onChange={(event) => setDuracao(apenasDigitos(event.target.value))}
                  inputMode="numeric"
                />
                <span className="text-xs text-muted-foreground">(em minutos)</span>
              </div>
            </CampoRotulo>

            <CampoRotulo rotulo="Valor (R$):">
              <input
                className={cn(classeCampo, 'max-w-[8rem]')}
                value={valor}
                onChange={(event) => setValor(event.target.value.replace(/[^\d.,]/g, ''))}
                inputMode="decimal"
              />
            </CampoRotulo>

            <div className="flex flex-wrap gap-2 sm:pl-[6.5rem]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9"
                disabled={servicosAtivos.length === 0 || ativos.length === 0}
                onClick={() => adicionarServico(false)}
              >
                <Plus className="h-3.5 w-3.5" />
                Serviços
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9"
                disabled={!profissionalId || servicosAtivos.length === 0}
                onClick={() => adicionarServico(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                Serviços com o mesmo profissional
              </Button>
            </div>
            {linhas.length > 1 ? (
              <p className="text-xs text-muted-foreground sm:pl-[6.5rem]">
                Os horários seguintes serão encaixados em sequência a partir da hora inicial.
              </p>
            ) : null}
          </section>

          <div className="my-4 border-t border-dashed border-border" />

          <CampoRotulo rotulo="Observações (opcional):" alinhamento="start">
            <div className="space-y-1">
              <textarea
                className={cn(classeCampo, 'h-24 resize-y py-2')}
                value={observacoes}
                maxLength={400}
                onChange={(event) => setObservacoes(event.target.value)}
              />
              <p className="text-right text-xs text-muted-foreground">
                {observacoes.length} de 400 caracteres
              </p>
            </div>
          </CampoRotulo>

          <div className="mt-4 grid gap-3 rounded-xl border border-border bg-surface-subtle/60 p-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs">
              Vale-presente (ao fechar conta)
              <input
                className={classeCampo}
                value={codigoVoucher}
                onChange={(event) => setCodigoVoucher(event.target.value.toUpperCase())}
                placeholder="Código ABCD-EFGH"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              Forma de pagamento
              <select
                className={classeCampo}
                value={formaPagamento}
                onChange={(event) =>
                  setFormaPagamento(event.target.value as FormaPagamentoTerminal)
                }
              >
                <option value="dinheiro">Dinheiro</option>
                <option value="pix">Pix</option>
                <option value="debito">Débito</option>
                <option value="credito">Crédito</option>
              </select>
            </label>
          </div>

          {aviso ? (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {aviso}
            </p>
          ) : null}

          {sucesso ? (
            <div
              role="status"
              className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-3 text-emerald-300"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-heading text-sm font-bold">
                  {contaFechada ? 'Cadastro concluído e conta fechada!' : 'Cadastro concluído!'}
                </p>
                <p className="text-xs text-emerald-300/85">
                  {contaFechada
                    ? 'Atendimento marcado como concluído e valor registrado no caixa do dia.'
                    : 'Agendamento salvo com sucesso.'}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
          <button
            type="button"
            disabled={salvando || sucesso}
            onClick={() => void salvar({ fecharConta: true })}
            className="text-sm font-semibold text-primary hover:underline disabled:opacity-50"
          >
            Salvar e fechar conta
          </button>
          <Button
            type="button"
            className="min-w-[7rem] font-bold"
            disabled={salvando || sucesso}
            onClick={() => void salvar()}
          >
            {sucesso ? 'Concluído' : salvando ? 'Salvando…' : 'Salvar'}
          </Button>
        </footer>
      </div>
    </div>

    <FormularioClienteBalcao
      aberto={modalClienteAberto}
      onFechar={() => setModalClienteAberto(false)}
      onSalvo={aoSalvarCliente}
      barbeariaId={barbeariaId}
      nomeInicial={buscaCliente}
    />
    </>
  )
}

function CampoRotulo({
  rotulo,
  children,
  alinhamento = 'center',
}: {
  rotulo: string
  children: React.ReactNode
  alinhamento?: 'center' | 'start'
}) {
  return (
    <div
      className={cn(
        'grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)]',
        alinhamento === 'center' ? 'sm:items-center' : 'sm:items-start',
      )}
    >
      <label
        className={cn(
          'text-sm font-semibold text-foreground sm:text-right',
          alinhamento === 'start' && 'sm:pt-2',
        )}
      >
        {rotulo}
      </label>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
