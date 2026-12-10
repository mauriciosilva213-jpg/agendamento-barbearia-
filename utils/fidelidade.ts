import { chaveStorageDaBarbearia } from '@/lib/tenant'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { apenasDigitos } from '@/utils/telefone'

export type ModoPontuacao = 'valor' | 'visita'

export type ConfigFidelidade = {
  ativo: boolean
  modoPontuacao: ModoPontuacao
  pontosPorReal: number
  expiracaoDias: string
  pontosClube: boolean
  indicacao: boolean
}

export type RecompensaFidelidade = {
  id: string
  nome: string
  descricao: string
  pontos: number
  descontoReais?: number
  criadoEm: string
}

export type NivelFidelidade = {
  id: string
  nome: string
  pontosMinimos: number
}

export type ResgateFidelidade = {
  id: string
  telefone: string
  clienteNome: string
  recompensaId: string
  recompensaNome: string
  pontos: number
  descontoReais: number
  origem: 'painel' | 'terminal'
  criadoEm: string
  data: string
}

export type ContaFidelidade = {
  id: string
  nome: string
  telefone: string
  pontosGanhos: number
  pontosResgatados: number
  pontos: number
  visitas: number
  gasto: number
  tier: string
}

const CHAVE_PROGRAMA = 'barbergold-fidelidade-programa'
const CHAVE_RECOMPENSAS = 'barbergold-fidelidade-recompensas'
const CHAVE_NIVEIS = 'barbergold-fidelidade-niveis'
const CHAVE_RESGATES = 'barbergold-fidelidade-resgates'

export function configFidelidadePadrao(): ConfigFidelidade {
  return {
    ativo: false,
    modoPontuacao: 'valor',
    pontosPorReal: 1,
    expiracaoDias: '',
    pontosClube: true,
    indicacao: false,
  }
}

export function niveisFidelidadePadrao(): NivelFidelidade[] {
  return [
    { id: 'bronze', nome: 'Bronze', pontosMinimos: 0 },
    { id: 'prata', nome: 'Prata', pontosMinimos: 50 },
    { id: 'ouro', nome: 'Ouro', pontosMinimos: 150 },
  ]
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

export function lerConfigFidelidade(barbeariaId: string): ConfigFidelidade {
  const padrao = configFidelidadePadrao()
  if (typeof window === 'undefined') return padrao
  try {
    const bruto = window.localStorage.getItem(chaveStorageDaBarbearia(CHAVE_PROGRAMA, barbeariaId))
    if (!bruto) return padrao
    if (bruto === '1' || bruto === '0') return { ...padrao, ativo: bruto === '1' }
    const parsed = JSON.parse(bruto) as Partial<ConfigFidelidade>
    return {
      ativo: parsed.ativo === true,
      modoPontuacao: parsed.modoPontuacao === 'visita' ? 'visita' : 'valor',
      pontosPorReal: Math.max(0, Number(parsed.pontosPorReal) || 1),
      expiracaoDias: parsed.expiracaoDias ?? '',
      pontosClube: parsed.pontosClube !== false,
      indicacao: parsed.indicacao === true,
    }
  } catch {
    return padrao
  }
}

export function salvarConfigFidelidade(barbeariaId: string, config: ConfigFidelidade) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_PROGRAMA, barbeariaId),
    JSON.stringify(config),
  )
}

export function lerRecompensasFidelidade(barbeariaId: string): RecompensaFidelidade[] {
  const lista = lerJson<unknown[]>(chaveStorageDaBarbearia(CHAVE_RECOMPENSAS, barbeariaId), [])
  if (!Array.isArray(lista)) return []
  return lista.filter((item): item is RecompensaFidelidade => {
    if (!item || typeof item !== 'object') return false
    const r = item as Partial<RecompensaFidelidade>
    return typeof r.id === 'string' && typeof r.nome === 'string'
  })
}

export function salvarRecompensasFidelidade(
  barbeariaId: string,
  itens: RecompensaFidelidade[],
) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_RECOMPENSAS, barbeariaId),
    JSON.stringify(itens),
  )
}

export function lerNiveisFidelidade(barbeariaId: string): NivelFidelidade[] {
  const lista = lerJson<unknown[]>(chaveStorageDaBarbearia(CHAVE_NIVEIS, barbeariaId), [])
  if (!Array.isArray(lista) || lista.length === 0) return niveisFidelidadePadrao()
  const niveis = lista.filter((item): item is NivelFidelidade => {
    if (!item || typeof item !== 'object') return false
    const n = item as Partial<NivelFidelidade>
    return typeof n.id === 'string' && typeof n.nome === 'string'
  })
  return niveis.length > 0
    ? [...niveis].sort((a, b) => a.pontosMinimos - b.pontosMinimos)
    : niveisFidelidadePadrao()
}

export function salvarNiveisFidelidade(barbeariaId: string, niveis: NivelFidelidade[]) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_NIVEIS, barbeariaId),
    JSON.stringify(niveis),
  )
}

export function lerResgatesFidelidade(barbeariaId: string): ResgateFidelidade[] {
  const lista = lerJson<unknown[]>(chaveStorageDaBarbearia(CHAVE_RESGATES, barbeariaId), [])
  if (!Array.isArray(lista)) return []
  return lista.filter((item): item is ResgateFidelidade => {
    if (!item || typeof item !== 'object') return false
    const r = item as Partial<ResgateFidelidade>
    return typeof r.id === 'string' && typeof r.telefone === 'string'
  })
}

export function salvarResgatesFidelidade(barbeariaId: string, itens: ResgateFidelidade[]) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_RESGATES, barbeariaId),
    JSON.stringify(itens.slice(0, 500)),
  )
}

export function pontosPorAtendimento(
  preco: number,
  config: ConfigFidelidade,
): number {
  if (!config.ativo) return 0
  if (config.modoPontuacao === 'visita') {
    return Math.max(1, Math.round(config.pontosPorReal) || 1)
  }
  return Math.max(0, Math.floor(Number(preco || 0) * Math.max(0, config.pontosPorReal)))
}

export function tierPorPontos(pontos: number, niveis: NivelFidelidade[]): string {
  const ordenados = [...niveis].sort((a, b) => a.pontosMinimos - b.pontosMinimos)
  let atual = ordenados[0]?.nome || 'Bronze'
  for (const nivel of ordenados) {
    if (pontos >= nivel.pontosMinimos) atual = nivel.nome
  }
  return atual
}

export function montarContasFidelidade(params: {
  agenda: AgendamentoDetalhado[]
  config: ConfigFidelidade
  resgates: ResgateFidelidade[]
  niveis: NivelFidelidade[]
}): ContaFidelidade[] {
  const { agenda, config, resgates, niveis } = params
  const mapa = new Map<string, ContaFidelidade>()

  for (const item of agenda) {
    if (item.status !== 'Concluído') continue
    const telefone = apenasDigitos(item.telefone)
    if (!telefone) continue
    const ganho = pontosPorAtendimento(Number(item.preco || 0), config)
    const atual = mapa.get(telefone)
    if (atual) {
      atual.pontosGanhos += ganho
      atual.visitas += 1
      atual.gasto += Number(item.preco || 0)
      if (item.clienteNome) atual.nome = item.clienteNome
    } else {
      mapa.set(telefone, {
        id: telefone,
        nome: item.clienteNome,
        telefone: item.telefone,
        pontosGanhos: ganho,
        pontosResgatados: 0,
        pontos: 0,
        visitas: 1,
        gasto: Number(item.preco || 0),
        tier: 'Bronze',
      })
    }
  }

  for (const resgate of resgates) {
    const telefone = apenasDigitos(resgate.telefone)
    const conta = mapa.get(telefone)
    if (conta) {
      conta.pontosResgatados += resgate.pontos
    } else {
      mapa.set(telefone, {
        id: telefone,
        nome: resgate.clienteNome,
        telefone: resgate.telefone,
        pontosGanhos: 0,
        pontosResgatados: resgate.pontos,
        pontos: 0,
        visitas: 0,
        gasto: 0,
        tier: 'Bronze',
      })
    }
  }

  return Array.from(mapa.values())
    .map((conta) => {
      const pontos = Math.max(0, conta.pontosGanhos - conta.pontosResgatados)
      return {
        ...conta,
        pontos,
        tier: tierPorPontos(pontos, niveis),
      }
    })
    .sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome, 'pt-BR'))
}

export function resgatarRecompensaFidelidade(
  barbeariaId: string,
  entrada: {
    telefone: string
    clienteNome: string
    recompensa: RecompensaFidelidade
    origem?: 'painel' | 'terminal'
    pontosDisponiveis: number
  },
): { ok: true; resgate: ResgateFidelidade } | { ok: false; mensagem: string } {
  const telefone = apenasDigitos(entrada.telefone)
  if (!telefone) return { ok: false, mensagem: 'Informe o telefone do cliente.' }
  if (entrada.pontosDisponiveis < entrada.recompensa.pontos) {
    return {
      ok: false,
      mensagem: `Pontos insuficientes. Saldo: ${entrada.pontosDisponiveis}.`,
    }
  }
  const agora = new Date()
  const resgate: ResgateFidelidade = {
    id: `resg-${agora.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    telefone,
    clienteNome: entrada.clienteNome.trim() || 'Cliente',
    recompensaId: entrada.recompensa.id,
    recompensaNome: entrada.recompensa.nome,
    pontos: entrada.recompensa.pontos,
    descontoReais: Number(entrada.recompensa.descontoReais || 0),
    origem: entrada.origem ?? 'painel',
    criadoEm: agora.toISOString(),
    data: agora.toISOString().slice(0, 10),
  }
  salvarResgatesFidelidade(barbeariaId, [resgate, ...lerResgatesFidelidade(barbeariaId)])
  return { ok: true, resgate }
}

export function criarIdFidelidade(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}
