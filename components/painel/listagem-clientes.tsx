'use client'

import {
  Download,
  FileUp,
  Pencil,
  Plus,
  Search,
  Tags,
  UserPlus,
  Users,
  UsersRound,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { atualizarContatoClienteAdmin } from '@/app/acoes'
import { FormularioClienteBalcao } from '@/components/painel/formulario-cliente-balcao'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado, BarbeariaPublica } from '@/models/tipos'
import { formatarTelefone } from '@/utils/telefone'
import {
  CHAVE_CLIENTES_MANUAIS,
  CHAVE_CLIENTES_METADADOS,
  detectarDuplicadosClientes,
  filtrarClientesListagem,
  gerarLinkWhatsapp,
  gerarPlanilhaClientesListagemCsv,
  lerClientesDoCsv,
  montarListaClientes,
  type ClienteListagem,
  type ClienteManual,
  type MetadadosCliente,
  type OrdenacaoClientes,
} from '@/utils/clientes'
import { aplicarRetencaoClientesLocal } from '@/utils/retencao-clientes-local'
import { formatarDataCurta } from '@/utils/tempo'

const CHAVE_DIAS_RETORNO = 'barbershop_dias_retorno_7'
const CHAVE_ETIQUETAS = 'barbergold-clientes-etiquetas-catalogo'

type AbaListagem = 'clientes' | 'etiquetas'
type PainelExtra = 'nenhum' | 'duplicados' | 'novo' | 'importar'

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

function gravarJson(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // O painel segue mesmo se o navegador bloquear o armazenamento.
  }
}

export function ListagemClientes({
  agenda,
  barbearia,
  buscaInicial = '',
  onSimularWhatsapp,
  onAtualizarAgenda,
}: {
  agenda: AgendamentoDetalhado[]
  barbearia: BarbeariaPublica
  buscaInicial?: string
  onSimularWhatsapp: (cliente: ClienteListagem) => void
  onAtualizarAgenda?: () => Promise<boolean>
}) {
  const chaveDias = chaveStorageDaBarbearia(CHAVE_DIAS_RETORNO, barbearia.id)
  const chaveManuais = chaveStorageDaBarbearia(CHAVE_CLIENTES_MANUAIS, barbearia.id)
  const chaveMetadados = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbearia.id)
  const chaveEtiquetas = chaveStorageDaBarbearia(CHAVE_ETIQUETAS, barbearia.id)
  const arquivoRef = useRef<HTMLInputElement>(null)

  const [aba, setAba] = useState<AbaListagem>('clientes')
  const [painel, setPainel] = useState<PainelExtra>('nenhum')
  const [busca, setBusca] = useState(buscaInicial)
  const [origem, setOrigem] = useState('todas')
  const [etiqueta, setEtiqueta] = useState('todas')
  const [soAtivos, setSoAtivos] = useState(false)
  const [soBloqueados, setSoBloqueados] = useState(false)
  const [ordenacao, setOrdenacao] = useState<OrdenacaoClientes>('ultima')
  const [diasTexto, setDiasTexto] = useState('7')
  const [manuais, setManuais] = useState<ClienteManual[]>([])
  const [metadados, setMetadados] = useState<Record<string, MetadadosCliente>>({})
  const [catalogoEtiquetas, setCatalogoEtiquetas] = useState<string[]>([])
  const [novaEtiqueta, setNovaEtiqueta] = useState('')
  const [formNome, setFormNome] = useState('')
  const [formTelefone, setFormTelefone] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [avisoLocal, setAvisoLocal] = useState('')
  const [clienteEdicao, setClienteEdicao] = useState<ClienteListagem | null>(null)

  useEffect(() => {
    setBusca(buscaInicial)
  }, [buscaInicial])

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(chaveDias)
      if (salvo !== null) setDiasTexto(salvo)
    } catch {
      // ignora
    }
    const retencao = aplicarRetencaoClientesLocal(barbearia.id, agenda)
    setManuais(retencao.manuais)
    setMetadados(retencao.metadados)
    setCatalogoEtiquetas(lerJson<string[]>(chaveEtiquetas, []))
  }, [agenda, barbearia.id, chaveDias, chaveEtiquetas])

  const diasNumero = Number(diasTexto)
  const diasValidos = Number.isFinite(diasNumero) && diasNumero >= 1 ? Math.round(diasNumero) : 7

  const todosClientes = useMemo(
    () => montarListaClientes(agenda, manuais, metadados, diasValidos),
    [agenda, manuais, metadados, diasValidos],
  )

  const etiquetasDisponiveis = useMemo(() => {
    const set = new Set(catalogoEtiquetas)
    for (const cliente of todosClientes) {
      for (const item of cliente.etiquetas) set.add(item)
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [catalogoEtiquetas, todosClientes])

  const clientes = useMemo(
    () =>
      filtrarClientesListagem(todosClientes, {
        busca,
        origem,
        etiqueta,
        soAtivos,
        soBloqueados,
        ordenacao,
      }),
    [todosClientes, busca, origem, etiqueta, soAtivos, soBloqueados, ordenacao],
  )

  const duplicados = useMemo(() => detectarDuplicadosClientes(todosClientes), [todosClientes])

  function persistirManuais(lista: ClienteManual[]) {
    setManuais(lista)
    gravarJson(chaveManuais, lista)
  }

  function persistirMetadados(mapa: Record<string, MetadadosCliente>) {
    setMetadados(mapa)
    gravarJson(chaveMetadados, mapa)
  }

  function persistirEtiquetas(lista: string[]) {
    setCatalogoEtiquetas(lista)
    gravarJson(chaveEtiquetas, lista)
  }

  function atualizarDias(valor: string) {
    setDiasTexto(valor)
    try {
      window.localStorage.setItem(chaveDias, valor)
    } catch {
      // ignora
    }
  }

  function exportarCsv() {
    const csv = gerarPlanilhaClientesListagemCsv(clientes)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const hoje = new Date()
    const dataArquivo = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`
    const link = document.createElement('a')
    link.href = url
    link.download = `clientes-${barbearia.slug}-${dataArquivo}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  function cadastrarCliente() {
    const telefone = formTelefone.replace(/\D/g, '')
    const nome = formNome.trim()
    if (!nome || telefone.length < 10) {
      setAvisoLocal('Informe nome e um telefone válido com DDD.')
      return
    }
    const atualizados = [
      ...manuais.filter((item) => item.telefone !== telefone),
      {
        telefone,
        nome,
        email: formEmail.trim() || undefined,
        criadoEm: new Date().toISOString(),
        origem: 'Cadastro' as const,
        ativo: true,
        bloqueado: false,
      },
    ]
    persistirManuais(atualizados)
    setFormNome('')
    setFormTelefone('')
    setFormEmail('')
    setAvisoLocal('Cliente cadastrado nesta unidade.')
    setPainel('nenhum')
    setAba('clientes')
  }

  function recarregarCadastrosLocais() {
    setManuais(lerJson<ClienteManual[]>(chaveManuais, []))
    setMetadados(lerJson<Record<string, MetadadosCliente>>(chaveMetadados, {}))
  }

  async function aoSalvarEdicao(
    cliente: ClienteListagem,
    contexto?: { telefoneAnterior: string },
  ) {
    const telefoneAnterior = contexto?.telefoneAnterior ?? cliente.telefone
    const resultado = await atualizarContatoClienteAdmin({
      telefoneAtual: telefoneAnterior,
      telefoneNovo: cliente.telefone,
      clienteNome: cliente.nome,
      barbeariaSlug: barbearia.slug,
    })
    if (!resultado.ok) {
      throw new Error(resultado.mensagem)
    }
    recarregarCadastrosLocais()
    if (onAtualizarAgenda) await onAtualizarAgenda()
    const qtd = resultado.valor.agendamentosAtualizados
    setAvisoLocal(
      qtd > 0
        ? `Cadastro atualizado. ${qtd} agendamento(s) sincronizado(s) com o novo contato.`
        : 'Cadastro atualizado nesta unidade.',
    )
  }

  function importarArquivo(arquivo: File | null) {
    if (!arquivo) return
    const leitor = new FileReader()
    leitor.onload = () => {
      const texto = String(leitor.result ?? '')
      const importados = lerClientesDoCsv(texto)
      if (importados.length === 0) {
        setAvisoLocal('Nenhum cliente válido encontrado no CSV.')
        return
      }
      const mapa = new Map(manuais.map((item) => [item.telefone, item]))
      for (const item of importados) mapa.set(item.telefone, item)
      persistirManuais([...mapa.values()])
      setAvisoLocal(`${importados.length} cliente(s) importado(s).`)
      setPainel('nenhum')
    }
    leitor.readAsText(arquivo)
  }

  function adicionarEtiquetaCatalogo() {
    const nome = novaEtiqueta.trim()
    if (!nome) return
    if (catalogoEtiquetas.some((item) => item.toLowerCase() === nome.toLowerCase())) {
      setAvisoLocal('Essa etiqueta já existe.')
      return
    }
    persistirEtiquetas([...catalogoEtiquetas, nome].sort((a, b) => a.localeCompare(b, 'pt-BR')))
    setNovaEtiqueta('')
  }

  function rotuloOrdenacao() {
    if (ordenacao === 'az') return 'ordem A–Z'
    if (ordenacao === 'mes') return 'entradas deste mês'
    return 'última entrada'
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">Clientes</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {todosClientes.length}{' '}
              {todosClientes.length === 1 ? 'cliente nesta unidade' : 'clientes nesta unidade'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="lg" onClick={() => setPainel('duplicados')}>
              <UsersRound className="h-4 w-4" />
              Revisar duplicados
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => {
                setPainel('importar')
                arquivoRef.current?.click()
              }}
            >
              <FileUp className="h-4 w-4" />
              Importar CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={exportarCsv}
              disabled={clientes.length === 0}
            >
              <Download className="h-4 w-4" />
              Exportar CSV
            </Button>
            <Button type="button" size="lg" onClick={() => setPainel('novo')}>
              <Plus className="h-4 w-4" />
              Novo cliente
            </Button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Visões de clientes"
          className="flex w-fit gap-1 rounded-full bg-surface-subtle p-1"
        >
          {(
            [
              { id: 'clientes', rotulo: 'Clientes' },
              { id: 'etiquetas', rotulo: 'Etiquetas' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aba === item.id}
              onClick={() => setAba(item.id)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                aba === item.id
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.rotulo}
            </button>
          ))}
        </div>
      </header>

      <input
        ref={arquivoRef}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        onChange={(event) => {
          importarArquivo(event.target.files?.[0] ?? null)
          event.target.value = ''
        }}
      />

      {avisoLocal ? (
        <p role="status" className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground">
          {avisoLocal}
        </p>
      ) : null}

      {painel === 'novo' ? (
        <article className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-heading text-sm font-semibold">Novo cliente</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            O cadastro fica nesta unidade e entra na listagem junto com quem já agendou.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm">
              Nome
              <input
                value={formNome}
                onChange={(event) => setFormNome(event.target.value)}
                className={classeCampo}
                placeholder="Nome completo"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Telefone
              <input
                value={formTelefone}
                onChange={(event) => setFormTelefone(event.target.value)}
                className={classeCampo}
                placeholder="(24) 99999-0000"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              E-mail
              <input
                value={formEmail}
                onChange={(event) => setFormEmail(event.target.value)}
                className={classeCampo}
                placeholder="opcional"
                type="email"
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" onClick={cadastrarCliente}>
              <UserPlus className="h-4 w-4" />
              Cadastrar cliente
            </Button>
            <Button type="button" variant="outline" onClick={() => setPainel('nenhum')}>
              Cancelar
            </Button>
          </div>
        </article>
      ) : null}

      {painel === 'duplicados' ? (
        <article className="rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-sm font-semibold">Revisar duplicados</h3>
            <Button type="button" variant="ghost" size="sm" onClick={() => setPainel('nenhum')}>
              Fechar
            </Button>
          </div>
          {duplicados.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Nenhum possível duplicado encontrado pelo nome nesta unidade.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {duplicados.map((grupo) => (
                <li key={grupo.chave} className="rounded-lg border border-border bg-surface-subtle p-3">
                  <p className="text-sm font-medium text-foreground">{grupo.clientes[0]?.nome}</p>
                  <p className="text-xs text-muted-foreground">
                    Mesmo nome com {grupo.clientes.length} telefones diferentes.
                  </p>
                  <ul className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
                    {grupo.clientes.map((cliente) => (
                      <li key={cliente.telefone}>
                        {formatarTelefone(cliente.telefone)}
                        {cliente.email ? ` · ${cliente.email}` : ''}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </article>
      ) : null}

      {aba === 'etiquetas' ? (
        <article className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Tags className="h-4 w-4 text-brand-gold" aria-hidden="true" />
            <h3 className="font-heading text-sm font-semibold">Etiquetas</h3>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Crie etiquetas para filtrar a listagem. Elas ficam salvas nesta unidade.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <input
              value={novaEtiqueta}
              onChange={(event) => setNovaEtiqueta(event.target.value)}
              className={`${classeCampo} min-w-[12rem] flex-1`}
              placeholder="Nova etiqueta"
            />
            <Button type="button" onClick={adicionarEtiquetaCatalogo}>
              Adicionar
            </Button>
          </div>
          {etiquetasDisponiveis.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Nenhuma etiqueta cadastrada ainda.</p>
          ) : (
            <ul className="mt-4 flex flex-wrap gap-2">
              {etiquetasDisponiveis.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-foreground"
                >
                  {item}
                </li>
              ))}
            </ul>
          )}
        </article>
      ) : (
        <>
          <section className="rounded-xl border border-border bg-card p-4">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]">
              <label className="relative flex min-w-0 flex-col gap-1 text-sm">
                Busca
                <span className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={busca}
                    onChange={(event) => setBusca(event.target.value)}
                    placeholder="Nome, telefone ou e-mail"
                    className={`${classeCampo} pl-9`}
                  />
                </span>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Origem
                <select
                  value={origem}
                  onChange={(event) => setOrigem(event.target.value)}
                  className={classeCampo}
                >
                  <option value="todas">Todas</option>
                  <option value="Agendamento">Agendamento</option>
                  <option value="Cadastro">Cadastro</option>
                  <option value="Importação">Importação</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Etiqueta
                <select
                  value={etiqueta}
                  onChange={(event) => setEtiqueta(event.target.value)}
                  className={classeCampo}
                >
                  <option value="todas">Todas</option>
                  {etiquetasDisponiveis.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-3 flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={soAtivos}
                  onChange={(event) => {
                    setSoAtivos(event.target.checked)
                    if (event.target.checked) setSoBloqueados(false)
                  }}
                  className="size-4 rounded border-border"
                />
                Só ativos
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={soBloqueados}
                  onChange={(event) => {
                    setSoBloqueados(event.target.checked)
                    if (event.target.checked) setSoAtivos(false)
                  }}
                  className="size-4 rounded border-border"
                />
                Só bloqueados
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                Retorno sugerido (dias)
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={diasTexto}
                  onChange={(event) => atualizarDias(event.target.value)}
                  className={`${classeCampo} w-20 py-1 text-xs`}
                />
              </label>
            </div>

            <div className="mt-4 border-t border-border pt-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="radiogroup"
                  aria-label="Ordenação da listagem"
                  className="flex flex-wrap gap-1 rounded-full bg-surface-subtle p-1"
                >
                  {(
                    [
                      { id: 'ultima', rotulo: 'Última entrada' },
                      { id: 'az', rotulo: 'A–Z' },
                      { id: 'mes', rotulo: 'Este mês' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={ordenacao === item.id}
                      onClick={() => setOrdenacao(item.id)}
                      className={cn(
                        'rounded-full px-3 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        ordenacao === item.id
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {item.rotulo}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  {clientes.length}{' '}
                  {clientes.length === 1 ? 'cliente' : 'clientes'} na {rotuloOrdenacao()}
                </p>
              </div>
            </div>
          </section>

          {clientes.length === 0 ? (
            todosClientes.length === 0 ? (
              <section className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-center">
                <span className="inline-flex size-14 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
                  <Users className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
                  Comece a cadastrar clientes
                </h3>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  A listagem monta a base a partir dos agendamentos reais. Você também pode cadastrar
                  ou importar clientes nesta unidade.
                </p>
                <Button type="button" className="mt-5" onClick={() => setPainel('novo')}>
                  <UserPlus className="h-4 w-4" />
                  Cadastrar cliente
                </Button>
              </section>
            ) : (
              <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                Nenhum cliente encontrado para estes filtros.
              </p>
            )
          ) : (
            <div className="flex flex-col gap-3">
              {clientes.map((cliente) => (
                <article
                  key={cliente.telefone}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-sm font-semibold text-foreground">
                          {cliente.nome}
                        </h3>
                        {cliente.bloqueado ? (
                          <span className="rounded-full border border-destructive/40 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                            Bloqueado
                          </span>
                        ) : null}
                        {!cliente.ativo ? (
                          <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            Inativo
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatarTelefone(cliente.telefone)}
                        {cliente.email ? ` · ${cliente.email}` : ''}
                        {' · '}
                        {cliente.origem}
                      </p>
                      {cliente.etiquetas.length > 0 ? (
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {cliente.etiquetas.map((item) => (
                            <li
                              key={item}
                              className="rounded-full border border-brand-gold/30 bg-brand-gold/10 px-2 py-0.5 text-[11px] font-medium text-brand-gold"
                            >
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setClienteEdicao(cliente)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Atualizar cadastro
                      </Button>
                      {cliente.totalAgendamentos > 0 ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onSimularWhatsapp(cliente)}
                        >
                          Testar automático
                        </Button>
                      ) : null}
                      <a
                        href={gerarLinkWhatsapp(cliente, barbearia.nome)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 text-[0.8rem] font-semibold text-white hover:bg-emerald-500"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 rounded-lg border border-border/70 bg-background/40 p-3 text-xs sm:grid-cols-2">
                    <div>
                      <span className="text-muted-foreground">Última entrada: </span>
                      <span className="font-medium">
                        {cliente.manual && cliente.totalAgendamentos === 0
                          ? `Cadastro em ${formatarDataCurta(cliente.ultimaData)}`
                          : `${cliente.ultimoServico} em ${formatarDataCurta(cliente.ultimaData)} às ${cliente.ultimoHorario}`}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">
                        {cliente.totalAgendamentos === 1 ? '1 agendamento' : `${cliente.totalAgendamentos} agendamentos`}
                        {' · '}
                        {cliente.totalConcluidos}{' '}
                        {cliente.totalConcluidos === 1 ? 'concluído' : 'concluídos'}
                      </span>
                    </div>
                  </div>

                  {cliente.historico.length > 0 ? (
                    <details className="text-xs text-muted-foreground">
                      <summary className="cursor-pointer font-medium text-foreground/80 hover:text-foreground">
                        Ver histórico de datas e horários ({cliente.historico.length})
                      </summary>
                      <ul className="mt-2 flex flex-col gap-1.5 border-t border-border/60 pt-2">
                        {cliente.historico.map((reg) => (
                          <li key={reg.id} className="flex flex-wrap justify-between gap-2">
                            <span>
                              {formatarDataCurta(reg.data)} às {reg.horario} · {reg.servicoNome} (
                              {reg.profissionalNome})
                            </span>
                            <span>{reg.status}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <FormularioClienteBalcao
        aberto={Boolean(clienteEdicao)}
        onFechar={() => setClienteEdicao(null)}
        onSalvo={aoSalvarEdicao}
        barbeariaId={barbearia.id}
        clienteEdicao={clienteEdicao}
      />
    </div>
  )
}
