import type { AgendamentoDetalhado } from '@/models/tipos'
import { apenasDigitos } from '@/utils/telefone'
import { dataLocal } from '@/utils/tempo'

export type UrgenciaRitmo = 'atrasado' | 'na-hora' | 'em-breve'

export interface ClienteRitmoInteligente {
  chave: string
  nome: string
  telefone: string
  ultimoServico: string
  ultimoProfissional: string
  ultimoServicoId: string
  ultimoProfissionalId: string
  ultimaData: string
  totalVisitas: number
  ritmoMedioDias: number
  diasDesdeUltimo: number
  urgencia: UrgenciaRitmo
}

function diasEntre(dataInicioIso: string, dataFimIso: string): number {
  const [a1, m1, d1] = dataInicioIso.split('-').map(Number)
  const [a2, m2, d2] = dataFimIso.split('-').map(Number)
  const t1 = Date.UTC(a1, (m1 || 1) - 1, d1 || 1)
  const t2 = Date.UTC(a2, (m2 || 1) - 1, d2 || 1)
  return Math.round((t2 - t1) / 86_400_000)
}

/**
 * Calcula o ritmo individual de visitas de cada cliente recorrente (2+ datas distintas)
 * e retorna quem está na janela ideal de retorno ou atrasado (sem agendamento futuro).
 */
export function calcularRitmoClientes(
  agenda: AgendamentoDetalhado[],
  hojeIso: string = dataLocal(),
): ClienteRitmoInteligente[] {
  const porTelefone = new Map<string, AgendamentoDetalhado[]>()

  for (const item of agenda) {
    if (item.status === 'Cancelado') continue
    const digitos = apenasDigitos(item.telefone)
    if (digitos.length < 10) continue
    const lista = porTelefone.get(digitos)
    if (lista) lista.push(item)
    else porTelefone.set(digitos, [item])
  }

  const resultado: ClienteRitmoInteligente[] = []

  for (const [chave, itens] of porTelefone.entries()) {
    const temFuturo = itens.some((item) => item.status === 'Agendado' && item.data >= hojeIso)
    if (temFuturo) continue

    const passados = itens
      .filter((item) => item.data <= hojeIso)
      .sort((a, b) => a.data.localeCompare(b.data))

    // Agrupa por data única para não distorcer com 2 serviços no mesmo dia
    const datasUnicas: string[] = []
    for (const item of passados) {
      if (datasUnicas[datasUnicas.length - 1] !== item.data) {
        datasUnicas.push(item.data)
      }
    }
    if (datasUnicas.length < 2) continue

    let somaIntervalos = 0
    for (let i = 1; i < datasUnicas.length; i += 1) {
      somaIntervalos += Math.max(1, diasEntre(datasUnicas[i - 1], datasUnicas[i]))
    }
    const ritmoMedioDias = Math.max(5, Math.round(somaIntervalos / (datasUnicas.length - 1)))
    const ultimo = passados[passados.length - 1]
    const diasDesdeUltimo = diasEntre(ultimo.data, hojeIso)

    let urgencia: UrgenciaRitmo | null = null
    if (diasDesdeUltimo > ritmoMedioDias + 2) {
      urgencia = 'atrasado'
    } else if (diasDesdeUltimo >= ritmoMedioDias - 3) {
      urgencia = 'na-hora'
    } else if (diasDesdeUltimo >= ritmoMedioDias - 7) {
      urgencia = 'em-breve'
    }

    if (!urgencia) continue

    resultado.push({
      chave,
      nome: ultimo.clienteNome,
      telefone: ultimo.telefone,
      ultimoServico: ultimo.servicoNome,
      ultimoProfissional: ultimo.profissionalNome,
      ultimoServicoId: ultimo.servicoId,
      ultimoProfissionalId: ultimo.profissionalId,
      ultimaData: ultimo.data,
      totalVisitas: datasUnicas.length,
      ritmoMedioDias,
      diasDesdeUltimo,
      urgencia,
    })
  }

  const ordemUrgencia: Record<UrgenciaRitmo, number> = {
    'na-hora': 0,
    atrasado: 1,
    'em-breve': 2,
  }

  return resultado.sort(
    (a, b) =>
      ordemUrgencia[a.urgencia] - ordemUrgencia[b.urgencia] ||
      b.diasDesdeUltimo - b.ritmoMedioDias - (a.diasDesdeUltimo - a.ritmoMedioDias),
  )
}

export function montarLinkWhatsappRitmo(
  cliente: ClienteRitmoInteligente,
  barbeariaNome: string,
  barbeariaSlug: string,
): string | null {
  const digitos = apenasDigitos(cliente.telefone)
  if (digitos.length < 10) return null
  const numero = digitos.startsWith('55') ? digitos : `55${digitos}`
  const primeiroNome = cliente.nome.trim().split(/\s+/)[0] || cliente.nome
  const origem = typeof window !== 'undefined' ? window.location.origin : ''
  const qs = new URLSearchParams({
    servico: cliente.ultimoServicoId,
    profissional: cliente.ultimoProfissionalId,
  })
  const link = origem ? `${origem}/b/${barbeariaSlug}/agendar?${qs.toString()}` : ''
  const texto = `Olá, ${primeiroNome}! Tudo bem? Faz ${cliente.diasDesdeUltimo} dias desde seu último ${cliente.ultimoServico} na ${barbeariaNome}. Quer garantir seu horário com ${cliente.ultimoProfissional}?${link ? ` ${link}` : ''}`
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}
