import {
  DIAS_RETENCAO_AGENDA_CLIENTES,
  dataLimiteRetencao,
} from '@/constants/retencao'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import type { AgendamentoDetalhado } from '@/models/tipos'
import {
  CHAVE_CLIENTES_MANUAIS,
  CHAVE_CLIENTES_METADADOS,
  type ClienteManual,
  type MetadadosCliente,
} from '@/utils/clientes'
import { removerFotoCliente } from '@/utils/foto-cliente'
import { apenasDigitos } from '@/utils/telefone'

export interface ResumoRetencaoClientesLocal {
  dataLimite: string
  manuaisRemovidos: number
  metadadosRemovidos: number
  fotosRemovidas: number
  manuais: ClienteManual[]
  metadados: Record<string, MetadadosCliente>
}

function gravarJson(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // O painel segue mesmo se o navegador bloquear o armazenamento.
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

/**
 * Remove do localStorage cadastros/metadados/fotos sem atividade recente
 * (última data de agenda ou criadoEm do manual anterior ao prazo de retenção).
 */
export function aplicarRetencaoClientesLocal(
  barbeariaId: string,
  agenda: AgendamentoDetalhado[],
  agora = new Date(),
): ResumoRetencaoClientesLocal {
  const dataLimite = dataLimiteRetencao(agora, DIAS_RETENCAO_AGENDA_CLIENTES)
  const chaveManuais = chaveStorageDaBarbearia(CHAVE_CLIENTES_MANUAIS, barbeariaId)
  const chaveMetadados = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbeariaId)

  const manuais = lerJson<ClienteManual[]>(chaveManuais, [])
  const metadados = lerJson<Record<string, MetadadosCliente>>(chaveMetadados, {})

  const ultimaAgendaPorTelefone = new Map<string, string>()
  for (const item of agenda) {
    const tel = apenasDigitos(item.telefone)
    if (!tel) continue
    const atual = ultimaAgendaPorTelefone.get(tel)
    if (!atual || item.data > atual) ultimaAgendaPorTelefone.set(tel, item.data)
  }

  function atividadeRecente(telefone: string, criadoEmManual?: string): boolean {
    const ultimaAgenda = ultimaAgendaPorTelefone.get(telefone)
    if (ultimaAgenda && ultimaAgenda >= dataLimite) return true
    if (criadoEmManual) {
      const dataCadastro = criadoEmManual.slice(0, 10)
      if (dataCadastro >= dataLimite) return true
    }
    return false
  }

  let manuaisRemovidos = 0
  const manuaisMantidos: ClienteManual[] = []
  for (const manual of manuais) {
    const tel = apenasDigitos(manual.telefone)
    if (!tel || !atividadeRecente(tel, manual.criadoEm)) {
      manuaisRemovidos += 1
      continue
    }
    manuaisMantidos.push(manual)
  }

  let metadadosRemovidos = 0
  const metadadosMantidos: Record<string, MetadadosCliente> = {}
  for (const [telefone, meta] of Object.entries(metadados)) {
    const tel = apenasDigitos(telefone)
    if (!tel || !atividadeRecente(tel)) {
      metadadosRemovidos += 1
      continue
    }
    metadadosMantidos[tel] = meta
  }

  let fotosRemovidas = 0
  if (typeof window !== 'undefined') {
    const candidatosFoto = new Set<string>([
      ...Object.keys(metadados).map((tel) => apenasDigitos(tel)),
      ...manuais.map((item) => apenasDigitos(item.telefone)),
      ...ultimaAgendaPorTelefone.keys(),
    ])
    for (const tel of candidatosFoto) {
      if (!tel || atividadeRecente(tel)) continue
      removerFotoCliente(tel)
      fotosRemovidas += 1
    }
  }

  if (manuaisRemovidos > 0) gravarJson(chaveManuais, manuaisMantidos)
  if (metadadosRemovidos > 0) gravarJson(chaveMetadados, metadadosMantidos)

  return {
    dataLimite,
    manuaisRemovidos,
    metadadosRemovidos,
    fotosRemovidas,
    manuais: manuaisMantidos,
    metadados: metadadosMantidos,
  }
}
