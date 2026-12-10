import { promises as fs } from 'fs'
import path from 'path'

export type ConfirmacaoWhatsapp = {
  agendamentoId: string
  barbeariaId: string
  telefone: string
  clienteNome: string
  status: 'confirmado' | 'cancelado_pedido' | 'remarcar'
  origem: 'whatsapp' | 'painel'
  criadoEm: string
  dataAgendamento: string
  horario: string
}

type Store = Record<string, ConfirmacaoWhatsapp[]>

const ARQUIVO = path.join(process.cwd(), '.data', 'whatsapp-confirmacoes.json')

async function lerStore(): Promise<Store> {
  try {
    const bruto = await fs.readFile(ARQUIVO, 'utf8')
    const parsed = JSON.parse(bruto) as Store
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

async function gravarStore(store: Store) {
  await fs.mkdir(path.dirname(ARQUIVO), { recursive: true })
  await fs.writeFile(ARQUIVO, JSON.stringify(store, null, 2), 'utf8')
}

export async function registrarConfirmacaoWhatsapp(
  entrada: ConfirmacaoWhatsapp,
): Promise<ConfirmacaoWhatsapp> {
  const store = await lerStore()
  const lista = store[entrada.barbeariaId] ?? []
  const semDuplicata = lista.filter((item) => item.agendamentoId !== entrada.agendamentoId)
  store[entrada.barbeariaId] = [entrada, ...semDuplicata].slice(0, 500)
  await gravarStore(store)
  return entrada
}

export async function listarConfirmacoesWhatsapp(
  barbeariaId: string,
): Promise<ConfirmacaoWhatsapp[]> {
  const store = await lerStore()
  return store[barbeariaId] ?? []
}

export async function obterConfirmacaoAgendamento(
  barbeariaId: string,
  agendamentoId: string,
): Promise<ConfirmacaoWhatsapp | null> {
  const lista = await listarConfirmacoesWhatsapp(barbeariaId)
  return lista.find((item) => item.agendamentoId === agendamentoId) ?? null
}

/** Remove confirmações cuja data do agendamento é anterior a `dataLimite` (AAAA-MM-DD). */
export async function limparConfirmacoesWhatsappAnterioresA(dataLimite: string): Promise<number> {
  const store = await lerStore()
  let removidas = 0
  let alterou = false

  for (const [barbeariaId, lista] of Object.entries(store)) {
    const mantidas = lista.filter((item) => {
      const dataRef = item.dataAgendamento || item.criadoEm.slice(0, 10)
      if (dataRef < dataLimite) {
        removidas += 1
        return false
      }
      return true
    })
    if (mantidas.length !== lista.length) {
      alterou = true
      if (mantidas.length === 0) delete store[barbeariaId]
      else store[barbeariaId] = mantidas
    }
  }

  if (alterou) await gravarStore(store)
  return removidas
}
