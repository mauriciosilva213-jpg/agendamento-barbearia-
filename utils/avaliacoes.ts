import { chaveStorageDaBarbearia } from '@/lib/tenant'
import type { AgendamentoDetalhado } from '@/models/tipos'

export const CHAVE_AVALIACOES_CLIENTES = 'barbergold-avaliacoes-clientes'
export const EVENTO_AVALIACOES_ALTERADAS = 'barbergold-avaliacoes-alteradas'

export interface AvaliacaoCliente {
  id: string
  agendamentoId?: string
  clienteNome: string
  telefone?: string
  profissionalId: string
  profissionalNome: string
  /** Nota de 1 a 5. */
  nota: number
  comentario: string
  /** Data do atendimento no formato AAAA-MM-DD. */
  dataAtendimento: string
  criadoEm: string
  /** Marcação de simulação local (pesquisa WhatsApp). */
  ficticio?: boolean
  origem?: 'app' | 'whatsapp' | 'simulacao'
}

function dataValida(valor: unknown): string | null {
  if (typeof valor !== 'string') return null
  const limpo = valor.trim().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpo)) return null
  const [ano, mes, dia] = limpo.split('-').map(Number)
  const data = new Date(ano, mes - 1, dia)
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
    return null
  }
  return limpo
}

function notaValida(valor: unknown): number | null {
  const numero = typeof valor === 'number' ? valor : Number(valor)
  if (!Number.isFinite(numero)) return null
  const arredondada = Math.round(numero)
  if (arredondada < 1 || arredondada > 5) return null
  return arredondada
}

export function normalizarAvaliacao(bruto: unknown): AvaliacaoCliente | null {
  if (!bruto || typeof bruto !== 'object') return null
  const item = bruto as Record<string, unknown>
  const id = typeof item.id === 'string' ? item.id.trim() : ''
  const clienteNome = typeof item.clienteNome === 'string' ? item.clienteNome.trim() : ''
  const profissionalId =
    typeof item.profissionalId === 'string' ? item.profissionalId.trim() : ''
  const profissionalNome =
    typeof item.profissionalNome === 'string' ? item.profissionalNome.trim() : ''
  const nota = notaValida(item.nota)
  const dataAtendimento = dataValida(item.dataAtendimento)
  if (!id || !clienteNome || !profissionalId || !profissionalNome || nota === null || !dataAtendimento) {
    return null
  }

  const origem =
    item.origem === 'app' || item.origem === 'whatsapp' || item.origem === 'simulacao'
      ? item.origem
      : undefined

  return {
    id,
    agendamentoId:
      typeof item.agendamentoId === 'string' && item.agendamentoId.trim()
        ? item.agendamentoId.trim()
        : undefined,
    clienteNome,
    telefone:
      typeof item.telefone === 'string' && item.telefone.trim()
        ? item.telefone.trim()
        : undefined,
    profissionalId,
    profissionalNome,
    nota,
    comentario: typeof item.comentario === 'string' ? item.comentario.trim() : '',
    dataAtendimento,
    criadoEm:
      typeof item.criadoEm === 'string' && item.criadoEm.trim()
        ? item.criadoEm.trim()
        : `${dataAtendimento}T00:00:00`,
    ficticio: item.ficticio === true,
    origem,
  }
}

export function lerAvaliacoes(bruto: unknown): AvaliacaoCliente[] {
  if (!Array.isArray(bruto)) return []
  const lista: AvaliacaoCliente[] = []
  for (const item of bruto) {
    const normalizada = normalizarAvaliacao(item)
    if (normalizada) lista.push(normalizada)
  }
  return lista
}

export function filtrarAvaliacoes(
  avaliacoes: AvaliacaoCliente[],
  opcoes: {
    profissionalId?: string
    de?: string
    ate?: string
  },
): AvaliacaoCliente[] {
  const profissionalId = (opcoes.profissionalId ?? 'todos').trim()
  const de = dataValida(opcoes.de)
  const ate = dataValida(opcoes.ate)

  return avaliacoes
    .filter((item) => {
      if (profissionalId && profissionalId !== 'todos' && item.profissionalId !== profissionalId) {
        return false
      }
      if (de && item.dataAtendimento < de) return false
      if (ate && item.dataAtendimento > ate) return false
      return true
    })
    .sort((a, b) => {
      const porData = b.dataAtendimento.localeCompare(a.dataAtendimento)
      if (porData !== 0) return porData
      return b.criadoEm.localeCompare(a.criadoEm)
    })
}

export function inicioDoMesAtual(agora = new Date()): string {
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-01`
}

function dispararAvaliacoes(barbeariaId: string) {
  try {
    window.dispatchEvent(
      new CustomEvent(EVENTO_AVALIACOES_ALTERADAS, { detail: { barbeariaId } }),
    )
  } catch {
    // ignora
  }
}

export function lerAvaliacoesLocais(barbeariaId: string): AvaliacaoCliente[] {
  if (typeof window === 'undefined') return []
  try {
    const bruto = window.localStorage.getItem(
      chaveStorageDaBarbearia(CHAVE_AVALIACOES_CLIENTES, barbeariaId),
    )
    if (!bruto) return []
    return lerAvaliacoes(JSON.parse(bruto))
  } catch {
    return []
  }
}

export function gravarAvaliacoesLocais(barbeariaId: string, lista: AvaliacaoCliente[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      chaveStorageDaBarbearia(CHAVE_AVALIACOES_CLIENTES, barbeariaId),
      JSON.stringify(lista),
    )
  } catch {
    // ignora
  }
  dispararAvaliacoes(barbeariaId)
}

export function mesclarAvaliacoes(
  servidor: AvaliacaoCliente[],
  locais: AvaliacaoCliente[],
): AvaliacaoCliente[] {
  const mapa = new Map<string, AvaliacaoCliente>()
  for (const item of servidor) mapa.set(item.id, item)
  for (const item of locais) {
    if (!mapa.has(item.id)) mapa.set(item.id, item)
  }
  return [...mapa.values()].sort((a, b) => {
    const porData = b.dataAtendimento.localeCompare(a.dataAtendimento)
    if (porData !== 0) return porData
    return b.criadoEm.localeCompare(a.criadoEm)
  })
}

export function idsAgendamentosAvaliadosLocais(barbeariaId: string): Set<string> {
  return new Set(
    lerAvaliacoesLocais(barbeariaId)
      .map((item) => item.agendamentoId)
      .filter((id): id is string => Boolean(id)),
  )
}

const COMENTARIOS_FICTICIOS = [
  'Atendimento excelente, voltarei com certeza!',
  'Muito bom, profissional atencioso.',
  'Gostei do resultado, ambiente agradável.',
  'Tudo ok, pontualidade nota 10.',
  'Foi bem, só o tempo de espera um pouco longo.',
]

/**
 * Simula envio da pesquisa WhatsApp + respostas fictícias para atendimentos concluídos.
 */
export function simularPesquisasSatisfacao(
  barbeariaId: string,
  agenda: AgendamentoDetalhado[],
  limite = 3,
): {
  enviadas: number
  respondidas: AvaliacaoCliente[]
} {
  const jaAvaliados = idsAgendamentosAvaliadosLocais(barbeariaId)
  const candidatos = agenda
    .filter(
      (item) =>
        item.status === 'Concluído' &&
        item.telefone &&
        !jaAvaliados.has(item.id),
    )
    .sort((a, b) => b.data.localeCompare(a.data) || b.horario.localeCompare(a.horario))
    .slice(0, Math.max(1, limite))

  if (candidatos.length === 0) {
    // Sem atendimento real: cria 2 avaliações soltas de demonstração
    const agora = new Date().toISOString()
    const hoje = agora.slice(0, 10)
    const demos: AvaliacaoCliente[] = [
      {
        id: `sim-demo-1-${barbeariaId}`,
        clienteNome: 'Cliente demo A',
        telefone: '24990001001',
        profissionalId: 'demo-pro-1',
        profissionalNome: 'Barbeiro demo',
        nota: 5,
        comentario: COMENTARIOS_FICTICIOS[0],
        dataAtendimento: hoje,
        criadoEm: agora,
        ficticio: true,
        origem: 'simulacao',
      },
      {
        id: `sim-demo-2-${barbeariaId}`,
        clienteNome: 'Cliente demo B',
        telefone: '24990001002',
        profissionalId: 'demo-pro-1',
        profissionalNome: 'Barbeiro demo',
        nota: 4,
        comentario: COMENTARIOS_FICTICIOS[1],
        dataAtendimento: hoje,
        criadoEm: agora,
        ficticio: true,
        origem: 'simulacao',
      },
    ]
    const atuais = lerAvaliacoesLocais(barbeariaId).filter(
      (item) => !item.id.startsWith(`sim-demo-`),
    )
    gravarAvaliacoesLocais(barbeariaId, [...demos, ...atuais])
    return { enviadas: demos.length, respondidas: demos }
  }

  const respondidas: AvaliacaoCliente[] = candidatos.map((item, indice) => {
    const nota = ([5, 4, 5, 3, 4] as const)[indice % 5]
    return {
      id: `sim-wa-${item.id}`,
      agendamentoId: item.id,
      clienteNome: item.clienteNome,
      telefone: item.telefone,
      profissionalId: item.profissionalId,
      profissionalNome: item.profissionalNome,
      nota,
      comentario: COMENTARIOS_FICTICIOS[indice % COMENTARIOS_FICTICIOS.length],
      dataAtendimento: item.data,
      criadoEm: new Date().toISOString(),
      ficticio: true,
      origem: 'simulacao',
    }
  })

  const atuais = lerAvaliacoesLocais(barbeariaId).filter(
    (item) => !respondidas.some((nova) => nova.id === item.id),
  )
  gravarAvaliacoesLocais(barbeariaId, [...respondidas, ...atuais])
  return { enviadas: respondidas.length, respondidas }
}
