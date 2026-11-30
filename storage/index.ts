import { criarRepositorioLocal } from '@/storage/local'
import type { Repositorio } from '@/storage/repositorio'

let atual: Repositorio | null = null

export function obterRepositorio(): Repositorio {
  if (!atual) atual = criarRepositorioLocal()
  return atual
}

export function definirRepositorio(repositorio: Repositorio) {
  atual = repositorio
}

export function limparRepositorio() {
  atual = null
}
