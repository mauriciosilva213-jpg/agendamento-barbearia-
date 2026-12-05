export const CHAVE_AVALIACOES_CLIENTES = 'barbergold-avaliacoes-clientes'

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
