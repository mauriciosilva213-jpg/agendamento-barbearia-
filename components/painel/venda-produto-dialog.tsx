'use client'

import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import type { Profissional } from '@/models/tipos'
import {
  lerProdutosEstoque,
  registrarVendaProduto,
  type ProdutoEstoque,
} from '@/utils/estoque'
import { formatarPreco } from '@/utils/tempo'

export function VendaProdutoDialog({
  aberto,
  barbeariaId,
  profissionais = [],
  profissionalIdInicial,
  agendamentoId,
  onFechar,
  onVendido,
}: {
  aberto: boolean
  barbeariaId: string
  profissionais?: Profissional[]
  profissionalIdInicial?: string
  agendamentoId?: string
  onFechar: () => void
  onVendido?: (mensagem: string) => void
}) {
  const [produtos, setProdutos] = useState<ProdutoEstoque[]>([])
  const [produtoId, setProdutoId] = useState('')
  const [quantidade, setQuantidade] = useState('1')
  const [profissionalId, setProfissionalId] = useState(profissionalIdInicial ?? '')
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!aberto) return
    setProdutos(lerProdutosEstoque(barbeariaId).filter((item) => item.quantidade > 0))
    setProdutoId('')
    setQuantidade('1')
    setProfissionalId(profissionalIdInicial ?? '')
    setErro('')
  }, [aberto, barbeariaId, profissionalIdInicial])

  const produto = useMemo(
    () => produtos.find((item) => item.id === produtoId),
    [produtos, produtoId],
  )
  const profissionaisAtivos = profissionais.filter((item) => item.ativo !== false)

  if (!aberto) return null

  function confirmar() {
    if (!produtoId) {
      setErro('Escolha um produto.')
      return
    }
    const pro = profissionaisAtivos.find((item) => item.id === profissionalId)
    const resultado = registrarVendaProduto(barbeariaId, {
      produtoId,
      quantidade: Number(quantidade) || 1,
      valorUnitario: produto?.precoVenda,
      profissionalId: pro?.id,
      profissionalNome: pro?.nome,
      agendamentoId,
    })
    if (!resultado.ok) {
      setErro(resultado.mensagem)
      return
    }
    onVendido?.(
      `Venda registrada: ${resultado.venda.quantidade}× ${resultado.venda.produtoNome} (${formatarPreco(resultado.venda.valorTotal)}).`,
    )
    onFechar()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-venda-produto"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl">
        <h2 id="titulo-venda-produto" className="font-heading text-lg font-bold text-foreground">
          Venda de produto
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Baixa automática no estoque e registro no financeiro do período.
        </p>

        <div className="mt-4 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Produto
            <select
              className={classeCampo}
              value={produtoId}
              onChange={(event) => setProdutoId(event.target.value)}
            >
              <option value="">Selecione</option>
              {produtos.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome} · {item.quantidade} {item.unidade}
                  {item.precoVenda != null ? ` · ${formatarPreco(item.precoVenda)}` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Quantidade
            <input
              className={classeCampo}
              type="number"
              min={1}
              max={produto?.quantidade ?? 99}
              value={quantidade}
              onChange={(event) => setQuantidade(event.target.value)}
            />
          </label>

          {profissionaisAtivos.length > 0 ? (
            <label className="flex flex-col gap-1 text-sm">
              Profissional (opcional)
              <select
                className={classeCampo}
                value={profissionalId}
                onChange={(event) => setProfissionalId(event.target.value)}
              >
                <option value="">Balcão</option>
                {profissionaisAtivos.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {produto ? (
            <p className="text-sm text-muted-foreground">
              Total estimado:{' '}
              <strong className="text-foreground">
                {formatarPreco((produto.precoVenda ?? 0) * Math.max(1, Number(quantidade) || 1))}
              </strong>
            </p>
          ) : null}

          {erro ? (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="button" onClick={confirmar} disabled={produtos.length === 0}>
            Confirmar venda
          </Button>
        </div>
      </div>
    </div>
  )
}
