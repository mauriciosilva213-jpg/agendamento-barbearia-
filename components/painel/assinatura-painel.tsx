'use client'

import {
  Check,
  ChevronDown,
  Copy,
  CreditCard,
  FileText,
  QrCode,
  Shield,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { QrCodePix } from '@/components/qrcode-pix'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { ACESSO_LIVRE_SEM_COBRANCA } from '@/constants/acesso-livre'
import { cn } from '@/lib/utils'
import {
  calcularProgressoTeste,
  DIAS_TESTE,
  lerAssinaturaPaga,
  salvarAssinaturaPaga,
  type AssinaturaPaga,
} from '@/utils/assinatura-teste'
import {
  normalizarIdPlano,
  obterDefinicaoPlano,
  PLANOS_ASSINATURA,
  rotuloProfissionaisDoPlano,
  sugerirPlanoPorQuantidadeProfissionais,
  type IdPlanoAssinatura,
} from '@/utils/planos-assinatura'
import { formatarPreco } from '@/utils/tempo'

const PIX_CHAVE = process.env.NEXT_PUBLIC_BARBERGOLD_PIX_CHAVE?.trim() ?? ''
const PIX_TITULAR = process.env.NEXT_PUBLIC_BARBERGOLD_PIX_TITULAR?.trim() || 'BarberGold'

const PARCELAS_OPCOES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const

function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, '')
}

function formatarCartaoInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 16)
  return digitos.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
}

function formatarValidadeInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 4)
  if (digitos.length <= 2) return digitos
  return `${digitos.slice(0, 2)}/${digitos.slice(2)}`
}

function gerarLinhaDigitavelBoleto(documento: string, valor: number, barbeariaId: string): string {
  const base = apenasDigitos(documento + barbeariaId + String(Math.round(valor * 100))).padEnd(
    47,
    '0',
  )
  const digitos = base.slice(0, 47)
  return [
    digitos.slice(0, 5),
    digitos.slice(5, 10),
    digitos.slice(10, 15),
    digitos.slice(15, 21),
    digitos.slice(21, 26),
    digitos.slice(26, 32),
    digitos.slice(32, 33),
    digitos.slice(33, 47),
  ].join(' ')
}

function vencimentoBoletoEmDiasUteis(dias = 3): Date {
  const data = new Date()
  let restantes = dias
  while (restantes > 0) {
    data.setDate(data.getDate() + 1)
    const dia = data.getDay()
    if (dia !== 0 && dia !== 6) restantes -= 1
  }
  return data
}

type CicloCobranca = 'mensal' | 'trimestral' | 'anual'
type FormaPagamento = 'pix' | 'boleto' | 'cartao' | 'parcelado'

const FORMAS_PAGAMENTO: {
  id: FormaPagamento
  rotulo: string
  detalhe: string
  icone: LucideIcon
}[] = [
  { id: 'pix', rotulo: 'Pix', detalhe: 'Aprovação na hora', icone: QrCode },
  { id: 'boleto', rotulo: 'Boleto', detalhe: 'Compensa em até 3 dias úteis', icone: FileText },
  { id: 'cartao', rotulo: 'Cartão', detalhe: 'À vista no crédito', icone: CreditCard },
  { id: 'parcelado', rotulo: 'Parcelado', detalhe: 'Até 12x no cartão', icone: WalletCards },
]

const CICLOS: {
  id: CicloCobranca
  rotulo: string
  meses: number
  desconto: number
  selo?: string
}[] = [
  { id: 'mensal', rotulo: 'Mensal', meses: 1, desconto: 0 },
  { id: 'trimestral', rotulo: 'Trimestral', meses: 3, desconto: 0.1, selo: '10% off' },
  { id: 'anual', rotulo: 'Anual', meses: 12, desconto: 0.25, selo: '25% off' },
]

function precoMensalEquivalente(precoMensalCheio: number, desconto: number) {
  return Math.round(precoMensalCheio * (1 - desconto) * 100) / 100
}

function totalCiclo(precoMensalCheio: number, meses: number, desconto: number) {
  const cheio = precoMensalCheio * meses
  return Math.round(cheio * (1 - desconto) * 100) / 100
}

function formatarDiaMesExtenso(data: Date) {
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(data)
}

export function AssinaturaPainel({
  barbeariaId,
  dataCadastro,
  quantidadeProfissionais = 1,
  bloqueadoPorTeste = false,
  planoInicial = null,
  onPagamentoConfirmado,
}: {
  barbeariaId: string
  dataCadastro?: string | null
  quantidadeProfissionais?: number
  bloqueadoPorTeste?: boolean
  planoInicial?: IdPlanoAssinatura | null
  onPagamentoConfirmado?: () => void
}) {
  const planoSugerido = sugerirPlanoPorQuantidadeProfissionais(quantidadeProfissionais)
  const [ciclo, setCiclo] = useState<CicloCobranca>('anual')
  const [planoId, setPlanoId] = useState<IdPlanoAssinatura>(planoInicial ?? planoSugerido)
  const [documento, setDocumento] = useState('')
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('pix')
  const [aviso, setAviso] = useState('')
  const [aguardandoPagamento, setAguardandoPagamento] = useState(false)
  const [assinaturaAtiva, setAssinaturaAtiva] = useState<AssinaturaPaga | null>(null)
  const [agoraTick, setAgoraTick] = useState(0)
  const [cartaoNumero, setCartaoNumero] = useState('')
  const [cartaoNome, setCartaoNome] = useState('')
  const [cartaoValidade, setCartaoValidade] = useState('')
  const [cartaoCvv, setCartaoCvv] = useState('')
  const [parcelas, setParcelas] = useState(3)
  const [boletoCopiado, setBoletoCopiado] = useState(false)
  const [planoEscolhidoManual, setPlanoEscolhidoManual] = useState(Boolean(planoInicial))
  const pago = Boolean(assinaturaAtiva)
  const planoPagoAtual = obterDefinicaoPlano(assinaturaAtiva?.planoId)

  useEffect(() => {
    setAgoraTick((atual) => atual + 1)
    const assinatura = lerAssinaturaPaga(barbeariaId)
    setAssinaturaAtiva(assinatura)
    if (assinatura && !planoEscolhidoManual) {
      const planoSalvo = normalizarIdPlano(assinatura.planoId)
      if (planoSalvo) setPlanoId(planoSalvo)
    }
  }, [barbeariaId, dataCadastro, planoEscolhidoManual])

  useEffect(() => {
    if (planoEscolhidoManual || pago) return
    setPlanoId(planoSugerido)
  }, [planoSugerido, planoEscolhidoManual, pago])

  const progresso = useMemo(
    () => calcularProgressoTeste(dataCadastro, barbeariaId),
    [barbeariaId, dataCadastro, agoraTick],
  )

  const cicloAtivo = CICLOS.find((item) => item.id === ciclo) ?? CICLOS[2]
  const planosVisiveis = PLANOS_ASSINATURA.filter(
    (item) => item.publicado !== false || item.id === planoId,
  )
  const plano = planosVisiveis.find((item) => item.id === planoId) ?? planosVisiveis[0]
  const formaAtiva =
    FORMAS_PAGAMENTO.find((item) => item.id === formaPagamento) ?? FORMAS_PAGAMENTO[0]

  const mensalEquivalente = precoMensalEquivalente(
    plano.precoMensalCheio,
    cicloAtivo.desconto,
  )
  const totalCheio = plano.precoMensalCheio * cicloAtivo.meses
  const totalPagar = totalCiclo(
    plano.precoMensalCheio,
    cicloAtivo.meses,
    cicloAtivo.desconto,
  )
  const economia = Math.round((totalCheio - totalPagar) * 100) / 100

  const rotuloCiclo =
    ciclo === 'mensal' ? 'mensal' : ciclo === 'trimestral' ? 'trimestral' : 'anual'
  const renovacao =
    ciclo === 'mensal'
      ? 'Renova a cada mês'
      : ciclo === 'trimestral'
        ? 'Renova a cada 3 meses'
        : 'Renova a cada 12 meses'

  function escolherForma(proxima: FormaPagamento) {
    setFormaPagamento(proxima)
    setAviso('')
    setBoletoCopiado(false)
    if (proxima === 'cartao') setParcelas(1)
    if (proxima === 'parcelado' && parcelas < 2) setParcelas(3)
  }

  function ativarPlano() {
    if (!documento.trim()) {
      setAviso('Informe o CPF ou CNPJ do pagador.')
      return
    }
    if (formaPagamento === 'pix' && !PIX_CHAVE) {
      setAviso(
        'Pix ainda não está configurado nesta conta. Defina NEXT_PUBLIC_BARBERGOLD_PIX_CHAVE no ambiente.',
      )
      return
    }
    setAviso('')
    setBoletoCopiado(false)
    setAguardandoPagamento(true)
  }

  const txidPix = useMemo(() => {
    const idCurto = barbeariaId.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase() || 'BG'
    return `BG${plano.id.toUpperCase().slice(0, 4)}${idCurto}`.slice(0, 25)
  }, [barbeariaId, plano.id])

  const linhaBoleto = useMemo(
    () => gerarLinhaDigitavelBoleto(documento, totalPagar, barbeariaId),
    [documento, totalPagar, barbeariaId],
  )

  const vencimentoBoleto = useMemo(() => vencimentoBoletoEmDiasUteis(3), [aguardandoPagamento])

  const valorParcela = useMemo(() => {
    const qtd = formaPagamento === 'parcelado' ? Math.max(2, parcelas) : 1
    return Math.round((totalPagar / qtd) * 100) / 100
  }, [formaPagamento, parcelas, totalPagar])

  function validarCartao(): string {
    const numero = apenasDigitos(cartaoNumero)
    if (numero.length < 13 || numero.length > 16) {
      return 'Informe um número de cartão válido.'
    }
    if (cartaoNome.trim().length < 3) {
      return 'Informe o nome impresso no cartão.'
    }
    const validadeDigitos = apenasDigitos(cartaoValidade)
    if (validadeDigitos.length !== 4) {
      return 'Informe a validade no formato MM/AA.'
    }
    const mes = Number(validadeDigitos.slice(0, 2))
    if (mes < 1 || mes > 12) {
      return 'Mês de validade inválido.'
    }
    if (apenasDigitos(cartaoCvv).length < 3) {
      return 'Informe o CVV do cartão.'
    }
    return ''
  }

  function confirmarPagamento() {
    if (formaPagamento === 'cartao' || formaPagamento === 'parcelado') {
      const erroCartao = validarCartao()
      if (erroCartao) {
        setAviso(erroCartao)
        return
      }
    }
    if (formaPagamento === 'parcelado' && parcelas < 2) {
      setAviso('Escolha de 2 a 12 parcelas.')
      return
    }

    const dados: AssinaturaPaga = {
      planoId: plano.id,
      planoNome: plano.nome,
      ciclo,
      documento: documento.trim(),
      confirmadoEm: new Date().toISOString(),
    }
    salvarAssinaturaPaga(barbeariaId, dados)
    setAssinaturaAtiva(dados)
    setAguardandoPagamento(false)
    setAviso('')
    onPagamentoConfirmado?.()
  }

  async function copiarBoleto() {
    try {
      await navigator.clipboard?.writeText(linhaBoleto.replace(/\s/g, ''))
      setBoletoCopiado(true)
      window.setTimeout(() => setBoletoCopiado(false), 2500)
    } catch {
      setAviso('Não foi possível copiar a linha digitável agora.')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {ACESSO_LIVRE_SEM_COBRANCA ? (
        <section className="rounded-xl border border-brand-gold/35 bg-brand-gold/10 px-4 py-4 sm:px-6">
          <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
            Acesso liberado sem cobrança
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Nesta fase a BarberGold libera os recursos do <strong className="text-foreground">Gold Premium</strong>{' '}
            sem pagamento. Use o painel normalmente; a cobrança automática será avisada antes de
            entrar no ar.
          </p>
        </section>
      ) : null}

      <section className="rounded-xl border border-border bg-card px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              {ACESSO_LIVRE_SEM_COBRANCA
                ? 'Planos BarberGold'
                : pago
                  ? `Plano ${planoPagoAtual?.nome ?? assinaturaAtiva?.planoNome ?? 'ativo'}`
                  : progresso.encerrado
                    ? 'Período de teste encerrado'
                    : progresso.diasRestantes === 1
                      ? 'Falta 1 dia de teste'
                      : `Faltam ${progresso.diasRestantes} dias de teste`}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {ACESSO_LIVRE_SEM_COBRANCA
                ? 'Confira a oferta. Hoje o acesso permanece liberado sem bloquear o painel.'
                : pago
                  ? 'Assinatura ativa. Troque de plano abaixo quando quiser fazer upgrade.'
                  : progresso.encerrado
                    ? 'Ative um plano para continuar com agendas, clientes e a gestão da equipe.'
                    : 'Ative agora para não interromper agendas, clientes e a gestão da equipe.'}
            </p>
          </div>
          {!pago ? (
            <div className="min-w-[12rem]">
              <div className="flex gap-1.5">
                {Array.from({ length: DIAS_TESTE }, (_, index) => (
                  <span
                    key={index}
                    className={cn(
                      'h-2.5 flex-1 rounded-sm',
                      index < progresso.diaAtual || progresso.encerrado
                        ? 'bg-foreground'
                        : 'bg-muted',
                    )}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {progresso.encerrado
                  ? `Teste de ${DIAS_TESTE} dias · Encerrou em ${formatarDiaMesExtenso(progresso.fimTeste)}`
                  : `Dia ${progresso.diaAtual} de ${DIAS_TESTE} · Termina em ${formatarDiaMesExtenso(progresso.fimTeste)}`}
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                1
              </span>
              <h3 className="font-heading text-base font-semibold text-foreground">
                Escolha o plano
              </h3>
            </div>

            <div className="mt-4 inline-flex w-full flex-wrap rounded-lg border border-border p-1 sm:w-auto">
              {CICLOS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCiclo(item.id)}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none',
                    ciclo === item.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {item.rotulo}
                  {item.selo ? (
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                        ciclo === item.id
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : 'bg-emerald-50 text-emerald-700',
                      )}
                    >
                      {item.selo}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>

            {quantidadeProfissionais <= 1 && planoSugerido === 'starter' && !pago ? (
              <p className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-muted-foreground">
                Com <strong className="text-foreground">1 barbeiro</strong> no cadastro, o indicado
                é o <strong className="text-foreground">Gold Start</strong> (R$ 29,90): agenda,
                página personalizada, serviços, clientes básicos, caixa do dia e lembretes manuais.
              </p>
            ) : null}
            {quantidadeProfissionais > 1 &&
            quantidadeProfissionais <= 3 &&
            planoSugerido === 'essencial' &&
            !pago ? (
              <p className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-muted-foreground">
                Com até 3 profissionais, o <strong className="text-foreground">Gold Pro</strong>{' '}
                (R$ 79,90) cobre equipe, comissões, financeiro completo, estoque e até 400
                mensagens automáticas de WhatsApp por mês.
              </p>
            ) : null}
            {quantidadeProfissionais > 3 &&
            quantidadeProfissionais <= 5 &&
            planoSugerido === 'profissional' &&
            !pago ? (
              <p className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-muted-foreground">
                Com até 5 profissionais, o <strong className="text-foreground">Gold Premium</strong>{' '}
                (R$ 99,90) amplia marketing, fidelidade, painel fiscal, até 2 unidades e até 800
                mensagens automáticas de WhatsApp por mês.
              </p>
            ) : null}

            <ul className="mt-4 flex flex-col gap-3">
              {planosVisiveis.map((item) => {
                const selecionado = item.id === planoId
                const precoMes = precoMensalEquivalente(item.precoMensalCheio, cicloAtivo.desconto)
                const sugerido = item.id === planoSugerido
                const abaixoDoCadastro =
                  quantidadeProfissionais > item.profissionais
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setPlanoEscolhidoManual(true)
                        setPlanoId(item.id)
                      }}
                      className={cn(
                        'w-full rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        selecionado
                          ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                          : 'border-border bg-card hover:border-primary/40',
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-heading text-base font-semibold text-foreground">
                              {item.nome}
                            </p>
                            {sugerido && !pago ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-700 uppercase">
                                Indicado para você
                              </span>
                            ) : null}
                            {item.destaque ? (
                              <span className="rounded-full bg-brand-gold px-2 py-0.5 text-[10px] font-bold tracking-wide text-primary-foreground uppercase">
                                Sugestão
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{item.publico}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {rotuloProfissionaisDoPlano(item.profissionais)}{' '}
                            · {item.unidades} unidade
                            {item.unidades === 1 ? '' : 's'}
                            {item.notasFiscais ? ' · painel fiscal' : ''}
                            {item.maxMensagensWhatsapp > 0
                              ? ` · até ${item.maxMensagensWhatsapp} msgs WhatsApp/mês`
                              : ' · lembretes manuais'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-heading text-lg font-bold text-foreground">
                            {formatarPreco(precoMes)}
                            <span className="text-sm font-medium text-muted-foreground">/mês</span>
                          </p>
                        </div>
                      </div>

                      {selecionado ? (
                        <div className="mt-3 border-t border-border pt-3">
                          {abaixoDoCadastro ? (
                            <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                              Você já tem {quantidadeProfissionais} profissionais. Este plano cobre
                              até {item.profissionais}. Os atuais continuam, mas novos cadastros
                              ficam bloqueados até o upgrade.
                            </p>
                          ) : null}
                          <ul className="grid gap-2 sm:grid-cols-2">
                            {item.beneficios.map((beneficio) => (
                              <li
                                key={beneficio}
                                className="flex items-start gap-2 text-sm text-foreground"
                              >
                                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                <span>{beneficio}</span>
                              </li>
                            ))}
                          </ul>
                          {!item.gestaoEquipeComissao ? (
                            <p className="mt-3 text-xs text-muted-foreground">
                              Sem gestão de equipe e comissão neste plano — disponível a partir do
                              Gold Pro.
                            </p>
                          ) : null}
                          <p className="mt-3 rounded-lg border border-brand-gold/25 bg-brand-gold/5 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                            <strong className="text-foreground">Tarifas Meta à parte:</strong> a
                            cota do plano limita o envio automático no BarberGold. A Meta cobra a
                            barbearia por mensagem entregue — lembretes/confirmações como utilidade;
                            campanhas promocionais como marketing (mais caro).
                          </p>
                        </div>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                2
              </span>
              <h3 className="font-heading text-base font-semibold text-foreground">
                Dados de cobrança
              </h3>
              <ChevronDown className="ml-auto h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Informe o CPF ou CNPJ de quem vai pagar a assinatura.
            </p>
            <div className="mt-4 max-w-md">
              <label htmlFor="assinatura-documento" className="text-sm font-medium">
                CPF ou CNPJ
              </label>
              <input
                id="assinatura-documento"
                className={cn(classeCampo, 'mt-1')}
                value={documento}
                onChange={(event) => setDocumento(event.target.value)}
                placeholder="000.000.000-00"
                inputMode="numeric"
              />
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                3
              </span>
              <h3 className="font-heading text-base font-semibold text-foreground">
                Forma de pagamento
              </h3>
            </div>
            <div
              role="radiogroup"
              aria-label="Forma de pagamento"
              className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
              {FORMAS_PAGAMENTO.map((forma) => {
                const selecionada = formaPagamento === forma.id
                const Icone = forma.icone
                return (
                  <button
                    key={forma.id}
                    type="button"
                    role="radio"
                    aria-checked={selecionada}
                    onClick={() => escolherForma(forma.id)}
                    className={cn(
                      'relative flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selecionada
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                        : 'border-border bg-card hover:border-primary/40',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-3 right-3 inline-flex size-4 items-center justify-center rounded-full border',
                        selecionada
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-muted-foreground/40 bg-card',
                      )}
                      aria-hidden="true"
                    >
                      {selecionada ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                    </span>
                    <Icone
                      className={cn(
                        'h-5 w-5',
                        selecionada ? 'text-primary' : 'text-muted-foreground',
                      )}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-heading text-sm font-semibold text-foreground">
                        {forma.rotulo}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{forma.detalhe}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-xl border border-border bg-card p-4 sm:p-5 xl:sticky xl:top-4">
          <h3 className="font-heading text-lg font-bold text-foreground">Plano {plano.nome}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Cobrança {rotuloCiclo}, equivale a {formatarPreco(mensalEquivalente)}/mês
          </p>

          <dl className="mt-4 flex flex-col gap-2 border-b border-border pb-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Preço sem desconto</dt>
              <dd className="font-medium text-foreground">{formatarPreco(totalCheio)}</dd>
            </div>
            {economia > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Economia no ciclo</dt>
                <dd className="font-semibold text-emerald-700">− {formatarPreco(economia)}</dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Total a pagar</p>
              <p className="font-heading text-2xl font-bold text-foreground">
                {formatarPreco(totalPagar)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{renovacao}</p>
            </div>
          </div>

          <ul className="mt-5 flex flex-col gap-2 text-sm">
            {[
              { rotulo: 'Plano escolhido', ok: true },
              {
                rotulo: documento.trim() ? 'CPF ou CNPJ informado' : 'CPF ou CNPJ',
                ok: Boolean(documento.trim()),
              },
              {
                rotulo: pago
                  ? 'Pagamento confirmado'
                  : `Pagamento via ${formaAtiva.rotulo}`,
                ok: pago,
              },
            ].map((item) => (
              <li key={item.rotulo} className="flex items-center gap-2">
                <span
                  className={cn(
                    'inline-flex size-5 items-center justify-center rounded-full',
                    item.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground',
                  )}
                >
                  <Check className="h-3 w-3" />
                </span>
                <span className={item.ok ? 'text-foreground' : 'text-muted-foreground'}>
                  {item.rotulo}
                </span>
              </li>
            ))}
          </ul>

          {aviso ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {aviso}
            </p>
          ) : null}

          {pago ? (
            <p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Assinatura ativa. O painel está liberado.
            </p>
          ) : null}

          {aguardandoPagamento && !pago ? (
            <div className="mt-4 rounded-xl border border-border bg-surface-subtle p-3">
              <p className="text-sm font-semibold text-foreground">
                Pagamento via {formaAtiva.rotulo}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {formaPagamento === 'pix'
                  ? `Escaneie o QR Code ou copie o Pix. Total ${formatarPreco(totalPagar)}.`
                  : formaPagamento === 'boleto'
                    ? `Boleto gerado. Compensa em até 3 dias úteis. Total ${formatarPreco(totalPagar)}.`
                    : formaPagamento === 'parcelado'
                      ? `Pague em ${parcelas}x de ${formatarPreco(valorParcela)} no crédito. Total ${formatarPreco(totalPagar)}.`
                      : `Pague à vista no crédito. Total ${formatarPreco(totalPagar)}.`}
              </p>

              {formaPagamento === 'pix' && PIX_CHAVE ? (
                <div className="mt-3">
                  <QrCodePix
                    chave={PIX_CHAVE}
                    titular={PIX_TITULAR}
                    valor={totalPagar}
                    txid={txidPix}
                    compacto
                  />
                </div>
              ) : null}

              {formaPagamento === 'boleto' ? (
                <div className="mt-3 space-y-3 rounded-xl border border-border bg-card p-3">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Linha digitável</p>
                    <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-foreground">
                      {linhaBoleto}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      Vencimento:{' '}
                      <strong className="text-foreground">
                        {formatarDiaMesExtenso(vencimentoBoleto)}
                      </strong>
                    </span>
                    <span>
                      Valor:{' '}
                      <strong className="text-foreground">{formatarPreco(totalPagar)}</strong>
                    </span>
                  </div>
                  <Button type="button" variant="outline" className="h-10 w-full" onClick={copiarBoleto}>
                    <Copy className="h-4 w-4" />
                    {boletoCopiado ? 'Linha copiada!' : 'Copiar linha digitável'}
                  </Button>
                  <p className="text-[11px] text-muted-foreground">
                    Após o pagamento do boleto, confirme abaixo para liberar o painel nesta conta de
                    desenvolvimento.
                  </p>
                </div>
              ) : null}

              {formaPagamento === 'cartao' || formaPagamento === 'parcelado' ? (
                <div className="mt-3 space-y-3 rounded-xl border border-border bg-card p-3">
                  {formaPagamento === 'parcelado' ? (
                    <label className="flex flex-col gap-1 text-sm">
                      Parcelas
                      <select
                        value={parcelas}
                        onChange={(event) => setParcelas(Number(event.target.value))}
                        className={classeCampo}
                        aria-label="Quantidade de parcelas"
                      >
                        {PARCELAS_OPCOES.filter((qtd) => qtd >= 2).map((qtd) => (
                          <option key={qtd} value={qtd}>
                            {qtd}x de {formatarPreco(Math.round((totalPagar / qtd) * 100) / 100)}
                            {qtd >= 7 ? ' (com juros da operadora)' : ' sem juros'}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}

                  <label className="flex flex-col gap-1 text-sm">
                    Número do cartão
                    <input
                      className={classeCampo}
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="0000 0000 0000 0000"
                      value={cartaoNumero}
                      onChange={(event) => setCartaoNumero(formatarCartaoInput(event.target.value))}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    Nome no cartão
                    <input
                      className={classeCampo}
                      autoComplete="cc-name"
                      placeholder="Como está impresso"
                      value={cartaoNome}
                      onChange={(event) => setCartaoNome(event.target.value.toUpperCase())}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1 text-sm">
                      Validade
                      <input
                        className={classeCampo}
                        inputMode="numeric"
                        autoComplete="cc-exp"
                        placeholder="MM/AA"
                        value={cartaoValidade}
                        onChange={(event) =>
                          setCartaoValidade(formatarValidadeInput(event.target.value))
                        }
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      CVV
                      <input
                        className={classeCampo}
                        inputMode="numeric"
                        autoComplete="cc-csc"
                        placeholder="000"
                        value={cartaoCvv}
                        onChange={(event) =>
                          setCartaoCvv(apenasDigitos(event.target.value).slice(0, 4))
                        }
                      />
                    </label>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Ambiente de desenvolvimento: os dados do cartão não são enviados a um gateway.
                    Use para validar o fluxo e confirme para liberar o painel.
                  </p>
                </div>
              ) : null}

              <Button type="button" className="mt-3 h-11 w-full" onClick={confirmarPagamento}>
                {formaPagamento === 'cartao' || formaPagamento === 'parcelado'
                  ? 'Pagar e ativar'
                  : 'Confirmar pagamento'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="mt-2 h-10 w-full"
                onClick={() => {
                  setAguardandoPagamento(false)
                  setAviso('')
                }}
              >
                Voltar
              </Button>
            </div>
          ) : null}

          {!aguardandoPagamento ? (
            <Button
              type="button"
              className="mt-5 h-11 w-full"
              disabled={pago && planoPagoAtual?.id === plano.id}
              onClick={ativarPlano}
            >
              {pago
                ? planoPagoAtual?.id === plano.id
                  ? `Plano ${plano.nome} já ativo`
                  : `Mudar para ${plano.nome}`
                : `Ativar plano ${plano.nome}`}
            </Button>
          ) : null}

          {bloqueadoPorTeste && !pago ? (
            <p className="mt-3 text-center text-xs font-medium text-destructive">
              Acesso ao painel bloqueado até a confirmação do pagamento.
            </p>
          ) : null}

          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Ambiente de pagamento seguro
          </p>
        </aside>
      </div>
    </div>
  )
}
