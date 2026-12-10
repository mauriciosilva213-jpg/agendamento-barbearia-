'use client'

import { CheckCircle2, Circle, Download, FileText, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import {
  REGIMES_TRIBUTARIOS,
  checklistProntoParaCadastro,
  criarNotaFiscalManual,
  csvHistoricoNotas,
  filtrarHistoricoNotas,
  gravarCadastroFiscal,
  lerCadastroFiscal,
  lerHistoricoNotas,
  montarChecklistFiscal,
  removerNotaFiscalManual,
  type CadastroFiscalBarbearia,
  type RegimeTributario,
  type TipoNotaFiscal,
} from '@/utils/notas-fiscais'
import { dataLocal, formatarPreco } from '@/utils/tempo'

type AbaNotas = 'cadastro' | 'checklist' | 'historico'

const ABAS: { id: AbaNotas; rotulo: string }[] = [
  { id: 'cadastro', rotulo: 'Cadastro' },
  { id: 'checklist', rotulo: 'Checklist' },
  { id: 'historico', rotulo: 'Histórico' },
]

export function NotasFiscaisPainel({
  barbeariaId,
  nomeBarbearia,
  enderecoAtual = '',
  assinaturaAtiva,
}: {
  barbeariaId: string
  nomeBarbearia?: string
  enderecoAtual?: string
  assinaturaAtiva: boolean
}) {
  const [aba, setAba] = useState<AbaNotas>('cadastro')
  const [cadastro, setCadastro] = useState<CadastroFiscalBarbearia>(() =>
    lerCadastroFiscal(barbeariaId),
  )
  const [tick, setTick] = useState(0)
  const [aviso, setAviso] = useState('')
  const [filtroTipo, setFiltroTipo] = useState<TipoNotaFiscal | 'todos'>('todos')
  const [filtroInicio, setFiltroInicio] = useState('')
  const [filtroFim, setFiltroFim] = useState('')
  const [formAberto, setFormAberto] = useState(false)
  const [tipoNota, setTipoNota] = useState<TipoNotaFiscal>('NFS-e')
  const [numero, setNumero] = useState('')
  const [serie, setSerie] = useState('')
  const [dataNota, setDataNota] = useState(dataLocal())
  const [valor, setValor] = useState('')
  const [cliente, setCliente] = useState('')
  const [documentoTomador, setDocumentoTomador] = useState('')
  const [chaveOuLink, setChaveOuLink] = useState('')
  const [observacao, setObservacao] = useState('')

  useEffect(() => {
    const salvo = lerCadastroFiscal(barbeariaId)
    if (!salvo.nomeFantasia.trim() && nomeBarbearia?.trim()) {
      salvo.nomeFantasia = nomeBarbearia.trim()
    }
    if (!salvo.enderecoFiscal.trim() && enderecoAtual.trim()) {
      salvo.enderecoFiscal = enderecoAtual.trim()
    }
    setCadastro(salvo)
    setTick((n) => n + 1)
  }, [barbeariaId, nomeBarbearia, enderecoAtual])

  const checklist = useMemo(
    () => montarChecklistFiscal({ cadastro, assinaturaAtiva }),
    [cadastro, assinaturaAtiva, tick],
  )
  const cadastroOk = checklistProntoParaCadastro(checklist)

  const historico = useMemo(() => {
    void tick
    return filtrarHistoricoNotas(lerHistoricoNotas(barbeariaId), {
      tipo: filtroTipo,
      inicio: filtroInicio || undefined,
      fim: filtroFim || undefined,
    })
  }, [barbeariaId, filtroTipo, filtroInicio, filtroFim, tick])

  function atualizarCampo<K extends keyof CadastroFiscalBarbearia>(
    campo: K,
    valorCampo: CadastroFiscalBarbearia[K],
  ) {
    setCadastro((atual) => ({ ...atual, [campo]: valorCampo }))
  }

  function salvarCadastro() {
    const salvo = gravarCadastroFiscal(barbeariaId, cadastro)
    setCadastro(salvo)
    setTick((n) => n + 1)
    setAviso('Cadastro fiscal salvo nesta barbearia.')
    setAba('checklist')
  }

  function usarEnderecoNegocio() {
    if (!enderecoAtual.trim()) {
      setAviso('Não há endereço do negócio para copiar. Preencha em Meu negócio.')
      return
    }
    atualizarCampo('enderecoFiscal', enderecoAtual.trim())
    setAviso('Endereço do negócio copiado para o cadastro fiscal.')
  }

  function salvarNotaManual() {
    if (!numero.trim() || !cliente.trim()) {
      setAviso('Informe número da nota e cliente.')
      return
    }
    const valorNum = Number(valor.replace(',', '.'))
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setAviso('Informe um valor válido.')
      return
    }
    criarNotaFiscalManual(barbeariaId, {
      tipo: tipoNota,
      numero,
      serie,
      data: dataNota || dataLocal(),
      valor: valorNum,
      cliente,
      documentoTomador,
      chaveOuLink,
      observacao,
    })
    setFormAberto(false)
    setNumero('')
    setSerie('')
    setValor('')
    setCliente('')
    setDocumentoTomador('')
    setChaveOuLink('')
    setObservacao('')
    setTick((n) => n + 1)
    setAviso('Nota registrada no histórico manual.')
  }

  function exportarCsv() {
    if (historico.length === 0) {
      setAviso('Não há notas no filtro atual para exportar.')
      return
    }
    const blob = new Blob([csvHistoricoNotas(historico)], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `notas-fiscais-${barbeariaId}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAviso('Histórico exportado em CSV.')
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          Financeiro <span className="mx-1 text-muted-foreground/60">/</span> Notas fiscais
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
              Cadastro e histórico de notas
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Valide os dados fiscais e registre NFS-e/NFC-e emitidas por outros meios. A emissão
              automática (Focus NFe) entra na próxima etapa.
            </p>
          </div>
          <span
            className={cn(
              'inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-xs font-semibold',
              cadastroOk
                ? 'border-brand-gold/40 bg-brand-gold/15 text-brand-gold'
                : 'border-border bg-surface-subtle text-muted-foreground',
            )}
          >
            {cadastroOk ? 'Cadastro pronto' : 'Cadastro incompleto'}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Seções de notas fiscais"
          className="mt-4 flex gap-1 overflow-x-auto border-b border-border"
        >
          {ABAS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aba === item.id}
              onClick={() => setAba(item.id)}
              className={cn(
                'shrink-0 border-b-2 px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                aba === item.id
                  ? 'border-brand-gold text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        {aviso ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
          >
            {aviso}
          </p>
        ) : null}
      </header>

      {aba === 'cadastro' ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Razão social
              <input
                className={classeCampo}
                value={cadastro.razaoSocial}
                onChange={(event) => atualizarCampo('razaoSocial', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Nome fantasia
              <input
                className={classeCampo}
                value={cadastro.nomeFantasia}
                onChange={(event) => atualizarCampo('nomeFantasia', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              CNPJ
              <input
                className={classeCampo}
                inputMode="numeric"
                value={cadastro.cnpj}
                onChange={(event) => atualizarCampo('cnpj', event.target.value)}
                placeholder="Somente números"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Regime tributário
              <select
                className={classeCampo}
                value={cadastro.regime}
                onChange={(event) =>
                  atualizarCampo('regime', event.target.value as RegimeTributario)
                }
              >
                {REGIMES_TRIBUTARIOS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Inscrição municipal
              <input
                className={classeCampo}
                value={cadastro.inscricaoMunicipal}
                onChange={(event) => atualizarCampo('inscricaoMunicipal', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Inscrição estadual (opcional)
              <input
                className={classeCampo}
                value={cadastro.inscricaoEstadual}
                onChange={(event) => atualizarCampo('inscricaoEstadual', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Município
              <input
                className={classeCampo}
                value={cadastro.municipio}
                onChange={(event) => atualizarCampo('municipio', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              UF
              <input
                className={classeCampo}
                maxLength={2}
                value={cadastro.uf}
                onChange={(event) => atualizarCampo('uf', event.target.value)}
                placeholder="RJ"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Código IBGE (opcional)
              <input
                className={classeCampo}
                value={cadastro.codigoIbge}
                onChange={(event) => atualizarCampo('codigoIbge', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Código do serviço / LC 116
              <input
                className={classeCampo}
                value={cadastro.codigoServico}
                onChange={(event) => atualizarCampo('codigoServico', event.target.value)}
                placeholder="Ex.: 6.01"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm sm:col-span-2">
              Endereço fiscal
              <textarea
                className={cn(classeCampo, 'min-h-[4.5rem]')}
                value={cadastro.enderecoFiscal}
                onChange={(event) => atualizarCampo('enderecoFiscal', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              E-mail financeiro
              <input
                type="email"
                className={classeCampo}
                value={cadastro.emailFinanceiro}
                onChange={(event) => atualizarCampo('emailFinanceiro', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Observações
              <input
                className={classeCampo}
                value={cadastro.observacoes}
                onChange={(event) => atualizarCampo('observacoes', event.target.value)}
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" onClick={salvarCadastro}>
              Salvar cadastro
            </Button>
            <Button type="button" variant="outline" onClick={usarEnderecoNegocio}>
              Usar endereço do negócio
            </Button>
          </div>
        </section>
      ) : null}

      {aba === 'checklist' ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold text-foreground">
            Pronto para emitir?
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Itens obrigatórios do cadastro. O provedor Focus NFe fica para a próxima etapa; por
            ora registre notas emitidas fora do BarberGold no histórico.
          </p>
          <ul className="mt-4 flex flex-col gap-2">
            {checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm"
              >
                {item.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" aria-hidden />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    {item.rotulo}
                    {item.proximaEtapa ? (
                      <span className="ml-2 text-xs font-semibold text-muted-foreground">
                        Próxima etapa
                      </span>
                    ) : null}
                  </p>
                  {item.detalhe ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">{item.detalhe}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setAba('cadastro')}>
              Completar cadastro
            </Button>
            <Button type="button" variant="outline" onClick={() => setAba('historico')}>
              Ir ao histórico
            </Button>
          </div>
        </section>
      ) : null}

      {aba === 'historico' ? (
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Histórico manual
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Notas emitidas por outros meios (prefeitura, contador, app externo).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={exportarCsv}>
                <Download className="h-4 w-4" />
                CSV
              </Button>
              <Button type="button" size="sm" onClick={() => setFormAberto(true)}>
                <Plus className="h-4 w-4" />
                Registrar nota
              </Button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm">
              Tipo
              <select
                className={classeCampo}
                value={filtroTipo}
                onChange={(event) =>
                  setFiltroTipo(event.target.value as TipoNotaFiscal | 'todos')
                }
              >
                <option value="todos">Todos</option>
                <option value="NFS-e">NFS-e</option>
                <option value="NFC-e">NFC-e</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              De
              <input
                type="date"
                className={classeCampo}
                value={filtroInicio}
                onChange={(event) => setFiltroInicio(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Até
              <input
                type="date"
                className={classeCampo}
                value={filtroFim}
                onChange={(event) => setFiltroFim(event.target.value)}
              />
            </label>
          </div>

          {formAberto ? (
            <div className="mt-4 grid gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                Tipo
                <select
                  className={classeCampo}
                  value={tipoNota}
                  onChange={(event) => setTipoNota(event.target.value as TipoNotaFiscal)}
                >
                  <option value="NFS-e">NFS-e</option>
                  <option value="NFC-e">NFC-e</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Data
                <input
                  type="date"
                  className={classeCampo}
                  value={dataNota}
                  onChange={(event) => setDataNota(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Número
                <input
                  className={classeCampo}
                  value={numero}
                  onChange={(event) => setNumero(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Série
                <input
                  className={classeCampo}
                  value={serie}
                  onChange={(event) => setSerie(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Valor
                <input
                  className={classeCampo}
                  inputMode="decimal"
                  value={valor}
                  onChange={(event) => setValor(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Cliente
                <input
                  className={classeCampo}
                  value={cliente}
                  onChange={(event) => setCliente(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                CPF/CNPJ do tomador
                <input
                  className={classeCampo}
                  value={documentoTomador}
                  onChange={(event) => setDocumentoTomador(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Chave ou link
                <input
                  className={classeCampo}
                  value={chaveOuLink}
                  onChange={(event) => setChaveOuLink(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                Observação
                <input
                  className={classeCampo}
                  value={observacao}
                  onChange={(event) => setObservacao(event.target.value)}
                />
              </label>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <Button type="button" onClick={salvarNotaManual}>
                  Salvar no histórico
                </Button>
                <Button type="button" variant="outline" onClick={() => setFormAberto(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          ) : null}

          {historico.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-subtle/60 px-4 py-8 text-center">
              <FileText className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden />
              <p className="mt-3 font-heading text-sm font-semibold text-foreground">
                Nenhuma nota registrada
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Lance aqui as notas emitidas fora do BarberGold para manter o controle.
              </p>
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {historico.map((nota) => (
                <li
                  key={nota.id}
                  className="flex flex-col gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      {nota.tipo} {nota.numero}
                      {nota.serie ? ` · série ${nota.serie}` : ''}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {nota.data} · {nota.cliente} · {formatarPreco(nota.valor)}
                      {nota.chaveOuLink ? ` · ${nota.chaveOuLink}` : ''}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      removerNotaFiscalManual(barbeariaId, nota.id)
                      setTick((n) => n + 1)
                      setAviso('Nota removida do histórico.')
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  )
}
