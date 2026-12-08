'use client'

import { FileUp, PackageOpen, Plus, Tag, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import {
  criarIdEstoque,
  gravarMarcasEstoque,
  gravarProdutosEstoque,
  lerMarcasEstoque,
  lerProdutosEstoque,
  type MarcaEstoque,
  type ProdutoEstoque,
} from '@/utils/estoque'
import { formatarPreco } from '@/utils/tempo'

type AbaEstoque = 'produtos' | 'marcas'

export function EstoquePainel({ barbeariaId }: { barbeariaId: string }) {
  const arquivoRef = useRef<HTMLInputElement>(null)
  const [aba, setAba] = useState<AbaEstoque>('produtos')
  const [produtos, setProdutos] = useState<ProdutoEstoque[]>([])
  const [marcas, setMarcas] = useState<MarcaEstoque[]>([])
  const [formProdutoAberto, setFormProdutoAberto] = useState(false)
  const [formMarcaAberto, setFormMarcaAberto] = useState(false)
  const [aviso, setAviso] = useState('')

  const [nomeProduto, setNomeProduto] = useState('')
  const [marcaId, setMarcaId] = useState('')
  const [quantidade, setQuantidade] = useState('0')
  const [minimo, setMinimo] = useState('1')
  const [unidade, setUnidade] = useState('un')
  const [precoCusto, setPrecoCusto] = useState('')
  const [precoVenda, setPrecoVenda] = useState('')
  const [nomeMarca, setNomeMarca] = useState('')

  useEffect(() => {
    setProdutos(lerProdutosEstoque(barbeariaId))
    setMarcas(lerMarcasEstoque(barbeariaId))
  }, [barbeariaId])

  const produtosBaixos = useMemo(
    () => produtos.filter((item) => item.quantidade <= item.minimo).length,
    [produtos],
  )

  function persistirProdutos(lista: ProdutoEstoque[]) {
    setProdutos(lista)
    gravarProdutosEstoque(barbeariaId, lista)
  }

  function persistirMarcas(lista: MarcaEstoque[]) {
    setMarcas(lista)
    gravarMarcasEstoque(barbeariaId, lista)
  }

  function limparFormProduto() {
    setNomeProduto('')
    setMarcaId('')
    setQuantidade('0')
    setMinimo('1')
    setUnidade('un')
    setPrecoCusto('')
    setPrecoVenda('')
  }

  function salvarProduto() {
    const nome = nomeProduto.trim()
    if (!nome) {
      setAviso('Informe o nome do produto.')
      return
    }
    const qtd = Math.max(0, Math.round(Number(quantidade) || 0))
    const min = Math.max(0, Math.round(Number(minimo) || 0))
    const marca = marcas.find((item) => item.id === marcaId)
    const agora = new Date().toISOString()
    const novo: ProdutoEstoque = {
      id: criarIdEstoque('prod'),
      nome,
      marcaId: marca?.id,
      marcaNome: marca?.nome,
      quantidade: qtd,
      minimo: min,
      unidade: unidade.trim() || 'un',
      precoCusto: precoCusto.trim() ? Number(precoCusto) : undefined,
      precoVenda: precoVenda.trim() ? Number(precoVenda) : undefined,
      criadoEm: agora,
      atualizadoEm: agora,
    }
    persistirProdutos([novo, ...produtos])
    limparFormProduto()
    setFormProdutoAberto(false)
    setAviso('Produto cadastrado no estoque.')
    setAba('produtos')
  }

  function salvarMarca() {
    const nome = nomeMarca.trim()
    if (!nome) {
      setAviso('Informe o nome da marca.')
      return
    }
    if (marcas.some((item) => item.nome.toLowerCase() === nome.toLowerCase())) {
      setAviso('Essa marca já existe.')
      return
    }
    const nova: MarcaEstoque = {
      id: criarIdEstoque('marca'),
      nome,
      criadoEm: new Date().toISOString(),
    }
    persistirMarcas([...marcas, nova].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')))
    setNomeMarca('')
    setFormMarcaAberto(false)
    setAviso('Marca cadastrada.')
  }

  function removerProduto(id: string) {
    persistirProdutos(produtos.filter((item) => item.id !== id))
    setAviso('Produto removido.')
  }

  function removerMarca(id: string) {
    persistirMarcas(marcas.filter((item) => item.id !== id))
    persistirProdutos(
      produtos.map((item) =>
        item.marcaId === id
          ? { ...item, marcaId: undefined, marcaNome: undefined, atualizadoEm: new Date().toISOString() }
          : item,
      ),
    )
    setAviso('Marca removida.')
  }

  function importarCsv(arquivo: File | null) {
    if (!arquivo) return
    const leitor = new FileReader()
    leitor.onload = () => {
      const texto = String(leitor.result ?? '')
      const linhas = texto
        .split(/\r?\n/)
        .map((linha) => linha.trim())
        .filter(Boolean)
      if (linhas.length === 0) {
        setAviso('Planilha vazia.')
        return
      }
      const agora = new Date().toISOString()
      const importados: ProdutoEstoque[] = []
      for (const linha of linhas.slice(1)) {
        const partes = linha.split(/[;,]/).map((p) => p.trim().replace(/^"|"$/g, ''))
        const nome = partes[0]
        if (!nome) continue
        importados.push({
          id: criarIdEstoque('prod'),
          nome,
          quantidade: Math.max(0, Math.round(Number(partes[1]) || 0)),
          minimo: Math.max(0, Math.round(Number(partes[2]) || 1)),
          unidade: partes[3] || 'un',
          marcaNome: partes[4] || undefined,
          criadoEm: agora,
          atualizadoEm: agora,
        })
      }
      if (importados.length === 0) {
        setAviso('Nenhum produto válido na planilha. Use: nome;quantidade;mínimo;unidade;marca')
        return
      }
      persistirProdutos([...importados, ...produtos])
      setAviso(`${importados.length} produto(s) importado(s).`)
      setAba('produtos')
    }
    leitor.readAsText(arquivo)
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        role="tablist"
        aria-label="Visões do estoque"
        className="flex w-fit gap-1 rounded-full bg-surface-subtle p-1"
      >
        {(
          [
            { id: 'produtos' as const, rotulo: 'Produtos' },
            { id: 'marcas' as const, rotulo: 'Marcas' },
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

      {aviso ? (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
        >
          {aviso}
        </p>
      ) : null}

      <input
        ref={arquivoRef}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        onChange={(event) => {
          importarCsv(event.target.files?.[0] ?? null)
          event.target.value = ''
        }}
      />

      {aba === 'produtos' ? (
        produtos.length === 0 && !formProdutoAberto ? (
          <EmptyEstoque
            onCadastrar={() => {
              setFormProdutoAberto(true)
              setAviso('')
            }}
            onImportar={() => arquivoRef.current?.click()}
          />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                {produtos.length} produto{produtos.length === 1 ? '' : 's'}
                {produtosBaixos > 0
                  ? ` · ${produtosBaixos} abaixo do mínimo`
                  : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => arquivoRef.current?.click()}
                >
                  <FileUp className="size-4" />
                  Importar planilha
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setFormProdutoAberto(true)
                    setAviso('')
                  }}
                >
                  <Plus className="size-4" />
                  Cadastrar produto
                </Button>
              </div>
            </div>

            {formProdutoAberto ? (
              <FormProduto
                marcas={marcas}
                nome={nomeProduto}
                marcaId={marcaId}
                quantidade={quantidade}
                minimo={minimo}
                unidade={unidade}
                precoCusto={precoCusto}
                precoVenda={precoVenda}
                onNome={setNomeProduto}
                onMarcaId={setMarcaId}
                onQuantidade={setQuantidade}
                onMinimo={setMinimo}
                onUnidade={setUnidade}
                onPrecoCusto={setPrecoCusto}
                onPrecoVenda={setPrecoVenda}
                onSalvar={salvarProduto}
                onCancelar={() => {
                  setFormProdutoAberto(false)
                  limparFormProduto()
                }}
                onIrMarcas={() => {
                  setAba('marcas')
                  setFormMarcaAberto(true)
                }}
              />
            ) : null}

            <ul className="flex flex-col gap-2">
              {produtos.map((produto) => {
                const baixo = produto.quantidade <= produto.minimo
                return (
                  <li
                    key={produto.id}
                    className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-sm font-semibold text-foreground">
                          {produto.nome}
                        </h3>
                        {baixo ? (
                          <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                            Estoque baixo
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {produto.quantidade} {produto.unidade}
                        {' · '}
                        mín. {produto.minimo}
                        {produto.marcaNome ? ` · ${produto.marcaNome}` : ''}
                        {produto.precoVenda != null && Number.isFinite(produto.precoVenda)
                          ? ` · venda ${formatarPreco(produto.precoVenda)}`
                          : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remover ${produto.nome}`}
                      onClick={() => removerProduto(produto.id)}
                      className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {marcas.length} marca{marcas.length === 1 ? '' : 's'}
            </p>
            <Button
              type="button"
              onClick={() => {
                setFormMarcaAberto(true)
                setAviso('')
              }}
            >
              <Plus className="size-4" />
              Cadastrar marca
            </Button>
          </div>

          {formMarcaAberto ? (
            <article className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-heading text-sm font-semibold text-foreground">Nova marca</h3>
              <label className="mt-3 flex flex-col gap-1 text-sm">
                Nome
                <input
                  className={classeCampo}
                  value={nomeMarca}
                  onChange={(event) => setNomeMarca(event.target.value)}
                  placeholder="Ex.: Barber Company"
                />
              </label>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" onClick={salvarMarca}>
                  Salvar marca
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFormMarcaAberto(false)
                    setNomeMarca('')
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </article>
          ) : null}

          {marcas.length === 0 && !formMarcaAberto ? (
            <section className="flex min-h-[16rem] flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
                <Tag className="size-5" aria-hidden="true" />
              </span>
              <h3 className="font-heading mt-4 text-lg font-bold text-foreground">
                Nenhuma marca cadastrada
              </h3>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Cadastre marcas para organizar os produtos do estoque.
              </p>
              <Button
                type="button"
                className="mt-5"
                onClick={() => setFormMarcaAberto(true)}
              >
                <Plus className="size-4" />
                Cadastrar marca
              </Button>
            </section>
          ) : (
            <ul className="flex flex-col gap-2">
              {marcas.map((marca) => (
                <li
                  key={marca.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3"
                >
                  <p className="font-heading text-sm font-semibold text-foreground">{marca.nome}</p>
                  <button
                    type="button"
                    aria-label={`Remover ${marca.nome}`}
                    onClick={() => removerMarca(marca.id)}
                    className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function EmptyEstoque({
  onCadastrar,
  onImportar,
}: {
  onCadastrar: () => void
  onImportar: () => void
}) {
  return (
    <section className="rounded-3xl border border-border bg-surface-subtle/60 px-4 py-8 sm:px-8 sm:py-10">
      <div className="mx-auto flex max-w-xl flex-col items-start text-left">
        <p className="text-sm font-semibold text-brand-gold">Estoque</p>
        <h2 className="font-heading mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Comece a controlar seus produtos
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Cadastre os produtos que você usa no salão ou vende para clientes. O sistema avisa quando
          algo estiver acabando.
        </p>

        <div className="mt-6 w-full rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h3 className="font-heading text-sm font-semibold text-foreground">Próximos passos</h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>Cadastre seus produtos mais usados</li>
            <li>Defina a quantidade mínima de cada um</li>
            <li>Registre entradas e saídas conforme usar</li>
          </ul>
        </div>

        <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
          <Button type="button" className="h-11 px-4" onClick={onCadastrar}>
            <Plus className="size-4" />
            Cadastrar primeiro produto
          </Button>
          <Button type="button" variant="outline" className="h-11 px-4" onClick={onImportar}>
            <FileUp className="size-4" />
            Importar planilha
          </Button>
        </div>
      </div>
    </section>
  )
}

function FormProduto({
  marcas,
  nome,
  marcaId,
  quantidade,
  minimo,
  unidade,
  precoCusto,
  precoVenda,
  onNome,
  onMarcaId,
  onQuantidade,
  onMinimo,
  onUnidade,
  onPrecoCusto,
  onPrecoVenda,
  onSalvar,
  onCancelar,
  onIrMarcas,
}: {
  marcas: MarcaEstoque[]
  nome: string
  marcaId: string
  quantidade: string
  minimo: string
  unidade: string
  precoCusto: string
  precoVenda: string
  onNome: (valor: string) => void
  onMarcaId: (valor: string) => void
  onQuantidade: (valor: string) => void
  onMinimo: (valor: string) => void
  onUnidade: (valor: string) => void
  onPrecoCusto: (valor: string) => void
  onPrecoVenda: (valor: string) => void
  onSalvar: () => void
  onCancelar: () => void
  onIrMarcas: () => void
}) {
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
          <PackageOpen className="size-4" aria-hidden="true" />
        </span>
        <h3 className="font-heading text-sm font-semibold text-foreground">Cadastrar produto</h3>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          Nome
          <input
            className={classeCampo}
            value={nome}
            onChange={(event) => onNome(event.target.value)}
            placeholder="Ex.: Pomada modeladora"
            autoFocus
          />
        </label>
        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          Marca
          <div className="flex flex-wrap gap-2">
            <select
              className={cn(classeCampo, 'min-w-[12rem] flex-1')}
              value={marcaId}
              onChange={(event) => onMarcaId(event.target.value)}
            >
              <option value="">Sem marca</option>
              {marcas.map((marca) => (
                <option key={marca.id} value={marca.id}>
                  {marca.nome}
                </option>
              ))}
            </select>
            <Button type="button" variant="outline" onClick={onIrMarcas}>
              Nova marca
            </Button>
          </div>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Quantidade
          <input
            className={classeCampo}
            value={quantidade}
            onChange={(event) => onQuantidade(event.target.value)}
            inputMode="numeric"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Mínimo
          <input
            className={classeCampo}
            value={minimo}
            onChange={(event) => onMinimo(event.target.value)}
            inputMode="numeric"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Unidade
          <input
            className={classeCampo}
            value={unidade}
            onChange={(event) => onUnidade(event.target.value)}
            placeholder="un, ml, kg…"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Preço de custo
          <input
            className={classeCampo}
            value={precoCusto}
            onChange={(event) => onPrecoCusto(event.target.value)}
            inputMode="decimal"
            placeholder="opcional"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          Preço de venda
          <input
            className={classeCampo}
            value={precoVenda}
            onChange={(event) => onPrecoVenda(event.target.value)}
            inputMode="decimal"
            placeholder="opcional"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" onClick={onSalvar}>
          Salvar produto
        </Button>
        <Button type="button" variant="outline" onClick={onCancelar}>
          Cancelar
        </Button>
      </div>
    </article>
  )
}
