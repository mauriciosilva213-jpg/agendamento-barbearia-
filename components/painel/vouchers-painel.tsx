'use client'

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Copy,
  CreditCard,
  Download,
  Gift,
  MoreVertical,
  Plus,
  Search,
  Share2,
  Ticket,
  TriangleAlert,
  UserRound,
  Wallet,
  X,
} from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, Profissional, Servico } from '@/models/tipos'
import { formatarTelefone } from '@/utils/telefone'
import {
  criarIdVoucher,
  gerarCodigoVoucher,
  iniciaisNegocio,
  lerConfigVouchers,
  linhaCartaoPadrao,
  salvarConfigVouchers,
  somarDiasIso,
  type AbaVouchers,
  type ComissaoVendaVoucher,
  type FormaPagamentoVoucher,
  type ModeloVoucher,
  type PrefillModeloVoucher,
  type TemaCartaoVoucher,
  type TipoModeloVoucher,
  type VoucherVendido,
} from '@/utils/vouchers'
import { formatarDataCurta, formatarPreco } from '@/utils/tempo'

const IDEIAS_BARBEARIA = [
  { nome: 'Corte', detalhe: 'Corte Masculino', preco: 45, busca: ['corte masculino', 'corte'] },
  {
    nome: 'Corte Masculino e Barba Completa',
    detalhe: '',
    preco: 95,
    busca: ['corte + barba', 'corte e barba', 'combo'],
  },
  { nome: 'Barba clássica', detalhe: 'Barba Completa', preco: 50, busca: ['barba completa', 'barba'] },
] as const

function formatarDataHoraVenda(iso: string): string {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return iso
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function PreviaCartaoVoucher({
  nomeNegocio,
  tituloCartao,
  linhaCartao,
  validadeDias,
  telefoneContato,
  linkPublico,
  tema,
  paraNome = 'Maria',
  deNome = 'João',
  mensagem = '',
  codigo,
  validoAteIso,
  mostrarRotulo = true,
  className,
}: {
  nomeNegocio: string
  tituloCartao: string
  linhaCartao: string
  validadeDias: number
  telefoneContato: string
  linkPublico: string
  tema: TemaCartaoVoucher
  paraNome?: string
  deNome?: string
  mensagem?: string
  codigo?: string
  validoAteIso?: string
  mostrarRotulo?: boolean
  className?: string
}) {
  const validoAte = validoAteIso
    ? formatarDataCurta(validoAteIso)
    : formatarDataCurta(somarDiasIso(Math.max(1, validadeDias || 60)))
  const telefone =
    telefoneContato.trim().length >= 8
      ? formatarTelefone(telefoneContato)
      : '+55 00 00000-0000'
  const noir = tema === 'noir'

  return (
    <aside className={cn('rounded-xl border border-border bg-surface-subtle p-4', className)}>
      {mostrarRotulo ? (
        <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          Prévia do cartão
        </p>
      ) : null}
      <div
        className={cn(
          'overflow-hidden rounded-2xl px-5 py-6 shadow-lg',
          mostrarRotulo && 'mt-3',
          noir
            ? 'border border-[#c9a66b]/40 bg-[radial-gradient(circle_at_top,#3a3228_0%,#1a1612_55%,#0f0d0b_100%)] text-[#f3e6c8]'
            : 'border border-border bg-[linear-gradient(180deg,#fbf7ef_0%,#f3ebe0_100%)] text-foreground',
        )}
      >
        <div className="flex flex-col items-center text-center">
          <span
            className={cn(
              'inline-flex size-12 items-center justify-center rounded-full font-heading text-sm font-bold tracking-wide',
              noir
                ? 'border border-[#c9a66b]/50 bg-[#2a231c] text-[#e8c989]'
                : 'border border-brand-gold/40 bg-brand-gold/15 text-brand-gold',
            )}
          >
            {iniciaisNegocio(nomeNegocio)}
          </span>
          <p
            className={cn(
              'mt-3 text-[11px] font-semibold tracking-[0.18em] uppercase',
              noir ? 'text-[#d6c09a]' : 'text-muted-foreground',
            )}
          >
            {nomeNegocio}
          </p>
          <p
            className={cn(
              'mt-5 font-heading text-2xl font-bold tracking-wide uppercase',
              noir ? 'text-[#f0d9a4]' : 'text-foreground',
            )}
          >
            {tituloCartao.trim() || 'Vale-presente'}
          </p>
          <p
            className={cn(
              'mt-2 max-w-[16rem] text-sm',
              noir ? 'text-[#d8c7a4]' : 'text-muted-foreground',
            )}
          >
            {linhaCartao.trim() || 'Um presente com estilo.'}
          </p>
        </div>

        <div
          className={cn(
            'mt-6 grid grid-cols-2 gap-3 border-y py-3 text-left text-sm',
            noir ? 'border-[#c9a66b]/25' : 'border-border',
          )}
        >
          <div>
            <p
              className={cn(
                'text-[10px] tracking-wide uppercase',
                noir ? 'text-[#b9a789]' : 'text-muted-foreground',
              )}
            >
              Para
            </p>
            <p className={cn('font-medium', noir ? 'text-[#f3e6c8]' : 'text-foreground')}>
              {paraNome.trim() || 'Quem recebe'}
            </p>
          </div>
          <div>
            <p
              className={cn(
                'text-[10px] tracking-wide uppercase',
                noir ? 'text-[#b9a789]' : 'text-muted-foreground',
              )}
            >
              De
            </p>
            <p className={cn('font-medium', noir ? 'text-[#f3e6c8]' : 'text-foreground')}>
              {deNome.trim() || 'Quem dá'}
            </p>
          </div>
        </div>

        {mensagem.trim() ? (
          <p
            className={cn(
              'mt-3 text-center text-sm italic leading-relaxed',
              noir ? 'text-[#d8c7a4]' : 'text-muted-foreground',
            )}
          >
            “{mensagem.trim()}”
          </p>
        ) : null}

        <div className="mt-4 text-left">
          <p
            className={cn(
              'text-[10px] tracking-wide uppercase',
              noir ? 'text-[#b9a789]' : 'text-muted-foreground',
            )}
          >
            Código
          </p>
          <p
            className={cn(
              'mt-1 font-mono text-base font-semibold tracking-[0.18em]',
              noir ? 'text-[#f0d9a4]' : 'text-brand-gold',
            )}
          >
            {codigo?.trim() || '••••••••'}
          </p>
          <p className={cn('mt-3 text-xs', noir ? 'text-[#d8c7a4]' : 'text-muted-foreground')}>
            Válido até {validoAte}
          </p>
          <p
            className={cn(
              'mt-3 text-[10px] leading-relaxed',
              noir ? 'text-[#a89678]' : 'text-muted-foreground',
            )}
          >
            Uso único. Agende pelo WhatsApp {telefone}
            {linkPublico ? ` · ${linkPublico.replace(/^https?:\/\//, '')}` : ''}.
          </p>
        </div>
      </div>
      {mostrarRotulo ? (
        <p className="mt-3 text-xs text-muted-foreground">
          {codigo
            ? 'Sem preço no cartão. O código já está registrado.'
            : 'Prévia com nomes de exemplo. O código aparece depois da venda.'}
        </p>
      ) : null}
    </aside>
  )
}

export function VouchersPainel({
  barbeariaId,
  servicos = [],
  profissionais = [],
  agenda = [],
  nomeBarbearia,
  nomeUsuario = '',
  telefoneContato = '',
  linkPublico = '',
}: {
  barbeariaId: string
  servicos?: Servico[]
  profissionais?: Profissional[]
  agenda?: AgendamentoDetalhado[]
  nomeBarbearia: string
  nomeUsuario?: string
  telefoneContato?: string
  linkPublico?: string
}) {
  const baseId = useId()
  const [aba, setAba] = useState<AbaVouchers>('vouchers')
  const [busca, setBusca] = useState('')
  const [modelos, setModelos] = useState<ModeloVoucher[]>([])
  const [vendidos, setVendidos] = useState<VoucherVendido[]>([])
  const [dialogo, setDialogo] = useState<'modelo' | 'vender' | null>(null)
  const [confirmandoVenda, setConfirmandoVenda] = useState(false)
  const [voucherDetalhe, setVoucherDetalhe] = useState<VoucherVendido | null>(null)
  const [aviso, setAviso] = useState('')
  const [avisoAcao, setAvisoAcao] = useState('')
  const [origemSugestao, setOrigemSugestao] = useState('')
  const [poucoHistorico, setPoucoHistorico] = useState(false)

  const [tipoModelo, setTipoModelo] = useState<TipoModeloVoucher>('servicos')
  const [nomeModelo, setNomeModelo] = useState('')
  const [tituloCartao, setTituloCartao] = useState('Vale-presente')
  const [linhaCartao, setLinhaCartao] = useState('')
  const [servicoIds, setServicoIds] = useState<string[]>([])
  const [precoModelo, setPrecoModelo] = useState('')
  const [validadeModelo, setValidadeModelo] = useState('60')
  const [comissaoTipo, setComissaoTipo] = useState<ComissaoVendaVoucher>('sem')
  const [comissaoPercentual, setComissaoPercentual] = useState('')
  const [temaCartao, setTemaCartao] = useState<TemaCartaoVoucher>('noir')
  const [disponivelVenda, setDisponivelVenda] = useState(true)

  const [modeloVendaId, setModeloVendaId] = useState('')
  const [buscaCliente, setBuscaCliente] = useState('')
  const [sugestoesClienteAbertas, setSugestoesClienteAbertas] = useState(false)
  const [compradorNome, setCompradorNome] = useState('')
  const [deCartao, setDeCartao] = useState('')
  const [paraCartao, setParaCartao] = useState('')
  const [mensagemCartao, setMensagemCartao] = useState('')
  const [valorPago, setValorPago] = useState('')
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamentoVoucher>('credito')
  const [vendedorId, setVendedorId] = useState('voce')

  const servicosAtivos = useMemo(() => servicos.filter((item) => item.ativo), [servicos])
  const profissionaisAtivos = useMemo(
    () => profissionais.filter((item) => item.ativo),
    [profissionais],
  )

  const clientesAgenda = useMemo(() => {
    const mapa = new Map<string, { nome: string; telefone: string }>()
    for (const item of agenda) {
      const chave = item.telefone.replace(/\D/g, '') || item.clienteNome.toLowerCase()
      if (!mapa.has(chave)) {
        mapa.set(chave, { nome: item.clienteNome, telefone: item.telefone })
      }
    }
    return Array.from(mapa.values()).sort((a, b) => a.nome.localeCompare(b.nome))
  }, [agenda])

  useEffect(() => {
    const config = lerConfigVouchers(barbeariaId)
    setModelos(config.modelos)
    setVendidos(config.vendidos)
  }, [barbeariaId])

  const sugestoesCasa = useMemo(() => {
    if (servicosAtivos.length === 0) return []
    const ordenados = [...servicosAtivos].sort((a, b) => b.preco - a.preco)
    return ordenados.slice(0, 3).map((item) => ({
      id: item.id,
      nome: item.nome,
      detalhe: 'Combo do catálogo da casa',
      preco: item.preco,
      poucoHistorico: true,
    }))
  }, [servicosAtivos])

  const somaServicos = useMemo(
    () =>
      servicosAtivos
        .filter((item) => servicoIds.includes(item.id))
        .reduce((acc, item) => acc + item.preco, 0),
    [servicosAtivos, servicoIds],
  )

  function persistir(proximo: { modelos?: ModeloVoucher[]; vendidos?: VoucherVendido[] }) {
    salvarConfigVouchers(
      {
        modelos: proximo.modelos ?? modelos,
        vendidos: proximo.vendidos ?? vendidos,
      },
      barbeariaId,
    )
  }

  function encontrarServicosPorBusca(termos: readonly string[]): string[] {
    for (const termo of termos) {
      const achado = servicosAtivos.find((item) => item.nome.toLowerCase().includes(termo.toLowerCase()))
      if (achado) return [achado.id]
    }
    return []
  }

  function abrirModelo(prefill: PrefillModeloVoucher = {}) {
    const nome = prefill.nome?.trim() || ''
    const ids =
      prefill.servicoIds ??
      (nome
        ? servicosAtivos
            .filter((item) => item.nome.toLowerCase() === nome.toLowerCase())
            .map((item) => item.id)
        : [])
    const tipo = prefill.tipo ?? (ids.length > 0 || nome ? 'servicos' : 'valor')
    const preco = prefill.preco ?? prefill.valor ?? (tipo === 'valor' ? 200 : undefined)

    setDialogo('modelo')
    setTipoModelo(tipo)
    setNomeModelo(nome || (tipo === 'valor' ? 'Voucher de valor' : ''))
    setTituloCartao(prefill.tituloCartao?.trim() || 'Vale-presente')
    setLinhaCartao(prefill.linhaCartao?.trim() || linhaCartaoPadrao(nome || 'Voucher de valor'))
    setServicoIds(ids)
    setPrecoModelo(preco != null ? String(preco) : '')
    setValidadeModelo(String(prefill.validadeDias ?? 60))
    setComissaoTipo('sem')
    setComissaoPercentual('')
    setTemaCartao('noir')
    setDisponivelVenda(true)
    setOrigemSugestao(prefill.origemSugestao ?? nome)
    setPoucoHistorico(Boolean(prefill.poucoHistorico))
    setAviso('')
    setAba('modelos')
  }

  const modelosAVenda = useMemo(
    () => modelos.filter((item) => item.disponivelVenda !== false),
    [modelos],
  )

  function abrirVenda() {
    if (modelosAVenda.length === 0) {
      abrirModelo()
      return
    }
    const modelo = modelosAVenda[0]
    setDialogo('vender')
    setModeloVendaId(modelo?.id ?? '')
    setBuscaCliente('')
    setSugestoesClienteAbertas(false)
    setCompradorNome('')
    setDeCartao('')
    setParaCartao('')
    setMensagemCartao('')
    setValorPago(modelo ? String(modelo.precoCentavos / 100) : '')
    setFormaPagamento('credito')
    setVendedorId('voce')
    setConfirmandoVenda(false)
    setAviso('')
    setAba('vouchers')
  }

  function alternarServico(id: string) {
    setServicoIds((atual) => {
      const proximo = atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]
      const soma = servicosAtivos
        .filter((item) => proximo.includes(item.id))
        .reduce((acc, item) => acc + item.preco, 0)
      if (soma > 0) setPrecoModelo(String(soma))
      return proximo
    })
    setTipoModelo('servicos')
  }

  function salvarModelo() {
    const nome = nomeModelo.trim()
    const preco = Number(precoModelo.replace(',', '.'))
    const validadeDias = Math.min(730, Math.max(1, Math.round(Number(validadeModelo) || 60)))
    const percentual = Math.max(0, Number(comissaoPercentual.replace(',', '.')) || 0)

    if (!nome) {
      setAviso('Informe o nome do modelo.')
      return
    }
    if (tipoModelo === 'servicos' && servicoIds.length === 0 && servicosAtivos.length > 0) {
      setAviso('Selecione ao menos um serviço ou mude para voucher de valor.')
      return
    }
    if (!Number.isFinite(preco) || preco <= 0) {
      setAviso('Informe o preço do voucher.')
      return
    }
    if (comissaoTipo === 'percentual' && (!Number.isFinite(percentual) || percentual <= 0)) {
      setAviso('Informe o percentual da comissão.')
      return
    }

    const valorBase =
      tipoModelo === 'servicos' && somaServicos > 0 ? somaServicos : preco

    const novo: ModeloVoucher = {
      id: criarIdVoucher('modelo'),
      nome,
      tipo: tipoModelo,
      tituloCartao: tituloCartao.trim() || 'Vale-presente',
      linhaCartao: linhaCartao.trim() || linhaCartaoPadrao(nome),
      temaCartao,
      disponivelVenda,
      servicoIds: tipoModelo === 'servicos' ? servicoIds : [],
      valorCentavos: Math.round(valorBase * 100),
      precoCentavos: Math.round(preco * 100),
      validadeDias,
      comissaoTipo,
      comissaoPercentual: comissaoTipo === 'percentual' ? percentual : 0,
      origemSugestao: origemSugestao || undefined,
      criadoEm: new Date().toISOString(),
    }
    const proximos = [novo, ...modelos]
    setModelos(proximos)
    persistir({ modelos: proximos })
    setDialogo(null)
  }

  function rotuloFormaPagamento(forma: FormaPagamentoVoucher): string {
    if (forma === 'pix') return 'PIX'
    if (forma === 'debito') return 'Débito'
    if (forma === 'dinheiro') return 'Dinheiro'
    return 'Crédito'
  }

  function nomeVendedorAtual(): string {
    if (vendedorId === 'voce') return nomeUsuario.trim() || 'Você'
    return profissionaisAtivos.find((item) => item.id === vendedorId)?.nome ?? 'Você'
  }

  function validarVenda(): boolean {
    const modelo = modelos.find((item) => item.id === modeloVendaId)
    if (!modelo) {
      setAviso('Selecione um modelo.')
      return false
    }
    const pago = Number(valorPago.replace(',', '.'))
    if (!Number.isFinite(pago) || pago <= 0) {
      setAviso('Informe o valor pago.')
      return false
    }
    if (!paraCartao.trim()) {
      setAviso('Informe para quem é o cartão.')
      return false
    }
    if (!deCartao.trim()) {
      setAviso('Informe de quem é o cartão.')
      return false
    }
    setAviso('')
    return true
  }

  function pedirConfirmacaoVenda() {
    if (!validarVenda()) return
    setConfirmandoVenda(true)
  }

  function registrarVenda() {
    if (!validarVenda()) {
      setConfirmandoVenda(false)
      return
    }
    const modelo = modelos.find((item) => item.id === modeloVendaId)
    if (!modelo) return

    const pago = Number(valorPago.replace(',', '.'))
    const vendedor =
      vendedorId === 'voce'
        ? { id: 'voce', nome: nomeUsuario.trim() || 'Você' }
        : profissionaisAtivos.find((item) => item.id === vendedorId)

    const novo: VoucherVendido = {
      id: criarIdVoucher('voucher'),
      modeloId: modelo.id,
      modeloNome: modelo.nome,
      codigo: gerarCodigoVoucher(),
      tipo: modelo.tipo,
      servicoIds: [...modelo.servicoIds],
      compradorNome: compradorNome.trim() || deCartao.trim() || 'Cliente balcão',
      deCartao: deCartao.trim().slice(0, 40),
      paraCartao: paraCartao.trim().slice(0, 40),
      mensagem: mensagemCartao.trim().slice(0, 80),
      valorPagoCentavos: Math.round(pago * 100),
      formaPagamento,
      vendedorId: vendedor?.id ?? 'voce',
      vendedorNome: vendedor?.nome ?? 'Você',
      valorCentavos: modelo.valorCentavos,
      saldoCentavos: modelo.tipo === 'valor' ? modelo.valorCentavos : modelo.valorCentavos || modelo.precoCentavos,
      precoCentavos: modelo.precoCentavos,
      vendidoEm: new Date().toISOString(),
      validoAte: somarDiasIso(modelo.validadeDias),
      status: 'ativo',
    }
    const proximos = [novo, ...vendidos]
    setVendidos(proximos)
    persistir({ vendidos: proximos })
    setConfirmandoVenda(false)
    setDialogo(null)
    setVoucherDetalhe(novo)
    setAvisoAcao('')
  }

  function textoCompartilharVoucher(item: VoucherVendido): string {
    return [
      `Voucher ${item.modeloNome}`,
      `Código: ${item.codigo}`,
      `Para: ${item.paraCartao}`,
      `De: ${item.deCartao}`,
      item.mensagem ? `Mensagem: ${item.mensagem}` : '',
      `Válido até ${formatarDataCurta(item.validoAte)}`,
      nomeBarbearia,
    ]
      .filter(Boolean)
      .join('\n')
  }

  async function copiarCodigoVoucher(codigo: string) {
    try {
      await navigator.clipboard.writeText(codigo)
      setAvisoAcao('Código copiado.')
    } catch {
      setAvisoAcao('Não foi possível copiar o código.')
    }
  }

  async function compartilharVoucher(item: VoucherVendido) {
    const texto = textoCompartilharVoucher(item)
    try {
      if (navigator.share) {
        await navigator.share({ title: `Voucher ${item.modeloNome}`, text: texto })
        setAvisoAcao('Compartilhamento aberto.')
        return
      }
      await navigator.clipboard.writeText(texto)
      setAvisoAcao('Texto do voucher copiado para compartilhar.')
    } catch {
      setAvisoAcao('Compartilhamento cancelado.')
    }
  }

  function salvarImagemVoucher(item: VoucherVendido) {
    const esc = (valor: string) =>
      valor
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">
  <rect width="720" height="960" rx="28" fill="#14110e"/>
  <rect x="18" y="18" width="684" height="924" rx="22" fill="none" stroke="#c9a66b" stroke-width="2"/>
  <text x="360" y="120" text-anchor="middle" fill="#e8c989" font-size="28" font-family="Georgia, serif">${esc(nomeBarbearia)}</text>
  <text x="360" y="220" text-anchor="middle" fill="#f0d9a4" font-size="42" font-family="Georgia, serif">VALE-PRESENTE</text>
  <text x="360" y="270" text-anchor="middle" fill="#d8c7a4" font-size="22" font-family="Arial, sans-serif">${esc(item.modeloNome)}</text>
  <text x="120" y="380" fill="#b9a789" font-size="16" font-family="Arial, sans-serif">PARA</text>
  <text x="120" y="415" fill="#f3e6c8" font-size="28" font-family="Arial, sans-serif">${esc(item.paraCartao)}</text>
  <text x="400" y="380" fill="#b9a789" font-size="16" font-family="Arial, sans-serif">DE</text>
  <text x="400" y="415" fill="#f3e6c8" font-size="28" font-family="Arial, sans-serif">${esc(item.deCartao)}</text>
  <text x="360" y="500" text-anchor="middle" fill="#d8c7a4" font-size="22" font-family="Georgia, serif">${esc(item.mensagem || '')}</text>
  <text x="120" y="620" fill="#b9a789" font-size="16" font-family="Arial, sans-serif">CÓDIGO</text>
  <text x="120" y="665" fill="#f0d9a4" font-size="36" font-family="Courier New, monospace">${esc(item.codigo)}</text>
  <text x="120" y="730" fill="#d8c7a4" font-size="20" font-family="Arial, sans-serif">Válido até ${esc(formatarDataCurta(item.validoAte))}</text>
</svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `voucher-${item.codigo}.svg`
    link.click()
    URL.revokeObjectURL(url)
    setAvisoAcao('Imagem do cartão baixada.')
  }

  const termo = busca.trim().toLowerCase()

  const vendidosFiltrados = useMemo(() => {
    if (!termo) return vendidos
    return vendidos.filter(
      (item) =>
        item.codigo.toLowerCase().includes(termo) ||
        item.compradorNome.toLowerCase().includes(termo) ||
        item.modeloNome.toLowerCase().includes(termo),
    )
  }, [vendidos, termo])

  const modelosFiltrados = useMemo(() => {
    if (!termo) return modelos
    return modelos.filter((item) => item.nome.toLowerCase().includes(termo))
  }, [modelos, termo])

  const validadePreview = Math.min(730, Math.max(1, Math.round(Number(validadeModelo) || 60)))

  const modeloVenda = useMemo(
    () => modelosAVenda.find((item) => item.id === modeloVendaId) ?? modelosAVenda[0] ?? null,
    [modelosAVenda, modeloVendaId],
  )

  const clientesFiltrados = useMemo(() => {
    const termoCliente = buscaCliente.trim().toLowerCase()
    if (!termoCliente) return []
    return clientesAgenda
      .filter(
        (item) =>
          item.nome.toLowerCase().includes(termoCliente) ||
          item.telefone.replace(/\D/g, '').includes(termoCliente.replace(/\D/g, '')),
      )
      .slice(0, 6)
  }, [clientesAgenda, buscaCliente])

  const validoAteVenda = modeloVenda
    ? formatarDataCurta(somarDiasIso(modeloVenda.validadeDias))
    : ''

  const modeloDoDetalhe = useMemo(() => {
    if (!voucherDetalhe) return null
    return modelos.find((item) => item.id === voucherDetalhe.modeloId) ?? null
  }, [voucherDetalhe, modelos])

  const servicosDoDetalhe = useMemo(() => {
    if (!modeloDoDetalhe) return []
    return servicosAtivos.filter((item) => modeloDoDetalhe.servicoIds.includes(item.id))
  }, [modeloDoDetalhe, servicosAtivos])

  if (voucherDetalhe) {
    const item = voucherDetalhe
    return (
      <div className="flex flex-col gap-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2">
            <button
              type="button"
              aria-label="Voltar para vouchers"
              onClick={() => {
                setVoucherDetalhe(null)
                setAvisoAcao('')
                setAba('vouchers')
              }}
              className="mt-1 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                Voucher para {item.paraCartao || item.compradorNome}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.modeloNome} · {item.codigo}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Mais opções"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </header>

        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => compartilharVoucher(item)}>
            <Share2 className="h-4 w-4" />
            Compartilhar
          </Button>
          <Button type="button" variant="outline" onClick={() => salvarImagemVoucher(item)}>
            <Download className="h-4 w-4" />
            Salvar imagem
          </Button>
          <Button type="button" variant="outline" onClick={() => copiarCodigoVoucher(item.codigo)}>
            <Copy className="h-4 w-4" />
            Copiar código
          </Button>
        </div>

        {avisoAcao ? (
          <p role="status" className="text-sm text-emerald-700">
            {avisoAcao}
          </p>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[minmax(16rem,0.9fr)_minmax(0,1.1fr)]">
          <PreviaCartaoVoucher
            nomeNegocio={nomeBarbearia}
            tituloCartao={modeloDoDetalhe?.tituloCartao || 'Vale-presente'}
            linhaCartao={modeloDoDetalhe?.linhaCartao || item.modeloNome}
            validadeDias={modeloDoDetalhe?.validadeDias ?? 60}
            telefoneContato={telefoneContato}
            linkPublico={linkPublico}
            tema={modeloDoDetalhe?.temaCartao ?? 'noir'}
            paraNome={item.paraCartao}
            deNome={item.deCartao}
            mensagem={item.mensagem}
            codigo={item.codigo}
            validoAteIso={item.validoAte}
            mostrarRotulo={false}
            className="bg-transparent p-0 border-0"
          />

          <div className="flex flex-col gap-4">
            <section className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-brand-gold" aria-hidden="true" />
                <h3 className="font-heading text-sm font-semibold text-foreground">
                  Dados do voucher
                </h3>
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-muted-foreground">Voucher:</dt>
                  <dd className="font-medium text-foreground">{item.modeloNome}</dd>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-muted-foreground">Serviços:</dt>
                  <dd className="font-medium text-foreground">
                    {servicosDoDetalhe.length > 0
                      ? servicosDoDetalhe.map((servico) => servico.nome).join(' · ')
                      : modeloDoDetalhe?.tipo === 'valor'
                        ? 'Valor livre'
                        : '—'}
                  </dd>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-muted-foreground">Código:</dt>
                  <dd className="font-mono font-semibold text-foreground">{item.codigo}</dd>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-muted-foreground">Status:</dt>
                  <dd className="font-medium capitalize text-foreground">{item.status}</dd>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-muted-foreground">Saldo:</dt>
                  <dd className="font-medium text-foreground">
                    {formatarPreco((item.saldoCentavos ?? 0) / 100)}
                    {item.usadoEm
                      ? ` · usado em ${formatarDataHoraVenda(item.usadoEm)}`
                      : ''}
                  </dd>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-muted-foreground">Comprador:</dt>
                  <dd className="font-medium text-brand-gold">{item.compradorNome}</dd>
                </div>
                {item.mensagem ? (
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-muted-foreground">Mensagem:</dt>
                    <dd className="font-medium text-foreground">{item.mensagem}</dd>
                  </div>
                ) : null}
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-muted-foreground">Venda:</dt>
                  <dd className="font-medium text-foreground">
                    {formatarDataHoraVenda(item.vendidoEm)} ·{' '}
                    {formatarPreco((item.valorPagoCentavos ?? item.precoCentavos) / 100)} em{' '}
                    {rotuloFormaPagamento(item.formaPagamento ?? 'credito')}
                  </dd>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-muted-foreground">Quem vendeu:</dt>
                  <dd className="font-medium text-foreground">
                    {item.vendedorNome || '—'}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-brand-gold" aria-hidden="true" />
                <h3 className="font-heading text-sm font-semibold text-foreground">Histórico</h3>
              </div>
              <p className="mt-3 text-sm text-foreground">
                Vendido:{' '}
                {formatarPreco((item.valorPagoCentavos ?? item.precoCentavos) / 100)} em{' '}
                {rotuloFormaPagamento(item.formaPagamento ?? 'credito')}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatarDataHoraVenda(item.vendidoEm)}
                {item.vendedorNome ? ` · ${item.vendedorNome}` : ''}
              </p>
            </section>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Vouchers
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Vale-presente com código: venda no balcão, envie o cartão e use na agenda ou ao fechar
              a conta.
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" onClick={abrirVenda}>
          <Plus className="h-4 w-4" />
          Vender voucher
        </Button>
      </header>

      <div className="flex flex-col gap-3">
        <div
          role="tablist"
          aria-label="Seções de vouchers"
          className="inline-flex w-fit rounded-full border border-border bg-card p-1"
        >
          {(
            [
              { id: 'vouchers', rotulo: 'Vouchers' },
              { id: 'modelos', rotulo: 'Modelos' },
            ] as const
          ).map((item) => {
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
                  'rounded-full px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selecionada
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {item.rotulo}
              </button>
            )
          })}
        </div>

        {aba === 'vouchers' ? (
          <label className="relative block">
            <span className="sr-only">Buscar por código ou nome</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Buscar por código ou nome"
              className={cn(classeCampo, 'pl-9')}
            />
          </label>
        ) : null}
      </div>

      {aba === 'vouchers' ? (
        <section
          id={`${baseId}-painel-vouchers`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-vouchers`}
        >
          {vendidosFiltrados.length === 0 ? (
            <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle px-4 py-10 text-center">
              <span className="inline-flex size-14 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
                <Ticket className="h-7 w-7" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-heading text-lg font-bold text-foreground">
                Nenhum voucher vendido ainda.
              </h3>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Crie o modelo do voucher: serviços ou um valor, o preço e a validade. Depois é só
                vender no balcão.
              </p>
              <Button type="button" className="mt-5" onClick={() => abrirModelo()}>
                Criar modelo
              </Button>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {vendidosFiltrados.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setVoucherDetalhe(item)
                      setAvisoAcao('')
                    }}
                    className="flex w-full flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-4 text-left transition hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-foreground">{item.codigo}</p>
                      <p className="mt-1 text-sm text-foreground">
                        {item.paraCartao
                          ? `Para ${item.paraCartao}${item.deCartao ? ` · de ${item.deCartao}` : ''}`
                          : item.compradorNome}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {item.modeloNome} ·{' '}
                        {formatarPreco((item.valorPagoCentavos ?? item.precoCentavos) / 100)} ·
                        válido até {formatarDataCurta(item.validoAte)}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-700 uppercase">
                      {item.status}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section
          id={`${baseId}-painel-modelos`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-modelos`}
          className="flex flex-col gap-5"
        >
          {modelosFiltrados.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {modelosFiltrados.map((item) => (
                <li key={item.id} className="rounded-xl border border-border bg-card p-4">
                  <h3 className="font-heading text-base font-semibold text-foreground">
                    {item.nome}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.tituloCartao} · {item.linhaCartao || 'Sem linha no cartão'}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Valor {formatarPreco(item.valorCentavos / 100)} · venda{' '}
                    {formatarPreco(item.precoCentavos / 100)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Validade de {item.validadeDias} dias
                  </p>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-xl text-sm text-muted-foreground">
              O modelo define o que o voucher cobre (serviços ou um valor), o preço e a validade.
              Cada venda usa um modelo.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => abrirModelo()}>
              Começar do zero
            </Button>
          </div>

          <article className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold">
                <Ticket className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-heading text-sm font-semibold text-foreground">
                  Voucher de valor
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Quem recebe ganha um valor, como R$ 200, e escolhe o serviço ou produto no dia.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                abrirModelo({
                  nome: 'Voucher de valor',
                  valor: 200,
                  preco: 200,
                  tipo: 'valor',
                  origemSugestao: 'Voucher de valor',
                  linhaCartao: 'Escolha o serviço no dia.',
                })
              }
            >
              <Plus className="h-4 w-4" />
              Criar voucher de valor
            </Button>
          </article>

          <div className="flex flex-col gap-4">
            <h3 className="font-heading text-base font-semibold text-foreground">
              Comece de uma sugestão
            </h3>

            {sugestoesCasa.length > 0 ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-muted-foreground">Feitos para a sua casa</p>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {sugestoesCasa.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col rounded-xl border border-border bg-card p-4"
                    >
                      <h4 className="font-heading text-sm font-semibold text-foreground">
                        {item.nome}
                      </h4>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-brand-gold/15 px-2 py-0.5 text-[10px] font-semibold text-brand-gold">
                          Combo do catálogo da casa
                        </span>
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          Pouco histórico
                        </span>
                      </div>
                      <p className="mt-3 font-heading text-base font-bold text-foreground">
                        {formatarPreco(item.preco)}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          abrirModelo({
                            nome: item.nome,
                            valor: item.preco,
                            preco: item.preco,
                            servicoIds: [item.id],
                            tipo: 'servicos',
                            origemSugestao: item.nome,
                            poucoHistorico: true,
                          })
                        }
                        className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Usar este
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-muted-foreground">Ideias para barbearia</p>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {IDEIAS_BARBEARIA.map((item) => (
                  <li
                    key={item.nome}
                    className="flex flex-col rounded-xl border border-border bg-card p-4"
                  >
                    <h4 className="font-heading text-sm font-semibold text-foreground">
                      {item.nome}
                    </h4>
                    {item.detalhe ? (
                      <p className="mt-1 text-xs text-muted-foreground">{item.detalhe}</p>
                    ) : null}
                    <p className="mt-3 font-heading text-base font-bold text-foreground">
                      {formatarPreco(item.preco)}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        abrirModelo({
                          nome: item.nome,
                          valor: item.preco,
                          preco: item.preco,
                          servicoIds: encontrarServicosPorBusca(item.busca),
                          tipo: 'servicos',
                          origemSugestao: item.nome,
                          poucoHistorico: true,
                        })
                      }
                      className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Usar este
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {dialogo === 'modelo' ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-dialog-titulo`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setDialogo(null)
          }}
        >
          <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl">
            <div className="overflow-y-auto p-4 sm:p-5">
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.8fr)]">
                <div className="min-w-0">
                  <h3
                    id={`${baseId}-dialog-titulo`}
                    className="font-heading text-xl font-bold text-foreground"
                  >
                    Novo modelo de voucher
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {origemSugestao
                      ? `A partir da sugestão "${origemSugestao}". Mude o que quiser: nada é salvo até você clicar em Salvar.`
                      : 'Mude o que quiser: nada é salvo até você clicar em Salvar.'}
                  </p>

                  {poucoHistorico ? (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <p>
                        <span className="font-semibold">Confira antes de salvar.</span> Esta unidade
                        tem pouco histórico; o modelo segue um padrão de barbearia.
                      </p>
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-col gap-3">
                    <div>
                      <label htmlFor={`${baseId}-nome`} className="text-sm font-medium">
                        Nome do modelo
                      </label>
                      <input
                        id={`${baseId}-nome`}
                        className={cn(classeCampo, 'mt-1')}
                        value={nomeModelo}
                        onChange={(event) => setNomeModelo(event.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-titulo`} className="text-sm font-medium">
                        Título do cartão
                      </label>
                      <input
                        id={`${baseId}-titulo`}
                        className={cn(classeCampo, 'mt-1')}
                        value={tituloCartao}
                        onChange={(event) => setTituloCartao(event.target.value)}
                        placeholder="Vale-presente"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-linha`} className="text-sm font-medium">
                        Linha do cartão
                      </label>
                      <input
                        id={`${baseId}-linha`}
                        className={cn(classeCampo, 'mt-1')}
                        value={linhaCartao}
                        onChange={(event) => setLinhaCartao(event.target.value)}
                      />
                    </div>

                    <div className="rounded-xl border border-border p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">Serviços</p>
                        <div className="inline-flex rounded-full border border-border p-0.5">
                          <button
                            type="button"
                            onClick={() => setTipoModelo('servicos')}
                            className={cn(
                              'rounded-full px-2.5 py-1 text-xs font-semibold',
                              tipoModelo === 'servicos'
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground',
                            )}
                          >
                            Serviços
                          </button>
                          <button
                            type="button"
                            onClick={() => setTipoModelo('valor')}
                            className={cn(
                              'rounded-full px-2.5 py-1 text-xs font-semibold',
                              tipoModelo === 'valor'
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground',
                            )}
                          >
                            Valor livre
                          </button>
                        </div>
                      </div>

                      {tipoModelo === 'servicos' ? (
                        <>
                          {servicosAtivos.length === 0 ? (
                            <p className="mt-3 text-sm text-muted-foreground">
                              Cadastre serviços no painel para vincular ao voucher.
                            </p>
                          ) : (
                            <ul className="mt-3 flex flex-col gap-2">
                              {servicosAtivos.map((item) => {
                                const marcado = servicoIds.includes(item.id)
                                return (
                                  <li key={item.id}>
                                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 hover:bg-surface-subtle">
                                      <span className="inline-flex items-center gap-2 text-sm text-foreground">
                                        <input
                                          type="checkbox"
                                          checked={marcado}
                                          onChange={() => alternarServico(item.id)}
                                          className="size-4 rounded border-border"
                                        />
                                        {item.nome}
                                      </span>
                                      <span className="text-sm text-muted-foreground">
                                        {formatarPreco(item.preco)}
                                      </span>
                                    </label>
                                  </li>
                                )
                              })}
                            </ul>
                          )}
                          <p className="mt-2 text-xs text-muted-foreground">
                            Soma na tabela: {formatarPreco(somaServicos)}
                          </p>
                        </>
                      ) : (
                        <p className="mt-3 text-sm text-muted-foreground">
                          O cliente escolhe o serviço no dia, até o valor do voucher.
                        </p>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`${baseId}-preco`} className="text-sm font-medium">
                          Preço do voucher
                        </label>
                        <input
                          id={`${baseId}-preco`}
                          className={cn(classeCampo, 'mt-1')}
                          inputMode="decimal"
                          value={precoModelo}
                          onChange={(event) => setPrecoModelo(event.target.value)}
                          placeholder="70,00"
                        />
                      </div>
                      <div>
                        <label htmlFor={`${baseId}-validade`} className="text-sm font-medium">
                          Validade (dias)
                        </label>
                        <input
                          id={`${baseId}-validade`}
                          className={cn(classeCampo, 'mt-1')}
                          inputMode="numeric"
                          value={validadeModelo}
                          onChange={(event) => setValidadeModelo(event.target.value)}
                        />
                        <p className="mt-1 text-xs text-muted-foreground">De 1 a 730 dias.</p>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`${baseId}-comissao`} className="text-sm font-medium">
                          Comissão de quem vende
                        </label>
                        <select
                          id={`${baseId}-comissao`}
                          className={cn(classeCampo, 'mt-1')}
                          value={comissaoTipo}
                          onChange={(event) =>
                            setComissaoTipo(event.target.value as ComissaoVendaVoucher)
                          }
                        >
                          <option value="sem">Sem comissão</option>
                          <option value="percentual">Percentual sobre a venda</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`${baseId}-percentual`} className="text-sm font-medium">
                          Percentual da comissão
                        </label>
                        <input
                          id={`${baseId}-percentual`}
                          className={cn(classeCampo, 'mt-1')}
                          inputMode="decimal"
                          disabled={comissaoTipo !== 'percentual'}
                          value={comissaoPercentual}
                          onChange={(event) => setComissaoPercentual(event.target.value)}
                          placeholder="Ex.: 10"
                        />
                      </div>
                    </div>

                    <fieldset>
                      <legend className="text-sm font-medium text-foreground">Tema do cartão</legend>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {(
                          [
                            {
                              id: 'marfim',
                              titulo: 'Marfim',
                              descricao: 'Papel claro, com o logo e a cor do negócio.',
                            },
                            {
                              id: 'noir',
                              titulo: 'Noir',
                              descricao: 'Preto e dourado, com o logo do negócio.',
                            },
                          ] as const
                        ).map((tema) => {
                          const selecionado = temaCartao === tema.id
                          return (
                            <button
                              key={tema.id}
                              type="button"
                              aria-pressed={selecionado}
                              onClick={() => setTemaCartao(tema.id)}
                              className={cn(
                                'flex items-start gap-3 rounded-xl border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                selecionado
                                  ? 'border-brand-gold bg-brand-gold/5'
                                  : 'border-border bg-surface-subtle hover:bg-muted',
                              )}
                            >
                              <span
                                className={cn(
                                  'mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border',
                                  selecionado
                                    ? 'border-brand-gold bg-brand-gold text-primary-foreground'
                                    : 'border-border bg-card',
                                )}
                                aria-hidden="true"
                              >
                                {selecionado ? <Check className="h-3 w-3" /> : null}
                              </span>
                              <span>
                                <span className="block text-sm font-semibold text-foreground">
                                  {tema.titulo}
                                </span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {tema.descricao}
                                </span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </fieldset>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          Disponível para venda
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Modelo desligado some da venda. Os vouchers já vendidos continuam
                          valendo.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={disponivelVenda}
                        aria-label="Disponível para venda"
                        onClick={() => setDisponivelVenda((atual) => !atual)}
                        className={cn(
                          'relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          disponivelVenda ? 'bg-brand-gold' : 'bg-muted',
                        )}
                      >
                        <span
                          className={cn(
                            'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
                            disponivelVenda && 'translate-x-5',
                          )}
                        />
                      </button>
                    </div>

                    {aviso ? (
                      <p role="alert" className="text-sm text-destructive">
                        {aviso}
                      </p>
                    ) : null}
                  </div>
                </div>

                <PreviaCartaoVoucher
                  nomeNegocio={nomeBarbearia}
                  tituloCartao={tituloCartao}
                  linhaCartao={linhaCartao}
                  validadeDias={validadePreview}
                  telefoneContato={telefoneContato}
                  linkPublico={linkPublico}
                  tema={temaCartao}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border px-4 py-3 sm:px-5">
              <Button type="button" variant="outline" onClick={() => setDialogo(null)}>
                Cancelar
              </Button>
              <Button type="button" onClick={salvarModelo}>
                Salvar
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {dialogo === 'vender' && modeloVenda ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-vender-titulo`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setDialogo(null)
          }}
        >
          <div className="relative flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
              <div>
                <h3
                  id={`${baseId}-vender-titulo`}
                  className="font-heading text-xl font-bold text-foreground"
                >
                  Vender voucher
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  O cartão se atualiza enquanto você escreve.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setDialogo(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-5">
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(16rem,0.85fr)]">
                <div className="flex min-w-0 flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3">
                    <div className="min-w-0">
                      <label htmlFor={`${baseId}-modelo`} className="sr-only">
                        Modelo do voucher
                      </label>
                      <select
                        id={`${baseId}-modelo`}
                        className={cn(classeCampo, 'h-9 w-full min-w-[12rem] max-w-full bg-card')}
                        value={modeloVenda.id}
                        onChange={(event) => {
                          const id = event.target.value
                          setModeloVendaId(id)
                          const escolhido = modelosAVenda.find((item) => item.id === id)
                          if (escolhido) setValorPago(String(escolhido.precoCentavos / 100))
                        }}
                      >
                        {modelosAVenda.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.nome}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {modeloVenda.tipo === 'servicos'
                          ? `${Math.max(1, modeloVenda.servicoIds.length)} ${
                              modeloVenda.servicoIds.length === 1 ? 'serviço' : 'serviços'
                            }`
                          : 'Valor livre'}{' '}
                        · vale {modeloVenda.validadeDias} dias
                      </p>
                    </div>
                    <p className="font-heading text-lg font-bold text-foreground">
                      {formatarPreco(modeloVenda.precoCentavos / 100)}
                    </p>
                  </div>

                  <section className="rounded-xl border border-border p-4">
                    <div className="flex items-start gap-2">
                      <UserRound className="mt-0.5 h-4 w-4 text-brand-gold" aria-hidden="true" />
                      <div>
                        <h4 className="text-sm font-semibold text-foreground">Quem compra</h4>
                        <p className="text-xs text-muted-foreground">
                          Cliente da venda e remetente do cartão.
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-col gap-2">
                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={buscaCliente}
                          onChange={(event) => {
                            setBuscaCliente(event.target.value)
                            setSugestoesClienteAbertas(true)
                          }}
                          onFocus={() => {
                            if (buscaCliente.trim()) setSugestoesClienteAbertas(true)
                          }}
                          onBlur={() => {
                            window.setTimeout(() => setSugestoesClienteAbertas(false), 120)
                          }}
                          placeholder="Buscar cliente por nome ou telefone"
                          className={cn(classeCampo, 'pl-9')}
                          aria-label="Buscar cliente por nome ou telefone"
                          aria-expanded={sugestoesClienteAbertas && clientesFiltrados.length > 0}
                          aria-controls={`${baseId}-sugestoes-cliente`}
                        />
                      </div>

                      {sugestoesClienteAbertas && clientesFiltrados.length > 0 ? (
                        <ul
                          id={`${baseId}-sugestoes-cliente`}
                          role="listbox"
                          className="max-h-40 w-full overflow-auto rounded-lg border border-border bg-card shadow-sm"
                        >
                          {clientesFiltrados.map((cliente) => (
                            <li key={`${cliente.telefone}-${cliente.nome}`} role="option">
                              <button
                                type="button"
                                className="flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-muted"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => {
                                  setCompradorNome(cliente.nome)
                                  setDeCartao(cliente.nome.slice(0, 40))
                                  setBuscaCliente(
                                    `${cliente.nome} · ${formatarTelefone(cliente.telefone)}`,
                                  )
                                  setSugestoesClienteAbertas(false)
                                }}
                              >
                                <span className="font-medium text-foreground">{cliente.nome}</span>
                                <span className="text-xs text-muted-foreground">
                                  {formatarTelefone(cliente.telefone)}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    <div className="mt-3">
                      <label htmlFor={`${baseId}-de`} className="text-sm font-medium">
                        De (no cartão)
                      </label>
                      <input
                        id={`${baseId}-de`}
                        className={cn(classeCampo, 'mt-1')}
                        maxLength={40}
                        value={deCartao}
                        onChange={(event) => setDeCartao(event.target.value.slice(0, 40))}
                        placeholder="Quem dá"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        Pode trocar: &quot;Família Fernandes&quot;, &quot;Equipe da loja&quot;. Até 40
                        caracteres.
                      </p>
                    </div>
                  </section>

                  <section className="rounded-xl border border-border p-4">
                    <div className="flex items-start gap-2">
                      <Gift className="mt-0.5 h-4 w-4 text-brand-gold" aria-hidden="true" />
                      <div>
                        <h4 className="text-sm font-semibold text-foreground">Quem recebe</h4>
                        <p className="text-xs text-muted-foreground">
                          Destinatário e mensagem do cartão.
                        </p>
                      </div>
                    </div>

                    <div className="mt-3">
                      <label htmlFor={`${baseId}-para`} className="text-sm font-medium">
                        Para (no cartão)
                      </label>
                      <input
                        id={`${baseId}-para`}
                        className={cn(classeCampo, 'mt-1')}
                        maxLength={40}
                        value={paraCartao}
                        onChange={(event) => setParaCartao(event.target.value.slice(0, 40))}
                        placeholder="Quem recebe"
                      />
                    </div>

                    <div className="mt-3">
                      <label htmlFor={`${baseId}-mensagem`} className="text-sm font-medium">
                        Mensagem (opcional)
                      </label>
                      <textarea
                        id={`${baseId}-mensagem`}
                        rows={3}
                        maxLength={80}
                        className={cn(classeCampo, 'mt-1 resize-none')}
                        value={mensagemCartao}
                        onChange={(event) => setMensagemCartao(event.target.value.slice(0, 80))}
                        placeholder="Uma mensagem curta para o cartão"
                      />
                      <p className="mt-1 text-right text-xs text-muted-foreground">
                        {mensagemCartao.length}/80
                      </p>
                    </div>
                  </section>

                  <section className="rounded-xl border border-border p-4">
                    <div className="flex items-start gap-2">
                      <CreditCard className="mt-0.5 h-4 w-4 text-brand-gold" aria-hidden="true" />
                      <div>
                        <h4 className="text-sm font-semibold text-foreground">Pagamento</h4>
                        <p className="text-xs text-muted-foreground">
                          O dinheiro entra no caixa de hoje.
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`${baseId}-valor-pago`} className="text-sm font-medium">
                          Valor pago
                        </label>
                        <input
                          id={`${baseId}-valor-pago`}
                          className={cn(classeCampo, 'mt-1')}
                          inputMode="decimal"
                          value={valorPago}
                          onChange={(event) => setValorPago(event.target.value)}
                        />
                        <p className="mt-1 text-xs text-muted-foreground">Preço do modelo.</p>
                      </div>
                      <div>
                        <label htmlFor={`${baseId}-forma`} className="text-sm font-medium">
                          Forma de pagamento
                        </label>
                        <select
                          id={`${baseId}-forma`}
                          className={cn(classeCampo, 'mt-1')}
                          value={formaPagamento}
                          onChange={(event) =>
                            setFormaPagamento(event.target.value as FormaPagamentoVoucher)
                          }
                        >
                          <option value="credito">Crédito</option>
                          <option value="debito">Débito</option>
                          <option value="pix">Pix</option>
                          <option value="dinheiro">Dinheiro</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`${baseId}-vendedor`} className="text-sm font-medium">
                          Quem vendeu
                        </label>
                        <select
                          id={`${baseId}-vendedor`}
                          className={cn(classeCampo, 'mt-1')}
                          value={vendedorId}
                          onChange={(event) => setVendedorId(event.target.value)}
                        >
                          <option value="voce">
                            {nomeUsuario.trim() ? `${nomeUsuario} (você)` : 'Você'}
                          </option>
                          {profissionaisAtivos.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.nome}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Recebe a comissão desta venda.
                        </p>
                      </div>
                      <div>
                        <label htmlFor={`${baseId}-comissao-venda`} className="text-sm font-medium">
                          Comissão
                        </label>
                        <input
                          id={`${baseId}-comissao-venda`}
                          className={cn(classeCampo, 'mt-1')}
                          readOnly
                          value={
                            modeloVenda.comissaoTipo === 'percentual'
                              ? `${modeloVenda.comissaoPercentual}%`
                              : 'Sem comissão neste modelo'
                          }
                        />
                      </div>
                    </div>
                  </section>

                  {aviso ? (
                    <p role="alert" className="text-sm text-destructive">
                      {aviso}
                    </p>
                  ) : null}
                </div>

                <PreviaCartaoVoucher
                  nomeNegocio={nomeBarbearia}
                  tituloCartao={modeloVenda.tituloCartao}
                  linhaCartao={modeloVenda.linhaCartao}
                  validadeDias={modeloVenda.validadeDias}
                  telefoneContato={telefoneContato}
                  linkPublico={linkPublico}
                  tema={modeloVenda.temaCartao}
                  paraNome={paraCartao}
                  deNome={deCartao}
                  mensagem={mensagemCartao}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
              <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
                Vale até {validoAteVenda} · uso único
              </p>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogo(null)}>
                  Cancelar
                </Button>
                <Button type="button" onClick={pedirConfirmacaoVenda}>
                  <Wallet className="h-4 w-4" />
                  Registrar venda
                </Button>
              </div>
            </div>

            {confirmandoVenda ? (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 p-4">
                <div
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby={`${baseId}-confirmar-venda`}
                  className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl"
                >
                  <h4
                    id={`${baseId}-confirmar-venda`}
                    className="font-heading text-lg font-bold text-foreground"
                  >
                    Registrar a venda?
                  </h4>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Confira antes: o dinheiro entra no caixa agora.
                  </p>

                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-muted-foreground">Voucher:</dt>
                      <dd className="font-medium text-foreground">{modeloVenda.nome}</dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-muted-foreground">Cartão:</dt>
                      <dd className="font-medium text-foreground">
                        De {deCartao.trim()} para {paraCartao.trim()}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-muted-foreground">Comprador:</dt>
                      <dd className="font-medium text-foreground">
                        {compradorNome.trim() || deCartao.trim() || 'Cliente balcão'}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-muted-foreground">Pagamento:</dt>
                      <dd className="font-semibold text-foreground">
                        {formatarPreco(Number(valorPago.replace(',', '.')) || 0)} em{' '}
                        {rotuloFormaPagamento(formaPagamento)}, no caixa de hoje
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-muted-foreground">Quem vendeu:</dt>
                      <dd className="font-medium text-foreground">{nomeVendedorAtual()}</dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-muted-foreground">Validade:</dt>
                      <dd className="font-medium text-foreground">
                        até {validoAteVenda}, uso único, tudo na mesma visita
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmandoVenda(false)}
                    >
                      Voltar
                    </Button>
                    <Button type="button" onClick={registrarVenda}>
                      Registrar venda
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
