import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { dataLocal } from '@/utils/tempo'

export const CHAVE_CAIXA_ABERTO = 'barbergold-caixa-dia-aberto'
export const EVENTO_CAIXA_ALTERADO = 'barbergold-caixa-alterado'

export function chaveCaixaDoDia(barbeariaId: string, dataIso = dataLocal()): string {
  return chaveStorageDaBarbearia(`${CHAVE_CAIXA_ABERTO}:${dataIso}`, barbeariaId)
}

export function lerCaixaAberto(barbeariaId: string, dataIso = dataLocal()): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(chaveCaixaDoDia(barbeariaId, dataIso)) === '1'
  } catch {
    return false
  }
}

export function gravarCaixaAberto(
  barbeariaId: string,
  aberto: boolean,
  dataIso = dataLocal(),
): void {
  try {
    window.localStorage.setItem(chaveCaixaDoDia(barbeariaId, dataIso), aberto ? '1' : '0')
  } catch {
    // ignora bloqueio de armazenamento
  }
  try {
    window.dispatchEvent(
      new CustomEvent(EVENTO_CAIXA_ALTERADO, {
        detail: { barbeariaId, dataIso, aberto },
      }),
    )
  } catch {
    // ignora ambientes sem CustomEvent
  }
}
