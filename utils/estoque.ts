import { chaveStorageDaBarbearia } from '@/lib/tenant'

export const CHAVE_ESTOQUE_PRODUTOS = 'barbergold-estoque-produtos'
export const CHAVE_ESTOQUE_MARCAS = 'barbergold-estoque-marcas'
export const CHAVE_ESTOQUE_MOVIMENTOS = 'barbergold-estoque-movimentos'
export const CHAVE_ESTOQUE_VENDAS = 'barbergold-estoque-vendas'

export type ProdutoEstoque = {
  id: string
  nome: string
  categoria?: string
  marcaId?: string
  marcaNome?: string
  quantidade: number
  minimo: number
  unidade: string
  precoCusto?: number
  precoVenda?: number
  comissaoPercentual?: number
  criadoEm: string
  atualizadoEm: string
}

export type MarcaEstoque = {
  id: string
  nome: string
  criadoEm: string
}

export type TipoMovimentoEstoque = 'entrada' | 'saida' | 'ajuste' | 'venda'

export type MovimentoEstoque = {
  id: string
  produtoId: string
  produtoNome: string
  tipo: TipoMovimentoEstoque
  quantidade: number
  saldoApos: number
  observacao?: string
  criadoEm: string
}

export type VendaProduto = {
  id: string
  produtoId: string
  produtoNome: string
  quantidade: number
  valorUnitario: number
  valorTotal: number
  profissionalId?: string
  profissionalNome?: string
  agendamentoId?: string
  criadoEm: string
  data: string
}

function lerJson<T>(chave: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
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
    // ignora bloqueio de armazenamento
  }
}

export function chaveProdutosEstoque(barbeariaId: string): string {
  return chaveStorageDaBarbearia(CHAVE_ESTOQUE_PRODUTOS, barbeariaId)
}

export function chaveMarcasEstoque(barbeariaId: string): string {
  return chaveStorageDaBarbearia(CHAVE_ESTOQUE_MARCAS, barbeariaId)
}

export function chaveMovimentosEstoque(barbeariaId: string): string {
  return chaveStorageDaBarbearia(CHAVE_ESTOQUE_MOVIMENTOS, barbeariaId)
}

export function chaveVendasEstoque(barbeariaId: string): string {
  return chaveStorageDaBarbearia(CHAVE_ESTOQUE_VENDAS, barbeariaId)
}

export function lerProdutosEstoque(barbeariaId: string): ProdutoEstoque[] {
  const lista = lerJson<unknown[]>(chaveProdutosEstoque(barbeariaId), [])
  if (!Array.isArray(lista)) return []
  return lista.filter((item): item is ProdutoEstoque => {
    if (!item || typeof item !== 'object') return false
    const p = item as Partial<ProdutoEstoque>
    return typeof p.id === 'string' && typeof p.nome === 'string'
  })
}

export function gravarProdutosEstoque(barbeariaId: string, produtos: ProdutoEstoque[]) {
  gravarJson(chaveProdutosEstoque(barbeariaId), produtos)
}

export function lerMarcasEstoque(barbeariaId: string): MarcaEstoque[] {
  const lista = lerJson<unknown[]>(chaveMarcasEstoque(barbeariaId), [])
  if (!Array.isArray(lista)) return []
  return lista.filter((item): item is MarcaEstoque => {
    if (!item || typeof item !== 'object') return false
    const m = item as Partial<MarcaEstoque>
    return typeof m.id === 'string' && typeof m.nome === 'string'
  })
}

export function gravarMarcasEstoque(barbeariaId: string, marcas: MarcaEstoque[]) {
  gravarJson(chaveMarcasEstoque(barbeariaId), marcas)
}

export function lerMovimentosEstoque(barbeariaId: string): MovimentoEstoque[] {
  const lista = lerJson<unknown[]>(chaveMovimentosEstoque(barbeariaId), [])
  if (!Array.isArray(lista)) return []
  return lista.filter((item): item is MovimentoEstoque => {
    if (!item || typeof item !== 'object') return false
    const m = item as Partial<MovimentoEstoque>
    return typeof m.id === 'string' && typeof m.produtoId === 'string'
  })
}

export function gravarMovimentosEstoque(barbeariaId: string, movimentos: MovimentoEstoque[]) {
  gravarJson(chaveMovimentosEstoque(barbeariaId), movimentos.slice(0, 500))
}

export function lerVendasEstoque(barbeariaId: string): VendaProduto[] {
  const lista = lerJson<unknown[]>(chaveVendasEstoque(barbeariaId), [])
  if (!Array.isArray(lista)) return []
  return lista.filter((item): item is VendaProduto => {
    if (!item || typeof item !== 'object') return false
    const v = item as Partial<VendaProduto>
    return typeof v.id === 'string' && typeof v.produtoId === 'string'
  })
}

export function gravarVendasEstoque(barbeariaId: string, vendas: VendaProduto[]) {
  gravarJson(chaveVendasEstoque(barbeariaId), vendas.slice(0, 500))
}

export function criarIdEstoque(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function criarProdutoEstoque(
  barbeariaId: string,
  entrada: {
    nome: string
    categoria?: string
    unidade?: string
    quantidade?: number
    minimo?: number
    precoCusto?: number
    precoVenda?: number
    marcaId?: string
    marcaNome?: string
  },
): ProdutoEstoque {
  const agora = new Date().toISOString()
  const quantidade = Math.max(0, Math.round(entrada.quantidade ?? 0))
  const produto: ProdutoEstoque = {
    id: criarIdEstoque('prod'),
    nome: entrada.nome.trim(),
    categoria: (entrada.categoria ?? 'Geral').trim() || 'Geral',
    marcaId: entrada.marcaId,
    marcaNome: entrada.marcaNome,
    quantidade,
    minimo: Math.max(0, Math.round(entrada.minimo ?? 0)),
    unidade: (entrada.unidade ?? 'un').trim() || 'un',
    precoCusto: entrada.precoCusto,
    precoVenda: entrada.precoVenda,
    criadoEm: agora,
    atualizadoEm: agora,
  }
  gravarProdutosEstoque(barbeariaId, [produto, ...lerProdutosEstoque(barbeariaId)])
  if (quantidade > 0) {
    const movimento: MovimentoEstoque = {
      id: criarIdEstoque('mov'),
      produtoId: produto.id,
      produtoNome: produto.nome,
      tipo: 'entrada',
      quantidade,
      saldoApos: quantidade,
      observacao: 'Cadastro inicial',
      criadoEm: agora,
    }
    gravarMovimentosEstoque(barbeariaId, [movimento, ...lerMovimentosEstoque(barbeariaId)])
  }
  return produto
}

export function atualizarProdutoEstoque(
  barbeariaId: string,
  produtoId: string,
  patch: Partial<
    Pick<
      ProdutoEstoque,
      | 'nome'
      | 'categoria'
      | 'unidade'
      | 'minimo'
      | 'precoCusto'
      | 'precoVenda'
      | 'marcaId'
      | 'marcaNome'
      | 'comissaoPercentual'
    >
  >,
): { ok: true; produto: ProdutoEstoque } | { ok: false; mensagem: string } {
  const produtos = lerProdutosEstoque(barbeariaId)
  const indice = produtos.findIndex((item) => item.id === produtoId)
  if (indice < 0) return { ok: false, mensagem: 'Produto não encontrado.' }
  const atual = produtos[indice]
  const atualizado: ProdutoEstoque = {
    ...atual,
    ...patch,
    nome: patch.nome?.trim() || atual.nome,
    categoria: patch.categoria?.trim() || atual.categoria || 'Geral',
    unidade: patch.unidade?.trim() || atual.unidade,
    minimo:
      patch.minimo != null ? Math.max(0, Math.round(patch.minimo)) : atual.minimo,
    atualizadoEm: new Date().toISOString(),
  }
  const proxima = [...produtos]
  proxima[indice] = atualizado
  gravarProdutosEstoque(barbeariaId, proxima)
  return { ok: true, produto: atualizado }
}

export function excluirProdutoEstoque(barbeariaId: string, produtoId: string) {
  gravarProdutosEstoque(
    barbeariaId,
    lerProdutosEstoque(barbeariaId).filter((item) => item.id !== produtoId),
  )
}

export function registrarAjusteEstoque(
  barbeariaId: string,
  entrada: {
    produtoId: string
    quantidade: number
    motivo?: string
  },
): { ok: true; produto: ProdutoEstoque; mensagem: string } | { ok: false; mensagem: string } {
  const produtos = lerProdutosEstoque(barbeariaId)
  const produto = produtos.find((item) => item.id === entrada.produtoId)
  if (!produto) return { ok: false, mensagem: 'Produto não encontrado.' }
  const delta = Math.round(entrada.quantidade)
  if (delta === 0) return { ok: false, mensagem: 'Informe uma variação diferente de zero.' }
  const novaQtd = produto.quantidade + delta
  if (novaQtd < 0) {
    return { ok: false, mensagem: `Estoque insuficiente. Disponível: ${produto.quantidade}.` }
  }
  const tipo: TipoMovimentoEstoque = delta > 0 ? 'entrada' : 'saida'
  const ajuste = ajustarQuantidadeProduto(
    barbeariaId,
    produto.id,
    novaQtd,
    tipo,
    entrada.motivo?.trim() || 'Ajuste manual',
  )
  if (!ajuste.ok) return ajuste
  return {
    ok: true,
    produto: ajuste.produto,
    mensagem: `Estoque de ${produto.nome} atualizado para ${ajuste.produto.quantidade} ${ajuste.produto.unidade}.`,
  }
}

export function ajustarQuantidadeProduto(
  barbeariaId: string,
  produtoId: string,
  novaQuantidade: number,
  tipo: TipoMovimentoEstoque = 'ajuste',
  observacao?: string,
): { ok: true; produto: ProdutoEstoque } | { ok: false; mensagem: string } {
  const produtos = lerProdutosEstoque(barbeariaId)
  const indice = produtos.findIndex((item) => item.id === produtoId)
  if (indice < 0) return { ok: false, mensagem: 'Produto não encontrado.' }
  const qtd = Math.max(0, Math.round(novaQuantidade))
  const atual = produtos[indice]
  const atualizado: ProdutoEstoque = {
    ...atual,
    quantidade: qtd,
    atualizadoEm: new Date().toISOString(),
  }
  const proximaLista = [...produtos]
  proximaLista[indice] = atualizado
  gravarProdutosEstoque(barbeariaId, proximaLista)

  const delta = qtd - atual.quantidade
  const movimento: MovimentoEstoque = {
    id: criarIdEstoque('mov'),
    produtoId: atual.id,
    produtoNome: atual.nome,
    tipo: delta === 0 ? 'ajuste' : tipo,
    quantidade: Math.abs(delta) || qtd,
    saldoApos: qtd,
    observacao,
    criadoEm: new Date().toISOString(),
  }
  gravarMovimentosEstoque(barbeariaId, [movimento, ...lerMovimentosEstoque(barbeariaId)])
  return { ok: true, produto: atualizado }
}

export function registrarVendaProduto(
  barbeariaId: string,
  entrada: {
    produtoId: string
    quantidade: number
    valorUnitario?: number
    profissionalId?: string
    profissionalNome?: string
    agendamentoId?: string
    data?: string
  },
): { ok: true; venda: VendaProduto } | { ok: false; mensagem: string } {
  const produtos = lerProdutosEstoque(barbeariaId)
  const produto = produtos.find((item) => item.id === entrada.produtoId)
  if (!produto) return { ok: false, mensagem: 'Produto não encontrado.' }
  const qtd = Math.max(1, Math.round(entrada.quantidade))
  if (produto.quantidade < qtd) {
    return { ok: false, mensagem: `Estoque insuficiente. Disponível: ${produto.quantidade}.` }
  }
  const unitario =
    entrada.valorUnitario ??
    (Number.isFinite(produto.precoVenda) ? Number(produto.precoVenda) : 0)
  const agora = new Date()
  const venda: VendaProduto = {
    id: criarIdEstoque('venda'),
    produtoId: produto.id,
    produtoNome: produto.nome,
    quantidade: qtd,
    valorUnitario: unitario,
    valorTotal: unitario * qtd,
    profissionalId: entrada.profissionalId,
    profissionalNome: entrada.profissionalNome,
    agendamentoId: entrada.agendamentoId,
    criadoEm: agora.toISOString(),
    data: entrada.data ?? agora.toISOString().slice(0, 10),
  }

  const ajuste = ajustarQuantidadeProduto(
    barbeariaId,
    produto.id,
    produto.quantidade - qtd,
    'venda',
    `Venda ${venda.id}`,
  )
  if (!ajuste.ok) return ajuste

  gravarVendasEstoque(barbeariaId, [venda, ...lerVendasEstoque(barbeariaId)])
  return { ok: true, venda }
}

export function receitaProdutosNoPeriodo(
  barbeariaId: string,
  inicio: string,
  fim: string,
): number {
  return lerVendasEstoque(barbeariaId)
    .filter((item) => item.data >= inicio && item.data <= fim)
    .reduce((soma, item) => soma + Number(item.valorTotal || 0), 0)
}

export function vendasNoPeriodo(
  barbeariaId: string,
  inicio: string,
  fim: string,
): VendaProduto[] {
  return lerVendasEstoque(barbeariaId).filter(
    (item) => item.data >= inicio && item.data <= fim,
  )
}
