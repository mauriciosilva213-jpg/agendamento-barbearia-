import { ACESSO_LIVRE_SEM_COBRANCA } from '@/constants/acesso-livre'
import { chaveStorageDaBarbearia } from '@/lib/tenant'

export const DIAS_TESTE = 14
export const CHAVE_INICIO_TESTE = 'barbergold-teste-inicio'
export const CHAVE_ASSINATURA_PAGA = 'barbergold-assinatura-paga'

const MS_DIA = 24 * 60 * 60 * 1000

export interface ProgressoTeste {
  diaAtual: number
  diasRestantes: number
  encerrado: boolean
  fimTeste: Date
  inicio: Date
}

export interface AssinaturaPaga {
  planoId: string
  planoNome: string
  ciclo: string
  documento: string
  confirmadoEm: string
}

function inicioDoDiaLocal(data: Date) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate())
}

export function parseDataCadastro(valor?: string | null): Date | null {
  if (!valor?.trim()) return null
  const bruto = valor.trim()
  const data = bruto.includes('T') ? new Date(bruto) : new Date(`${bruto.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(data.getTime())) return null
  return inicioDoDiaLocal(data)
}

function lerInicioTesteStorage(barbeariaId: string): Date | null {
  if (typeof window === 'undefined') return null
  try {
    const bruto = window.localStorage.getItem(
      chaveStorageDaBarbearia(CHAVE_INICIO_TESTE, barbeariaId),
    )
    return parseDataCadastro(bruto)
  } catch {
    return null
  }
}

function salvarInicioTesteStorage(barbeariaId: string, data: Date) {
  if (typeof window === 'undefined') return
  const iso = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
  window.localStorage.setItem(chaveStorageDaBarbearia(CHAVE_INICIO_TESTE, barbeariaId), iso)
}

export function calcularProgressoTeste(
  dataCadastro?: string | null,
  barbeariaId?: string,
): ProgressoTeste {
  const hoje = inicioDoDiaLocal(new Date())
  let inicio =
    parseDataCadastro(dataCadastro) ??
    (barbeariaId ? lerInicioTesteStorage(barbeariaId) : null)

  if (!inicio) {
    inicio = hoje
    if (barbeariaId) salvarInicioTesteStorage(barbeariaId, inicio)
  } else if (barbeariaId && dataCadastro) {
    salvarInicioTesteStorage(barbeariaId, inicio)
  }

  const diasDecorridos = Math.max(0, Math.floor((hoje.getTime() - inicio.getTime()) / MS_DIA))
  const diaAtual = Math.min(DIAS_TESTE, diasDecorridos + 1)
  const diasRestantes = Math.max(0, DIAS_TESTE - diasDecorridos)
  const encerrado = diasRestantes <= 0
  const fimTeste = new Date(inicio)
  fimTeste.setDate(fimTeste.getDate() + (DIAS_TESTE - 1))

  return { diaAtual, diasRestantes, encerrado, fimTeste, inicio }
}

export function lerAssinaturaPaga(barbeariaId: string): AssinaturaPaga | null {
  if (typeof window === 'undefined') return null
  try {
    const bruto = window.localStorage.getItem(
      chaveStorageDaBarbearia(CHAVE_ASSINATURA_PAGA, barbeariaId),
    )
    if (!bruto) return null
    const parsed = JSON.parse(bruto) as AssinaturaPaga
    if (!parsed?.confirmadoEm || !parsed?.planoId) return null
    return parsed
  } catch {
    return null
  }
}

export function salvarAssinaturaPaga(barbeariaId: string, dados: AssinaturaPaga) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_ASSINATURA_PAGA, barbeariaId),
    JSON.stringify(dados),
  )
}

export function acessoPainelBloqueadoPorTeste(
  barbeariaId: string,
  dataCadastro?: string | null,
): boolean {
  if (ACESSO_LIVRE_SEM_COBRANCA) return false
  if (lerAssinaturaPaga(barbeariaId)) return false
  return calcularProgressoTeste(dataCadastro, barbeariaId).encerrado
}
