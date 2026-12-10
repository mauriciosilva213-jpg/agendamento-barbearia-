import { chaveStorageDaBarbearia } from '@/lib/tenant'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { formatarDataCurta } from '@/utils/tempo'

export type TipoLembreteManual =
  | 'confirmacao'
  | 'aproximando'
  | 'faltou'
  | 'personalizado'

export const TIPOS_LEMBRETE_MANUAL: {
  id: TipoLembreteManual
  rotulo: string
}[] = [
  { id: 'confirmacao', rotulo: 'Confirmação' },
  { id: 'aproximando', rotulo: 'Horário aproximando' },
  { id: 'faltou', rotulo: 'Cliente faltou' },
  { id: 'personalizado', rotulo: 'Personalizado' },
]

export const VARIAVEIS_LEMBRETE = [
  { id: 'nome', rotulo: 'Nome', token: '{{nome}}' },
  { id: 'servico', rotulo: 'Serviço', token: '{{servico}}' },
  { id: 'data', rotulo: 'Data', token: '{{data}}' },
  { id: 'hora', rotulo: 'Hora', token: '{{hora}}' },
  { id: 'empresa', rotulo: 'Empresa', token: '{{empresa}}' },
  { id: 'profissional', rotulo: 'Profissional', token: '{{profissional}}' },
  { id: 'saudacao', rotulo: 'Saudação', token: '{{saudacao}}' },
] as const

export type VariavelLembreteId = (typeof VARIAVEIS_LEMBRETE)[number]['id']

export type TextosLembreteManual = Record<TipoLembreteManual, string>

export interface ConfigLembreteManual {
  ativo: TipoLembreteManual
  textos: TextosLembreteManual
}

const CHAVE_LEMBRETES_MANUAIS = 'barbergold-lembretes-manuais'

export const TEXTOS_PADRAO_LEMBRETE: TextosLembreteManual = {
  confirmacao:
    'Olá, {{nome}}! Você tem um horário marcado para {{data}} às {{hora}}.\n_{{servico}} — {{empresa}}_\nResponda CONFIRMO para manter, CANCELAR para desmarcar ou REMARCAR para pedir outro horário.\nObrigado, {{empresa}}!',
  aproximando:
    '{{saudacao}}, {{nome}}! Seu horário com {{profissional}} está chegando: {{data}} às {{hora}}.\n_{{servico}} — {{empresa}}_\nTe esperamos!',
  faltou:
    'Olá, {{nome}}. Notamos que você não compareceu ao horário de {{data}} às {{hora}}.\n_{{servico}} — {{empresa}}_\nQuer remarcar? É só responder esta mensagem.',
  personalizado:
    '{{saudacao}}, {{nome}}!\nSeu agendamento: {{servico}} com {{profissional}} em {{data}} às {{hora}}.\n{{empresa}}',
}

export function configLembreteManualPadrao(): ConfigLembreteManual {
  return {
    ativo: 'confirmacao',
    textos: { ...TEXTOS_PADRAO_LEMBRETE },
  }
}

function saudacaoPorHora(agora = new Date()): string {
  const hora = agora.getHours()
  if (hora < 12) return 'Bom dia'
  if (hora < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function rotuloTipoLembrete(tipo: TipoLembreteManual): string {
  return TIPOS_LEMBRETE_MANUAL.find((item) => item.id === tipo)?.rotulo ?? tipo
}

export function lerConfigLembreteManual(barbeariaId?: string | null): ConfigLembreteManual {
  const padrao = configLembreteManualPadrao()
  if (typeof window === 'undefined') return padrao
  try {
    const bruto = window.localStorage.getItem(
      chaveStorageDaBarbearia(CHAVE_LEMBRETES_MANUAIS, barbeariaId),
    )
    if (!bruto) return padrao
    const parsed = JSON.parse(bruto) as Partial<ConfigLembreteManual>
    const textos = { ...TEXTOS_PADRAO_LEMBRETE, ...(parsed.textos ?? {}) }
    const ativo =
      parsed.ativo && parsed.ativo in TEXTOS_PADRAO_LEMBRETE ? parsed.ativo : padrao.ativo
    return { ativo, textos }
  } catch {
    return padrao
  }
}

export function salvarConfigLembreteManual(
  config: ConfigLembreteManual,
  barbeariaId?: string | null,
): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    chaveStorageDaBarbearia(CHAVE_LEMBRETES_MANUAIS, barbeariaId),
    JSON.stringify(config),
  )
}

export function valoresExemploLembrete(nomeEmpresa: string): Record<VariavelLembreteId, string> {
  return {
    nome: 'Geanne',
    servico: 'Corte + Barba',
    data: 'hoje',
    hora: '18:00',
    empresa: nomeEmpresa,
    profissional: 'Maurício',
    saudacao: saudacaoPorHora(),
  }
}

export function valoresLembreteDeAgendamento(
  item: AgendamentoDetalhado,
  nomeEmpresa: string,
  agora = new Date(),
): Record<VariavelLembreteId, string> {
  return {
    nome: item.clienteNome,
    servico: item.servicoNome,
    data: formatarDataCurta(item.data),
    hora: item.horario,
    empresa: nomeEmpresa,
    profissional: item.profissionalNome,
    saudacao: saudacaoPorHora(agora),
  }
}

export function aplicarVariaveisLembrete(
  modelo: string,
  valores: Record<VariavelLembreteId, string>,
): string {
  return modelo.replace(/\{\{(\w+)\}\}/g, (match, chave: string) => {
    if (chave in valores) return valores[chave as VariavelLembreteId]
    return match
  })
}

export function montarTextoLembreteManual(
  item: AgendamentoDetalhado,
  nomeEmpresa: string,
  barbeariaId?: string | null,
  tipo?: TipoLembreteManual,
): string {
  const config = lerConfigLembreteManual(barbeariaId)
  const escolhido = tipo ?? config.ativo
  const modelo = config.textos[escolhido] || TEXTOS_PADRAO_LEMBRETE[escolhido]
  return aplicarVariaveisLembrete(
    modelo,
    valoresLembreteDeAgendamento(item, nomeEmpresa),
  )
}
