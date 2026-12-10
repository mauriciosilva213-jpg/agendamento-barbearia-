import { chaveStorageDaBarbearia } from '@/lib/tenant'
import type { AgendamentoDetalhado } from '@/models/tipos'
import {
  CHAVE_COMISSAO_ACERTO,
  CHAVE_REGRAS_COMISSAO,
  criarMovimentoCaixa,
  lerRegrasComissaoCaixa,
  percentualComissaoAtendimento,
} from '@/utils/caixa-fluxo'
import { dataLocal } from '@/utils/tempo'

export type ValeEquipe = {
  id: string
  profissionalId: string
  profissionalNome: string
  valor: number
  data: string
  ficticio?: boolean
  criadoEm: string
}

export type AjusteEquipe = {
  id: string
  profissionalId: string
  profissionalNome: string
  tipo: 'gorjeta' | 'bonus'
  valor: number
  data: string
  ficticio?: boolean
  criadoEm: string
}

export type RepasseEquipe = {
  id: string
  profissionalId: string
  profissionalNome: string
  valor: number
  periodoInicio: string
  periodoFim: string
  data: string
  ficticio?: boolean
  criadoEm: string
}

export type ResumoProfissionalAcerto = {
  id: string
  nome: string
  atendimentos: number
  produzido: number
  comissao: number
  gorjetas: number
  bonus: number
  vales: number
  repasses: number
  aPagar: number
}

export const CHAVE_VALES_EQUIPE = 'barbergold-vales-equipe'
export const CHAVE_AJUSTES_EQUIPE = 'barbergold-ajustes-equipe'
export const CHAVE_REPASSES_EQUIPE = 'barbergold-repasses-equipe'
export const EVENTO_ACERTO_EQUIPE = 'barbergold-acerto-equipe'

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

function gravarJson(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // ignora
  }
}

function disparar(barbeariaId: string) {
  try {
    window.dispatchEvent(
      new CustomEvent(EVENTO_ACERTO_EQUIPE, { detail: { barbeariaId } }),
    )
  } catch {
    // ignora
  }
}

export function lerValesEquipe(barbeariaId: string): ValeEquipe[] {
  if (typeof window === 'undefined') return []
  return lerJson<ValeEquipe[]>(chaveStorageDaBarbearia(CHAVE_VALES_EQUIPE, barbeariaId), [])
}

export function gravarValesEquipe(barbeariaId: string, vales: ValeEquipe[]) {
  gravarJson(chaveStorageDaBarbearia(CHAVE_VALES_EQUIPE, barbeariaId), vales)
  disparar(barbeariaId)
}

export function lerAjustesEquipe(barbeariaId: string): AjusteEquipe[] {
  if (typeof window === 'undefined') return []
  return lerJson<AjusteEquipe[]>(chaveStorageDaBarbearia(CHAVE_AJUSTES_EQUIPE, barbeariaId), [])
}

export function gravarAjustesEquipe(barbeariaId: string, ajustes: AjusteEquipe[]) {
  gravarJson(chaveStorageDaBarbearia(CHAVE_AJUSTES_EQUIPE, barbeariaId), ajustes)
  disparar(barbeariaId)
}

export function lerRepassesEquipe(barbeariaId: string): RepasseEquipe[] {
  if (typeof window === 'undefined') return []
  return lerJson<RepasseEquipe[]>(chaveStorageDaBarbearia(CHAVE_REPASSES_EQUIPE, barbeariaId), [])
}

export function gravarRepassesEquipe(barbeariaId: string, repasses: RepasseEquipe[]) {
  gravarJson(chaveStorageDaBarbearia(CHAVE_REPASSES_EQUIPE, barbeariaId), repasses)
  disparar(barbeariaId)
}

export function criarValeEquipe(
  barbeariaId: string,
  entrada: Omit<ValeEquipe, 'id' | 'criadoEm'>,
): ValeEquipe {
  const vale: ValeEquipe = {
    ...entrada,
    id: `vale-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    valor: Math.abs(Number(entrada.valor) || 0),
    criadoEm: new Date().toISOString(),
  }
  gravarValesEquipe(barbeariaId, [vale, ...lerValesEquipe(barbeariaId)])
  return vale
}

export function marcarRepasseProfissional(
  barbeariaId: string,
  entrada: {
    profissionalId: string
    profissionalNome: string
    valor: number
    periodoInicio: string
    periodoFim: string
    data?: string
    ficticio?: boolean
  },
): RepasseEquipe {
  const repasse: RepasseEquipe = {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    profissionalId: entrada.profissionalId,
    profissionalNome: entrada.profissionalNome,
    valor: Math.abs(Number(entrada.valor) || 0),
    periodoInicio: entrada.periodoInicio,
    periodoFim: entrada.periodoFim,
    data: entrada.data ?? dataLocal(),
    ficticio: Boolean(entrada.ficticio),
    criadoEm: new Date().toISOString(),
  }
  gravarRepassesEquipe(barbeariaId, [repasse, ...lerRepassesEquipe(barbeariaId)])

  if (repasse.valor > 0) {
    criarMovimentoCaixa(barbeariaId, {
      data: repasse.data,
      tipo: 'sangria',
      valor: repasse.valor,
      descricao: `Repasse equipe — ${repasse.profissionalNome}`,
      ficticio: repasse.ficticio,
    })
  }

  return repasse
}

export function montarResumosAcerto(entrada: {
  barbeariaId: string
  agenda: AgendamentoDetalhado[]
  inicio: string
  fim: string
  profissionalId?: string
}): ResumoProfissionalAcerto[] {
  const regras = lerRegrasComissaoCaixa(entrada.barbeariaId)
  const filtroPro = entrada.profissionalId && entrada.profissionalId !== 'todos'
    ? entrada.profissionalId
    : null

  const mapa = new Map<string, ResumoProfissionalAcerto>()

  function garantir(id: string, nome: string): ResumoProfissionalAcerto {
    const atual = mapa.get(id)
    if (atual) return atual
    const novo: ResumoProfissionalAcerto = {
      id,
      nome,
      atendimentos: 0,
      produzido: 0,
      comissao: 0,
      gorjetas: 0,
      bonus: 0,
      vales: 0,
      repasses: 0,
      aPagar: 0,
    }
    mapa.set(id, novo)
    return novo
  }

  for (const item of entrada.agenda) {
    if (item.status !== 'Concluído') continue
    if (item.data < entrada.inicio || item.data > entrada.fim) continue
    if (filtroPro && item.profissionalId !== filtroPro) continue
    const atual = garantir(item.profissionalId, item.profissionalNome)
    const preco = Number(item.preco || 0)
    const pct = percentualComissaoAtendimento(regras, item.servicoId, item.profissionalId)
    atual.atendimentos += 1
    atual.produzido += preco
    atual.comissao += preco * (pct / 100)
  }

  for (const vale of lerValesEquipe(entrada.barbeariaId)) {
    if (vale.data < entrada.inicio || vale.data > entrada.fim) continue
    if (filtroPro && vale.profissionalId !== filtroPro) continue
    const atual = garantir(vale.profissionalId, vale.profissionalNome)
    atual.vales += Number(vale.valor || 0)
  }

  for (const ajuste of lerAjustesEquipe(entrada.barbeariaId)) {
    if (ajuste.data < entrada.inicio || ajuste.data > entrada.fim) continue
    if (filtroPro && ajuste.profissionalId !== filtroPro) continue
    const atual = garantir(ajuste.profissionalId, ajuste.profissionalNome)
    if (ajuste.tipo === 'gorjeta') atual.gorjetas += Number(ajuste.valor || 0)
    else atual.bonus += Number(ajuste.valor || 0)
  }

  for (const repasse of lerRepassesEquipe(entrada.barbeariaId)) {
    const cruzaPeriodo =
      repasse.periodoInicio <= entrada.fim && repasse.periodoFim >= entrada.inicio
    if (!cruzaPeriodo) continue
    if (filtroPro && repasse.profissionalId !== filtroPro) continue
    const atual = garantir(repasse.profissionalId, repasse.profissionalNome)
    atual.repasses += Number(repasse.valor || 0)
  }

  return Array.from(mapa.values())
    .map((item) => ({
      ...item,
      aPagar: Math.max(
        0,
        item.comissao + item.gorjetas + item.bonus - item.vales - item.repasses,
      ),
    }))
    .sort((a, b) => b.aPagar - a.aPagar || a.nome.localeCompare(b.nome, 'pt-BR'))
}

/**
 * Pacote fictício para simular cálculo e repasse:
 * regra 50%, vale, gorjeta, bônus e um repasse parcial no primeiro profissional com movimento.
 */
export function simularValoresFicticiosAcerto(
  barbeariaId: string,
  agenda: AgendamentoDetalhado[],
  inicio: string,
  fim: string,
): {
  profissionalNome: string
  comissaoPadrao: number
  vale: number
  gorjeta: number
  bonus: number
  repasse: number
} {
  const chaveRegras = chaveStorageDaBarbearia(CHAVE_REGRAS_COMISSAO, barbeariaId)
  const regras = lerRegrasComissaoCaixa(barbeariaId)
  const comissaoPadrao = typeof regras.padrao === 'number' ? regras.padrao : 50
  gravarJson(chaveRegras, {
    ...regras,
    padrao: comissaoPadrao,
  })
  gravarJson(chaveStorageDaBarbearia(CHAVE_COMISSAO_ACERTO, barbeariaId), String(comissaoPadrao))

  const concluidos = agenda.filter(
    (item) =>
      item.status === 'Concluído' && item.data >= inicio && item.data <= fim,
  )

  let profissionalId = ''
  let profissionalNome = 'Profissional demo'
  if (concluidos.length > 0) {
    profissionalId = concluidos[0].profissionalId
    profissionalNome = concluidos[0].profissionalNome
  } else {
    // Sem atendimento no período: cria ajustes soltos com id fictício estável por barbearia
    profissionalId = `demo-pro-${barbeariaId}`
    profissionalNome = 'Barbeiro demo'
  }

  const dataRef = dataLocal()
  const dataNoPeriodo =
    dataRef < inicio ? inicio : dataRef > fim ? fim : dataRef

  criarValeEquipe(barbeariaId, {
    profissionalId,
    profissionalNome,
    valor: 40,
    data: dataNoPeriodo,
    ficticio: true,
  })

  const ajustes = lerAjustesEquipe(barbeariaId)
  const gorjeta: AjusteEquipe = {
    id: `aj-${Date.now()}-g`,
    profissionalId,
    profissionalNome,
    tipo: 'gorjeta',
    valor: 25,
    data: dataNoPeriodo,
    ficticio: true,
    criadoEm: new Date().toISOString(),
  }
  const bonus: AjusteEquipe = {
    id: `aj-${Date.now()}-b`,
    profissionalId,
    profissionalNome,
    tipo: 'bonus',
    valor: 30,
    data: dataNoPeriodo,
    ficticio: true,
    criadoEm: new Date().toISOString(),
  }
  gravarAjustesEquipe(barbeariaId, [gorjeta, bonus, ...ajustes])

  const resumos = montarResumosAcerto({
    barbeariaId,
    agenda,
    inicio,
    fim,
    profissionalId,
  })
  const alvo = resumos[0]
  const brutoAntesRepasse = alvo
    ? alvo.comissao + alvo.gorjetas + alvo.bonus - alvo.vales
    : 55
  const valorRepasse = Math.max(20, Math.round(brutoAntesRepasse * 0.4 * 100) / 100)

  marcarRepasseProfissional(barbeariaId, {
    profissionalId,
    profissionalNome,
    valor: valorRepasse,
    periodoInicio: inicio,
    periodoFim: fim,
    data: dataNoPeriodo,
    ficticio: true,
  })

  disparar(barbeariaId)

  return {
    profissionalNome,
    comissaoPadrao,
    vale: 40,
    gorjeta: 25,
    bonus: 30,
    repasse: valorRepasse,
  }
}
