'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import { VendaProdutoDialog } from '@/components/painel/venda-produto-dialog'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import type { Profissional } from '@/models/tipos'
import {
  atualizarProdutoEstoque,
  criarProdutoEstoque,
  excluirProdutoEstoque,
  lerMovimentosEstoque,
  lerProdutosEstoque,
  registrarAjusteEstoque,
  type MovimentoEstoque,
  type ProdutoEstoque,
} from '@/utils/estoque'
import { formatarPreco } from '@/utils/tempo'

type FormProduto = {
  nome: string
  categoria: string
  unidade: string
  quantidade: string
  minimo: string
  precoCusto: string
  precoVenda: string
}

const FORM_VAZIO: FormProduto = {
  nome: '',
  categoria: 'Geral',
  unidade: 'un',
  quantidade: '0',
  minimo: '2',
  precoCusto: '',
  precoVenda: '',
}

function statusEstoque(produto: ProdutoEstoque) {
  if (produto.quantidade <= 0) return { label: 'Zerado', classe: 'text-destructive' }
  if (produto.quantidade <= produto.minimo) return { label: 'Baixo', classe: 'text-amber-700' }
  return { label: 'Ok', classe: 'text-emerald-700' }
}

export function EstoquePainel({
  barbeariaId,
  profissionais = [],
}: {
  barbeariaId: string
  profissionais?: Profissional[]
}) {
  const [produtos, setProdutos] = useState<ProdutoEstoque[]>([])
  const [movimentos, setMovimentos] = useState<MovimentoEstoque[]>([])
  const [form, setForm] = useState<FormProduto>(FORM_VAZIO)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [ajusteId, setAjusteId] = useState<string | null>(null)
  const [ajusteQtd, setAjusteQtd] = useState('0')
  const [ajusteMotivo, setAjusteMotivo] = useState('')
  const [vendaAberta, setVendaAberta] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')

  const recarregar = useCallback(() => {
    setProdutos(lerProdutosEstoque(barbeariaId))
    setMovimentos(lerMovimentosEstoque(barbeariaId).slice(0, 40))
  }, [barbeariaId])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return produtos
    return produtos.filter(
      (item) =>
        item.nome.toLowerCase().includes(termo) ||
        (item.categoria ?? '').toLowerCase().includes(termo),
    )
  }, [produtos, busca])

  const alertas = produtos.filter((item) => item.quantidade <= item.minimo).length
  const valorEstoque = produtos.reduce(
    (soma, item) => soma + item.quantidade * (item.precoCusto ?? 0),
    0,
  )

  function resetForm() {
    setForm(FORM_VAZIO)
    setEditandoId(null)
    setErro('')
  }

  function salvarProduto() {
    const nome = form.nome.trim()
    if (!nome) {
      setErro('Informe o nome do produto.')
      return
    }
    const payload = {
      nome,
      categoria: form.categoria.trim() || 'Geral',
      unidade: form.unidade.trim() || 'un',
      quantidade: Math.max(0, Number(form.quantidade) || 0),
      minimo: Math.max(0, Number(form.minimo) || 0),
      precoCusto: form.precoCusto ? Number(form.precoCusto) : undefined,
      precoVenda: form.precoVenda ? Number(form.precoVenda) : undefined,
    }
    if (editandoId) {
      atualizarProdutoEstoque(barbeariaId, editandoId, payload)
      setFeedback('Produto atualizado.')
    } else {
      criarProdutoEstoque(barbeariaId, payload)
      setFeedback('Produto cadastrado.')
    }
    resetForm()
    recarregar()
  }

  function iniciarEdicao(produto: ProdutoEstoque) {
    setEditandoId(produto.id)
    setForm({
      nome: produto.nome,
      categoria: produto.categoria || 'Geral',
      unidade: produto.unidade,
      quantidade: String(produto.quantidade),
      minimo: String(produto.minimo),
      precoCusto: produto.precoCusto != null ? String(produto.precoCusto) : '',
      precoVenda: produto.precoVenda != null ? String(produto.precoVenda) : '',
    })
    setErro('')
    setAjusteId(null)
  }

  function confirmarAjuste() {
    if (!ajusteId) return
    const resultado = registrarAjusteEstoque(barbeariaId, {
      produtoId: ajusteId,
      quantidade: Number(ajusteQtd) || 0,
      motivo: ajusteMotivo.trim() || undefined,
    })
    if (!resultado.ok) {
      setErro(resultado.mensagem)
      return
    }
    setFeedback(resultado.mensagem)
    setAjusteId(null)
    setAjusteQtd('0')
    setAjusteMotivo('')
    setErro('')
    recarregar()
  }

  function remover(produto: ProdutoEstoque) {
    if (!window.confirm(`Excluir "${produto.nome}" do inventário?`)) return
    excluirProdutoEstoque(barbeariaId, produto.id)
    setFeedback('Produto removido.')
    if (editandoId === produto.id) resetForm()
    recarregar()
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">Inventário</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Cadastro, ajuste de estoque, vendas com baixa automática e histórico de movimentos.
          </p>
        </div>
        <Button type="button" onClick={() => setVendaAberta(true)}>
          Vender produto
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Itens</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{produtos.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Alertas</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{alertas}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Valor em estoque</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{formatarPreco(valorEstoque)}</p>
        </div>
      </div>

      {feedback ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {feedback}
        </p>
      ) : null}

      <div className="rounded-2xl border border-border bg-card p-4">
        <h3 className="font-heading text-base font-semibold text-foreground">
          {editandoId ? 'Editar produto' : 'Novo produto'}
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            Nome
            <input
              className={classeCampo}
              value={form.nome}
              onChange={(event) => setForm((atual) => ({ ...atual, nome: event.target.value }))}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Categoria
            <input
              className={classeCampo}
              value={form.categoria}
              onChange={(event) => setForm((atual) => ({ ...atual, categoria: event.target.value }))}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Unidade
            <input
              className={classeCampo}
              value={form.unidade}
              onChange={(event) => setForm((atual) => ({ ...atual, unidade: event.target.value }))}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Quantidade
            <input
              className={classeCampo}
              type="number"
              min={0}
              value={form.quantidade}
              onChange={(event) => setForm((atual) => ({ ...atual, quantidade: event.target.value }))}
              disabled={Boolean(editandoId)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Mínimo
            <input
              className={classeCampo}
              type="number"
              min={0}
              value={form.minimo}
              onChange={(event) => setForm((atual) => ({ ...atual, minimo: event.target.value }))}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Custo (R$)
            <input
              className={classeCampo}
              type="number"
              min={0}
              step="0.01"
              value={form.precoCusto}
              onChange={(event) => setForm((atual) => ({ ...atual, precoCusto: event.target.value }))}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Venda (R$)
            <input
              className={classeCampo}
              type="number"
              min={0}
              step="0.01"
              value={form.precoVenda}
              onChange={(event) => setForm((atual) => ({ ...atual, precoVenda: event.target.value }))}
            />
          </label>
        </div>
        {erro ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {erro}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" onClick={salvarProduto}>
            {editandoId ? 'Salvar alterações' : 'Cadastrar'}
          </Button>
          {editandoId ? (
            <Button type="button" variant="outline" onClick={resetForm}>
              Cancelar edição
            </Button>
          ) : null}
        </div>
        {editandoId ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Para mudar quantidade na edição, use Ajuste de estoque na lista.
          </p>
        ) : null}
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading text-base font-semibold text-foreground">Produtos</h3>
          <input
            className={`${classeCampo} max-w-xs`}
            placeholder="Buscar produto…"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </div>

        {filtrados.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Nenhum produto cadastrado ainda.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {filtrados.map((produto) => {
              const status = statusEstoque(produto)
              const ajustando = ajusteId === produto.id
              return (
                <li
                  key={produto.id}
                  className="rounded-xl border border-border/80 bg-background px-3 py-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground">{produto.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {produto.categoria || 'Geral'} · {produto.quantidade} {produto.unidade}
                        {produto.precoVenda != null
                          ? ` · venda ${formatarPreco(produto.precoVenda)}`
                          : ''}
                      </p>
                      <p className={`mt-1 text-xs font-medium ${status.classe}`}>
                        Estoque {status.label}
                        {produto.quantidade <= produto.minimo
                          ? ` (mín. ${produto.minimo})`
                          : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setAjusteId(produto.id)
                          setAjusteQtd('0')
                          setAjusteMotivo('')
                          setErro('')
                        }}
                      >
                        Ajuste
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => iniciarEdicao(produto)}
                      >
                        Editar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => remover(produto)}
                      >
                        Excluir
                      </Button>
                    </div>
                  </div>

                  {ajustando ? (
                    <div className="mt-3 grid gap-2 border-t border-border/60 pt-3 sm:grid-cols-[1fr_2fr_auto]">
                      <label className="flex flex-col gap-1 text-xs">
                        Δ quantidade (+/-)
                        <input
                          className={classeCampo}
                          type="number"
                          value={ajusteQtd}
                          onChange={(event) => setAjusteQtd(event.target.value)}
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-xs">
                        Motivo
                        <input
                          className={classeCampo}
                          value={ajusteMotivo}
                          onChange={(event) => setAjusteMotivo(event.target.value)}
                          placeholder="Entrada, perda, contagem…"
                        />
                      </label>
                      <div className="flex items-end gap-2">
                        <Button type="button" size="sm" onClick={confirmarAjuste}>
                          Aplicar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setAjusteId(null)}
                        >
                          Fechar
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <h3 className="font-heading text-base font-semibold text-foreground">
          Movimentos recentes
        </h3>
        {movimentos.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Sem movimentos ainda.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {movimentos.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 px-3 py-2 text-sm"
              >
                <span className="text-foreground">
                  <span className="font-medium">{item.produtoNome}</span>
                  {' · '}
                  {item.tipo}{' '}
                  {item.tipo === 'saida' || item.tipo === 'venda' ? '-' : '+'}
                  {item.quantidade}
                  {item.observacao ? ` · ${item.observacao}` : ''}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(item.criadoEm).toLocaleString('pt-BR')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <VendaProdutoDialog
        aberto={vendaAberta}
        barbeariaId={barbeariaId}
        profissionais={profissionais}
        onFechar={() => setVendaAberta(false)}
        onVendido={(mensagem) => {
          setFeedback(mensagem)
          recarregar()
        }}
      />
    </section>
  )
}
