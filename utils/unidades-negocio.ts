import { chaveStorageDaBarbearia } from '@/lib/tenant'

import { enderecoLocalVazio, type EnderecoLocalNegocio } from '@/utils/meu-negocio'

export type UnidadeNegocio = {
  id: string
  nome: string
  telefone: string
  local: EnderecoLocalNegocio
}

const CHAVE_UNIDADES = 'barbergold-unidades'

export function unidadeNegocioVazia(): UnidadeNegocio {
  return {
    id: '',
    nome: '',
    telefone: '',
    local: enderecoLocalVazio(),
  }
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

export function lerUnidadesNegocio(barbeariaId: string): UnidadeNegocio[] {
  const chave = chaveStorageDaBarbearia(CHAVE_UNIDADES, barbeariaId)
  const salvo = lerJson<unknown>(chave, [])
  if (!Array.isArray(salvo)) return []
  return salvo.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const bruto = item as Partial<UnidadeNegocio>
    const nome = bruto.nome?.trim() ?? ''
    if (!nome) return []
    const local = bruto.local
    return [
      {
        id: bruto.id?.trim() || `unidade-${nome}`,
        nome,
        telefone: bruto.telefone?.trim() ?? '',
        local: { ...enderecoLocalVazio(), ...(local ?? {}) },
      },
    ]
  })
}

export function gravarUnidadesNegocio(barbeariaId: string, unidades: UnidadeNegocio[]) {
  const chave = chaveStorageDaBarbearia(CHAVE_UNIDADES, barbeariaId)
  try {
    window.localStorage.setItem(chave, JSON.stringify(unidades))
  } catch {
    // ignora cota do navegador
  }
}
