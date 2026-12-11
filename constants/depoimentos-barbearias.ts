/**
 * Relatos autorizados de barbearias sobre a BarberGold.
 * Inclua um item para ele aparecer em /para-barbearias#experiencias.
 */
export interface DepoimentoBarbearia {
  id: string
  texto: string
  responsavel: string
  /** Nome do estabelecimento, exibido abaixo do responsável. */
  estabelecimento: string
  cidade: string
  /** Nota de 1 a 5. Sem valor, o card mostra 5 estrelas. */
  nota?: number
  /** Caminho público da foto, ex.: /depoimentos/foto.jpg */
  foto?: string
}

export const DEPOIMENTOS_BARBEARIAS: DepoimentoBarbearia[] = []
