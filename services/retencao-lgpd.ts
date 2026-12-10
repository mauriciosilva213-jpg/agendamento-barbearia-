import {
  DIAS_RETENCAO_AGENDA_CLIENTES,
  dataLimiteRetencao,
} from '@/constants/retencao'
import { limparConfirmacoesWhatsappAnterioresA } from '@/lib/whatsapp-confirmacoes-store'
import { obterRepositorio } from '@/storage'

export interface ResumoRetencaoLgpd {
  diasRetencao: number
  dataLimite: string
  barbeariasProcessadas: number
  agendamentosExcluidos: number
  avaliacoesAnonimizadas: number
  convitesExcluidos: number
  confirmacoesWhatsappExcluidas: number
  detalhes: Array<{
    barbeariaId: string
    agendamentosExcluidos: number
    avaliacoesAnonimizadas: number
    convitesExcluidos: number
  }>
}

export { dataLimiteRetencao }

/**
 * Aplica a política operacional de 30 dias: remove agendamentos vencidos,
 * anonimiza avaliações antigas e limpa convites/confirmações órfãos.
 */
export async function processarRetencaoLgpd(agora = new Date()): Promise<ResumoRetencaoLgpd> {
  const diasRetencao = DIAS_RETENCAO_AGENDA_CLIENTES
  const dataLimite = dataLimiteRetencao(agora, diasRetencao)
  const repositorio = obterRepositorio()
  const barbearias = await repositorio.listarBarbearias()

  let agendamentosExcluidos = 0
  let avaliacoesAnonimizadas = 0
  let convitesExcluidos = 0
  const detalhes: ResumoRetencaoLgpd['detalhes'] = []

  for (const barbearia of barbearias) {
    const agenda = await repositorio.excluirAgendamentosAnterioresA(barbearia.id, dataLimite)
    const avaliacoes = await repositorio.anonimizarAvaliacoesAnterioresA(barbearia.id, dataLimite)
    const convites = await repositorio.excluirConvitesRetornoVencidos(barbearia.id, dataLimite)

    agendamentosExcluidos += agenda.excluidos
    avaliacoesAnonimizadas += avaliacoes.anonimizadas
    convitesExcluidos += convites.excluidos

    if (agenda.excluidos > 0 || avaliacoes.anonimizadas > 0 || convites.excluidos > 0) {
      detalhes.push({
        barbeariaId: barbearia.id,
        agendamentosExcluidos: agenda.excluidos,
        avaliacoesAnonimizadas: avaliacoes.anonimizadas,
        convitesExcluidos: convites.excluidos,
      })
    }
  }

  const confirmacoesWhatsappExcluidas = await limparConfirmacoesWhatsappAnterioresA(dataLimite)

  return {
    diasRetencao,
    dataLimite,
    barbeariasProcessadas: barbearias.length,
    agendamentosExcluidos,
    avaliacoesAnonimizadas,
    convitesExcluidos,
    confirmacoesWhatsappExcluidas,
    detalhes,
  }
}
