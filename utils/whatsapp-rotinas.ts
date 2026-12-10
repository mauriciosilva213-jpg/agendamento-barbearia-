import { chaveStorageDaBarbearia } from '@/lib/tenant'

export type RotinasWhatsapp = {
  lembretesAtivos: boolean
  confirmacaoAtiva: boolean
  retornoAtivo: boolean
  pesquisaSatisfacaoAtiva: boolean
  antecedenciaHoras: number
}

export type HistoricoEnvioWhatsapp = {
  id: string
  tipo: 'lembrete' | 'confirmacao' | 'retorno' | 'campanha' | 'avulso' | 'satisfacao'
  telefone: string
  clienteNome: string
  agendamentoId?: string
  canal: 'wa.me' | 'api' | 'simulacao'
  criadoEm: string
  data: string
  resumo: string
}

const CHAVE_ROTINAS = 'barbergold-whatsapp-rotinas'
const CHAVE_HISTORICO = 'barbergold-whatsapp-historico'

export function rotinasWhatsappPadrao(): RotinasWhatsapp {
  return {
    lembretesAtivos: true,
    confirmacaoAtiva: true,
    retornoAtivo: true,
    pesquisaSatisfacaoAtiva: true,
    antecedenciaHoras: 24,
  }
}

export function lerRotinasWhatsapp(barbeariaId: string): RotinasWhatsapp {
  const padrao = rotinasWhatsappPadrao()
  if (typeof window === 'undefined') return padrao
  try {
    const bruto = window.localStorage.getItem(chaveStorageDaBarbearia(CHAVE_ROTINAS, barbeariaId))
    if (!bruto) return padrao
    const parsed = JSON.parse(bruto) as Partial<RotinasWhatsapp>
    return {
      lembretesAtivos: parsed.lembretesAtivos !== false,
      confirmacaoAtiva: parsed.confirmacaoAtiva !== false,
      retornoAtivo: parsed.retornoAtivo !== false,
      pesquisaSatisfacaoAtiva: parsed.pesquisaSatisfacaoAtiva !== false,
      antecedenciaHoras: Math.min(
        168,
        Math.max(1, Number(parsed.antecedenciaHoras) || padrao.antecedenciaHoras),
      ),
    }
  } catch {
    return padrao
  }
}

export function salvarRotinasWhatsapp(barbeariaId: string, rotinas: RotinasWhatsapp) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_ROTINAS, barbeariaId),
    JSON.stringify(rotinas),
  )
}

export function lerHistoricoWhatsapp(barbeariaId: string): HistoricoEnvioWhatsapp[] {
  if (typeof window === 'undefined') return []
  try {
    const bruto = window.localStorage.getItem(
      chaveStorageDaBarbearia(CHAVE_HISTORICO, barbeariaId),
    )
    if (!bruto) return []
    const parsed = JSON.parse(bruto) as HistoricoEnvioWhatsapp[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function registrarEnvioWhatsapp(
  barbeariaId: string,
  entrada: Omit<HistoricoEnvioWhatsapp, 'id' | 'criadoEm' | 'data'> & {
    data?: string
  },
): HistoricoEnvioWhatsapp {
  const agora = new Date()
  const item: HistoricoEnvioWhatsapp = {
    ...entrada,
    id: `wa-${agora.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    criadoEm: agora.toISOString(),
    data: entrada.data ?? agora.toISOString().slice(0, 10),
  }
  const proximos = [item, ...lerHistoricoWhatsapp(barbeariaId)].slice(0, 300)
  try {
    window.localStorage.setItem(
      chaveStorageDaBarbearia(CHAVE_HISTORICO, barbeariaId),
      JSON.stringify(proximos),
    )
  } catch {
    // ignora
  }
  return item
}

export function montarMensagemConfirmacaoHorario(entrada: {
  clienteNome: string
  servicoNome: string
  profissionalNome: string
  dataBr: string
  horario: string
  nomeBarbearia: string
}): string {
  return [
    `Olá, ${entrada.clienteNome}!`,
    `Confirmando seu horário na ${entrada.nomeBarbearia}:`,
    '',
    `Serviço: ${entrada.servicoNome}`,
    `Profissional: ${entrada.profissionalNome}`,
    `Quando: ${entrada.dataBr} às ${entrada.horario}`,
    '',
    'Responda com uma palavra:',
    'CONFIRMO — manter o horário',
    'CANCELAR — desmarcar',
    'REMARCAR — pedir outro horário',
  ].join('\n')
}

export function montarMensagemPesquisaSatisfacao(entrada: {
  clienteNome: string
  servicoNome: string
  profissionalNome: string
  dataBr: string
  nomeBarbearia: string
  linkAvaliacao?: string
}): string {
  const linhas = [
    `Olá, ${entrada.clienteNome}!`,
    `Obrigado pela visita na ${entrada.nomeBarbearia}.`,
    '',
    `Atendimento: ${entrada.servicoNome} com ${entrada.profissionalNome}`,
    `Data: ${entrada.dataBr}`,
    '',
    'Como foi sua experiência? Responda com um número:',
    '5 — excelente',
    '4 — muito bom',
    '3 — bom',
    '2 — regular',
    '1 — ruim',
  ]
  if (entrada.linkAvaliacao) {
    linhas.push('', `Ou avalie pelo link: ${entrada.linkAvaliacao}`)
  }
  return linhas.join('\n')
}

export function linkWhatsappMensagem(telefone: string, mensagem: string): string {
  const digitos = telefone.replace(/\D/g, '')
  const numero = digitos.startsWith('55') ? digitos : `55${digitos}`
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`
}
