'use client'

import { ChevronRight, FileDown, FileText, Info, QrCode, Send, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import {
  enviarPixComissaoAsaasAdmin,
  listarChavesPixEquipeAdmin,
  obterStatusPixAsaasAdmin,
  salvarChavePixProfissionalAdmin,
} from '@/app/acoes'
import type { AbaGestaoFinanceiro } from '@/components/painel/casca-admin'
import { FinanceiroAbasRapidas } from '@/components/painel/financeiro-abas-rapidas'
import { QrCodePix } from '@/components/qrcode-pix'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import type { AgendamentoDetalhado } from '@/models/tipos'
import {
  EVENTO_ACERTO_EQUIPE,
  criarValeEquipe,
  marcarRepasseProfissional,
  montarResumosAcerto,
  simularValoresFicticiosAcerto,
  type ResumoProfissionalAcerto,
} from '@/utils/acerto-equipe'
import { lerRegrasComissaoCaixa } from '@/utils/caixa-fluxo'
import { baixarPdfHtml, celulaPdf } from '@/utils/exportar-pdf'
import { dataLocal, dataParaDate, formatarPreco } from '@/utils/tempo'

type PeriodoAcerto = 'esta-semana' | 'semana-passada' | 'este-mes'

function somarDias(dataIso: string, dias: number): string {
  const data = dataParaDate(dataIso)
  data.setDate(data.getDate() + dias)
  return dataLocal(data)
}

function inicioSemana(dataIso: string): string {
  const data = dataParaDate(dataIso)
  const diaSemana = data.getDay()
  const deslocamento = diaSemana === 0 ? -6 : 1 - diaSemana
  data.setDate(data.getDate() + deslocamento)
  return dataLocal(data)
}

function inicioMes(dataIso: string): string {
  const data = dataParaDate(dataIso)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-01`
}

function fimMes(dataIso: string): string {
  const data = dataParaDate(dataIso)
  const ultimo = new Date(data.getFullYear(), data.getMonth() + 1, 0)
  return dataLocal(ultimo)
}

function faixaDoPeriodo(periodo: PeriodoAcerto, hoje = dataLocal()): { inicio: string; fim: string } {
  if (periodo === 'este-mes') {
    return { inicio: inicioMes(hoje), fim: fimMes(hoje) }
  }
  if (periodo === 'semana-passada') {
    const inicio = somarDias(inicioSemana(hoje), -7)
    return { inicio, fim: somarDias(inicio, 6) }
  }
  const inicio = inicioSemana(hoje)
  return { inicio, fim: somarDias(inicio, 6) }
}

function formatarMesCurto(dataIso: string): string {
  return dataParaDate(dataIso)
    .toLocaleDateString('pt-BR', { month: 'short' })
    .replace('.', '')
}

function formatarFaixaCabecalho(inicio: string, fim: string): string {
  const a = dataParaDate(inicio)
  const b = dataParaDate(fim)
  return `${a.getDate()} ${formatarMesCurto(inicio)}. ${a.getFullYear()} - ${b.getDate()} ${formatarMesCurto(fim)}. ${b.getFullYear()}`
}

function formatarFaixaTotal(inicio: string, fim: string): string {
  const a = dataParaDate(inicio)
  const b = dataParaDate(fim)
  return `${a.getDate()} de ${formatarMesCurto(inicio)}. a ${b.getDate()} de ${formatarMesCurto(fim)}. de ${b.getFullYear()}`
}

export function AcertoEquipe({
  agenda,
  barbeariaId,
  barbeariaSlug,
  onAba,
}: {
  agenda: AgendamentoDetalhado[]
  barbeariaId: string
  barbeariaSlug?: string
  onAba?: (aba: AbaGestaoFinanceiro) => void
}) {
  const hoje = dataLocal()
  const [periodo, setPeriodo] = useState<PeriodoAcerto>('esta-semana')
  const [profissionalId, setProfissionalId] = useState('todos')
  const [aviso, setAviso] = useState('')
  const [mostrarPagamentos, setMostrarPagamentos] = useState(false)
  const [valeAberto, setValeAberto] = useState(false)
  const [valeProfissionalId, setValeProfissionalId] = useState('')
  const [chavesPix, setChavesPix] = useState<Record<string, string>>({})
  const [pixProfissional, setPixProfissional] = useState<ResumoProfissionalAcerto | null>(null)
  const [chavePixRascunho, setChavePixRascunho] = useState('')
  const [salvandoPix, setSalvandoPix] = useState(false)
  const [enviandoPixAsaas, setEnviandoPixAsaas] = useState(false)
  const [asaasStatus, setAsaasStatus] = useState<{
    configurado: boolean
    ambiente: 'sandbox' | 'production'
  }>({ configurado: false, ambiente: 'sandbox' })
  const [erroPix, setErroPix] = useState('')

  useEffect(() => {
    let ativo = true
    void Promise.all([
      listarChavesPixEquipeAdmin(barbeariaSlug),
      obterStatusPixAsaasAdmin(barbeariaSlug),
    ]).then(([resChaves, resAsaas]) => {
      if (!ativo) return
      if (resChaves.ok) setChavesPix(resChaves.valor)
      if (resAsaas.ok) setAsaasStatus(resAsaas.valor)
    })
    return () => {
      ativo = false
    }
  }, [barbeariaSlug])

  function abrirModalPix(item: ResumoProfissionalAcerto) {
    setPixProfissional(item)
    setChavePixRascunho(chavesPix[item.id] ?? '')
    setErroPix('')
  }

  async function salvarChavePixAtual() {
    if (!pixProfissional) return
    setSalvandoPix(true)
    setErroPix('')
    const res = await salvarChavePixProfissionalAdmin(
      pixProfissional.id,
      chavePixRascunho,
      barbeariaSlug,
    )
    setSalvandoPix(false)
    if (!res.ok) {
      setErroPix(res.mensagem)
      return
    }
    setChavesPix((atual) => {
      const proximo = { ...atual }
      if (res.valor.chavePix) proximo[pixProfissional.id] = res.valor.chavePix
      else delete proximo[pixProfissional.id]
      return proximo
    })
    setAviso(
      res.valor.chavePix
        ? `Chave Pix salva para ${pixProfissional.nome}.`
        : `Chave Pix removida de ${pixProfissional.nome}.`,
    )
  }

  async function dispararPixAutomaticoAsaas() {
    if (!pixProfissional) return
    const chave = chavesPix[pixProfissional.id]?.trim()
    if (!chave) {
      setErroPix('Salve a chave Pix do profissional antes de enviar.')
      return
    }
    setEnviandoPixAsaas(true)
    setErroPix('')
    const res = await enviarPixComissaoAsaasAdmin(
      {
        profissionalId: pixProfissional.id,
        profissionalNome: pixProfissional.nome,
        chavePix: chave,
        valor: pixProfissional.aPagar,
        periodoInicio: inicio,
        periodoFim: fim,
      },
      barbeariaSlug,
    )
    setEnviandoPixAsaas(false)
    if (!res.ok) {
      setErroPix(res.mensagem)
      return
    }
    quitarRepasse(pixProfissional)
    setAviso(
      `Pix automático enviado via Asaas (${asaasStatus.ambiente}) para ${pixProfissional.nome} · status: ${res.valor.status}.`,
    )
    setPixProfissional(null)
  }
  const [valeValor, setValeValor] = useState('50')
  const [tick, setTick] = useState(0)

  const { inicio, fim } = useMemo(() => faixaDoPeriodo(periodo, hoje), [periodo, hoje])

  useEffect(() => {
    function sincronizar(event: Event) {
      const detalhe = (event as CustomEvent<{ barbeariaId?: string }>).detail
      if (detalhe?.barbeariaId && detalhe.barbeariaId !== barbeariaId) return
      setTick((n) => n + 1)
    }
    window.addEventListener(EVENTO_ACERTO_EQUIPE, sincronizar)
    return () => window.removeEventListener(EVENTO_ACERTO_EQUIPE, sincronizar)
  }, [barbeariaId])

  const regras = useMemo(() => {
    void tick
    return lerRegrasComissaoCaixa(barbeariaId)
  }, [barbeariaId, tick])

  const resumos = useMemo(() => {
    void tick
    return montarResumosAcerto({
      barbeariaId,
      agenda,
      inicio,
      fim,
      profissionalId,
    })
  }, [agenda, barbeariaId, fim, inicio, profissionalId, tick])

  const concluidosPeriodo = useMemo(
    () =>
      agenda.filter(
        (item) => item.status === 'Concluído' && item.data >= inicio && item.data <= fim,
      ),
    [agenda, inicio, fim],
  )

  const profissionaisOpcoes = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const item of concluidosPeriodo) {
      if (item.profissionalId) mapa.set(item.profissionalId, item.profissionalNome)
    }
    for (const item of resumos) mapa.set(item.id, item.nome)
    return Array.from(mapa.entries())
      .map(([id, nome]) => ({ id, nome }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [concluidosPeriodo, resumos])

  const totalComissoes = resumos.reduce((soma, item) => soma + item.comissao, 0)
  const totalGorjetas = resumos.reduce((soma, item) => soma + item.gorjetas, 0)
  const totalBonus = resumos.reduce((soma, item) => soma + item.bonus, 0)
  const totalVales = resumos.reduce((soma, item) => soma + item.vales, 0)
  const totalRepasses = resumos.reduce((soma, item) => soma + item.repasses, 0)
  const totalAPagar = resumos.reduce((soma, item) => soma + item.aPagar, 0)
  const totalProduzido = resumos.reduce((soma, item) => soma + item.produzido, 0)
  const rotuloRegra =
    typeof regras.padrao === 'number'
      ? `regra padrão ${regras.padrao}% (serviço/profissional quando houver)`
      : 'regras por serviço/profissional'

  function abrirFormVale() {
    if (profissionaisOpcoes.length === 0) {
      setAviso('Não há profissional com movimento neste período para lançar vale.')
      return
    }
    const sugerido =
      profissionalId !== 'todos' ? profissionalId : profissionaisOpcoes[0]?.id ?? ''
    setValeProfissionalId(sugerido)
    setValeValor('50')
    setValeAberto(true)
  }

  function confirmarVale() {
    const alvo = profissionaisOpcoes.find((item) => item.id === valeProfissionalId)
    if (!alvo) {
      setAviso('Escolha um profissional para o vale.')
      return
    }
    const valor = Number(valeValor.replace(',', '.'))
    if (!Number.isFinite(valor) || valor <= 0) {
      setAviso('Informe um valor válido para o vale.')
      return
    }

    criarValeEquipe(barbeariaId, {
      profissionalId: alvo.id,
      profissionalNome: alvo.nome,
      valor,
      data: hoje < inicio ? inicio : hoje > fim ? fim : hoje,
    })
    setValeAberto(false)
    setTick((n) => n + 1)
    setAviso(`Vale de ${formatarPreco(valor)} lançado para ${alvo.nome}.`)
  }

  function quitarRepasse(item: ResumoProfissionalAcerto) {
    if (item.aPagar <= 0) {
      setAviso(`${item.nome} já está quitado neste período.`)
      return
    }
    marcarRepasseProfissional(barbeariaId, {
      profissionalId: item.id,
      profissionalNome: item.nome,
      valor: item.aPagar,
      periodoInicio: inicio,
      periodoFim: fim,
    })
    setTick((n) => n + 1)
    setAviso(`Repasse de ${formatarPreco(item.aPagar)} marcado para ${item.nome}.`)
  }

  function simularFicticios() {
    const pacote = simularValoresFicticiosAcerto(barbeariaId, agenda, inicio, fim)
    setTick((n) => n + 1)
    setMostrarPagamentos(true)
    setAviso(
      `Simulação: ${pacote.profissionalNome} · comissão ${pacote.comissaoPadrao}% · vale ${formatarPreco(pacote.vale)} · gorjeta ${formatarPreco(pacote.gorjeta)} · bônus ${formatarPreco(pacote.bonus)} · repasse ${formatarPreco(pacote.repasse)}.`,
    )
  }

  function baixarPdfAcerto() {
    const linhas = resumos
      .map(
        (item) =>
          `<tr>
            <td>${celulaPdf(item.nome)}</td>
            <td class="num">${celulaPdf(formatarPreco(item.produzido))}</td>
            <td class="num">${celulaPdf(formatarPreco(item.comissao))}</td>
            <td class="num">${celulaPdf(formatarPreco(item.vales))}</td>
            <td class="num">${celulaPdf(formatarPreco(item.repasses))}</td>
            <td class="num">${celulaPdf(formatarPreco(item.aPagar))}</td>
          </tr>`,
      )
      .join('')

    const corpoHtml = `
      <p class="meta">Período ${inicio} a ${fim} · ${celulaPdf(rotuloRegra)}</p>
      <div class="kpi">
        <article><p>Produzido</p><strong>${celulaPdf(formatarPreco(totalProduzido))}</strong></article>
        <article><p>A pagar</p><strong>${celulaPdf(formatarPreco(totalAPagar))}</strong></article>
      </div>
      <h2>Resumo por profissional</h2>
      <table>
        <thead>
          <tr>
            <th>Profissional</th>
            <th class="num">Produzido</th>
            <th class="num">Comissão</th>
            <th class="num">Vales</th>
            <th class="num">Repasses</th>
            <th class="num">A pagar</th>
          </tr>
        </thead>
        <tbody>${linhas || '<tr><td colspan="6">Sem movimento no período</td></tr>'}</tbody>
      </table>
    `
    const resultado = baixarPdfHtml({
      titulo: 'Acerto da equipe',
      nomeArquivo: `acerto-equipe-${inicio}-${fim}.pdf`,
      corpoHtml,
    })
    setAviso(
      resultado.ok
        ? 'Abra o diálogo de impressão e escolha Salvar como PDF.'
        : resultado.mensagem,
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Acerto da equipe
          </p>
          <p className="text-xs text-muted-foreground">{formatarFaixaCabecalho(inicio, fim)}</p>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
              Comissões da equipe
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Quanto pagar a cada profissional no período.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={baixarPdfAcerto}>
              <FileDown className="h-4 w-4" />
              Baixar PDF
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={simularFicticios}>
              <Sparkles className="h-4 w-4" />
              Simular fictícios
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <FinanceiroAbasRapidas ativa="acerto-equipe" onAba={onAba} />
        </div>
      </header>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            Período
            <select
              value={periodo}
              onChange={(event) => setPeriodo(event.target.value as PeriodoAcerto)}
              className={classeCampo}
              aria-label="Período do acerto"
            >
              <option value="esta-semana">Esta semana</option>
              <option value="semana-passada">Semana passada</option>
              <option value="este-mes">Este mês</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Profissionais
            <select
              value={profissionalId}
              onChange={(event) => setProfissionalId(event.target.value)}
              className={classeCampo}
              aria-label="Filtrar profissional"
            >
              <option value="todos">Todos os profissionais</option>
              {profissionaisOpcoes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <p className="text-sm text-muted-foreground">
              Total a pagar · {formatarFaixaTotal(inicio, fim)}
            </p>
            <p className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {formatarPreco(totalAPagar)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {resumos.length === 0
                ? 'Sem movimento neste período'
                : `${formatarPreco(totalProduzido)} produzidos · ${rotuloRegra}`}
            </p>
            <button
              type="button"
              onClick={() => setMostrarPagamentos((atual) => !atual)}
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Pagamentos feitos
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            {mostrarPagamentos ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {totalVales + totalRepasses > 0
                  ? `${formatarPreco(totalVales)} em vales e ${formatarPreco(totalRepasses)} em repasses neste período.`
                  : 'Nenhum pagamento, vale ou repasse registrado neste período.'}
              </p>
            ) : null}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-border/70 bg-background/40 p-3">
              <dt className="text-xs text-muted-foreground">Comissões</dt>
              <dd className="mt-1 font-semibold text-foreground">{formatarPreco(totalComissoes)}</dd>
            </div>
            <div className="rounded-lg border border-border/70 bg-background/40 p-3">
              <dt className="text-xs text-muted-foreground">Gorjetas</dt>
              <dd className="mt-1 font-semibold text-foreground">{formatarPreco(totalGorjetas)}</dd>
            </div>
            <div className="rounded-lg border border-border/70 bg-background/40 p-3">
              <dt className="text-xs text-muted-foreground">Bônus e ajustes</dt>
              <dd className="mt-1 font-semibold text-foreground">{formatarPreco(totalBonus)}</dd>
            </div>
            <div className="rounded-lg border border-border/70 bg-background/40 p-3">
              <dt className="text-xs text-muted-foreground">Vales</dt>
              <dd className="mt-1 font-semibold text-foreground">{formatarPreco(totalVales)}</dd>
            </div>
          </dl>
        </div>

        <p className="mt-4 inline-flex items-start gap-1.5 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          O cálculo usa as regras de Comissionamento (profissional → serviço → padrão). Ao marcar
          repasse, a saída entra no caixa do dia. Taxa da maquininha ainda não entra na base líquida.
        </p>

        {aviso ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
          >
            {aviso}
          </p>
        ) : null}
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-sm font-semibold text-foreground">
            Profissionais {resumos.length}
          </h3>
          <button
            type="button"
            onClick={abrirFormVale}
            className="text-sm font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Lançar vale
          </button>
        </div>

        {valeAberto ? (
          <div className="mt-4 grid gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_auto_auto]">
            <label className="flex flex-col gap-1 text-sm">
              Profissional
              <select
                value={valeProfissionalId}
                onChange={(event) => setValeProfissionalId(event.target.value)}
                className={classeCampo}
              >
                {profissionaisOpcoes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Valor (R$)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={valeValor}
                onChange={(event) => setValeValor(event.target.value)}
                className={classeCampo}
              />
            </label>
            <button
              type="button"
              onClick={confirmarVale}
              className="inline-flex h-9 items-center justify-center self-end rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-brand-gold-metallic"
            >
              Salvar vale
            </button>
            <button
              type="button"
              onClick={() => setValeAberto(false)}
              className="inline-flex h-9 items-center justify-center self-end rounded-lg border border-border px-3 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Cancelar
            </button>
          </div>
        ) : null}

        {resumos.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center px-4 py-8 text-center">
            <p className="font-heading text-lg font-bold text-foreground">
              Sem profissionais no período
            </p>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Ninguém da equipe atendeu neste período. Use “Simular fictícios” para montar um
              exemplo.
            </p>
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {resumos.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{item.nome}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.atendimentos}{' '}
                    {item.atendimentos === 1 ? 'atendimento' : 'atendimentos'} · produzido{' '}
                    {formatarPreco(item.produzido)}
                    {item.vales > 0 ? ` · vales ${formatarPreco(item.vales)}` : ''}
                    {item.gorjetas > 0 ? ` · gorjetas ${formatarPreco(item.gorjetas)}` : ''}
                    {item.bonus > 0 ? ` · bônus ${formatarPreco(item.bonus)}` : ''}
                    {item.repasses > 0 ? ` · pagos ${formatarPreco(item.repasses)}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-muted-foreground">A pagar</p>
                    <p className="font-heading text-lg font-bold text-foreground">
                      {formatarPreco(item.aPagar)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Comissão {formatarPreco(item.comissao)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={item.aPagar <= 0}
                    onClick={() => abrirModalPix(item)}
                  >
                    <QrCode className="mr-1.5 h-3.5 w-3.5 text-brand-gold" />
                    Pagar via Pix
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={item.aPagar <= 0}
                    onClick={() => quitarRepasse(item)}
                  >
                    Marcar repasse
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
          {totalAPagar > 0
            ? `Conferência: ${resumos.length} profissional(is) · a pagar ${formatarPreco(totalAPagar)}.`
            : 'Conferência: nada pendente neste período.'}
        </span>
        <button
          type="button"
          onClick={() =>
            setAviso(
              resumos.length === 0
                ? 'Nada para conferir neste período.'
                : `${resumos.length} profissional(is) · total a pagar ${formatarPreco(totalAPagar)}.`,
            )
          }
          className="inline-flex items-center gap-1 font-semibold text-brand-gold hover:text-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Abrir
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {pixProfissional ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-pix-comissao"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md space-y-4 rounded-2xl border border-brand-gold/30 bg-card p-5 text-foreground shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="titulo-pix-comissao" className="font-heading text-base font-bold text-foreground">
                  Pagar comissão via Pix
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {pixProfissional.nome} · {formatarPreco(pixProfissional.aPagar)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPixProfissional(null)}
                aria-label="Fechar modal Pix"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-surface-elevated hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label htmlFor="chave-pix-profissional" className="block text-xs font-medium text-muted-foreground">
                Chave Pix do profissional (CPF, CNPJ, e-mail, telefone ou aleatória)
              </label>
              <div className="flex gap-2">
                <input
                  id="chave-pix-profissional"
                  type="text"
                  value={chavePixRascunho}
                  onChange={(e) => setChavePixRascunho(e.target.value)}
                  placeholder="Ex.: 11999998888 ou nome@email.com"
                  className={classeCampo}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={salvandoPix}
                  onClick={() => void salvarChavePixAtual()}
                >
                  {salvandoPix ? 'Salvando…' : 'Salvar'}
                </Button>
              </div>
              {erroPix ? <p className="text-xs text-destructive">{erroPix}</p> : null}
            </div>

            {chavesPix[pixProfissional.id] ? (
              <div className="space-y-3">
                <QrCodePix
                  chave={chavesPix[pixProfissional.id]}
                  titular={pixProfissional.nome}
                  valor={pixProfissional.aPagar}
                  txid={`COM${pixProfissional.id.slice(0, 8)}`}
                  compacto
                />

                {asaasStatus.configurado ? (
                  <Button
                    type="button"
                    className="w-full"
                    disabled={enviandoPixAsaas}
                    onClick={() => void dispararPixAutomaticoAsaas()}
                  >
                    <Send className="mr-1.5 h-3.5 w-3.5" />
                    {enviandoPixAsaas
                      ? 'Enviando Pix via Asaas…'
                      : `Enviar Pix automático via Asaas (${asaasStatus.ambiente})`}
                  </Button>
                ) : (
                  <p className="rounded-xl border border-border/70 bg-background/40 px-3 py-2 text-[11px] text-muted-foreground">
                    Pix automático via Asaas pronto no sistema: configure{' '}
                    <code className="text-foreground">ASAAS_API_KEY</code> na Vercel para disparar
                    o repasse com 1 clique.
                  </p>
                )}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border bg-background/40 p-4 text-center text-xs text-muted-foreground">
                Salve a chave Pix acima para gerar o QR Code e o Pix Copia e Cola no valor de{' '}
                <strong className="text-foreground">{formatarPreco(pixProfissional.aPagar)}</strong>.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setPixProfissional(null)}>
                Fechar
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  quitarRepasse(pixProfissional)
                  setPixProfissional(null)
                }}
              >
                Já paguei — Marcar repasse
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
