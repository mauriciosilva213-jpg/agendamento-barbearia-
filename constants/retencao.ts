import { dataLocal } from '@/utils/tempo'

/** Prazo operacional padrão da política de privacidade (agenda e cadastro/histórico de clientes). */
export const DIAS_RETENCAO_AGENDA_CLIENTES = 30

/** Data AAAA-MM-DD a partir da qual os registros ainda são mantidos (hoje − N dias). */
export function dataLimiteRetencao(
  agora = new Date(),
  dias = DIAS_RETENCAO_AGENDA_CLIENTES,
): string {
  const base = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  base.setDate(base.getDate() - Math.max(0, Math.round(dias)))
  return dataLocal(base)
}
