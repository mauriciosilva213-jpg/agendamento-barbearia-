/**
 * Gerador de payload Pix estático (BR Code / EMVCo padrão Banco Central do Brasil)
 * com cálculo CRC-16/CCITT-FALSE (polinômio 0x1021, inicial 0xFFFF).
 */

import { PLANOS_ASSINATURA, obterDefinicaoPlano } from '@/utils/planos-assinatura'

export const VALOR_SUGERIDO_PLANO: Record<string, number> = {
  ...Object.fromEntries(
    PLANOS_ASSINATURA.map((plano) => [plano.nome, plano.precoMensalCheio]),
  ),
  // Legado de nomes
  'Gold Starter': 59.9,
  Essencial: 79.9,
  Profissional: 99.9,
}

export function obterValorPlano(plano?: string | null): number | undefined {
  if (!plano) return undefined
  const porNome = VALOR_SUGERIDO_PLANO[plano]
  if (typeof porNome === 'number') return porNome
  return obterDefinicaoPlano(plano)?.precoMensalCheio
}

function limparTextoEmv(texto: string, max: number): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 .\-]/g, '')
    .trim()
    .slice(0, max)
}

function limparTxid(txid?: string): string {
  const limpo = (txid ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 25)
  return limpo || '***'
}

function campoEmv(id: string, valor: string): string {
  const tamanho = String(valor.length).padStart(2, '0')
  return `${id}${tamanho}${valor}`
}

function calcularCrc16Ccitt(payload: string): string {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff
      } else {
        crc = (crc << 1) & 0xffff
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export interface DadosPixEmv {
  chave: string
  titular?: string
  cidade?: string
  valor?: number
  txid?: string
}

export function gerarPayloadPix(dados: DadosPixEmv): string {
  const chave = dados.chave.trim()
  if (!chave) return ''

  const titular = limparTextoEmv(dados.titular || 'BARBERGOLD', 25).toUpperCase() || 'BARBERGOLD'
  const cidade = limparTextoEmv(dados.cidade || 'BRASIL', 15).toUpperCase() || 'BRASIL'
  const txid = limparTxid(dados.txid)

  const merchantAccount =
    campoEmv('00', 'br.gov.bcb.pix') + campoEmv('01', chave)

  let payload = ''
  payload += campoEmv('00', '01') // Payload Format Indicator
  payload += campoEmv('26', merchantAccount) // Merchant Account Information (Pix)
  payload += campoEmv('52', '0000') // Merchant Category Code
  payload += campoEmv('53', '986') // Transaction Currency (BRL)

  if (typeof dados.valor === 'number' && Number.isFinite(dados.valor) && dados.valor > 0) {
    payload += campoEmv('54', dados.valor.toFixed(2))
  }

  payload += campoEmv('58', 'BR') // Country Code
  payload += campoEmv('59', titular) // Merchant Name
  payload += campoEmv('60', cidade) // Merchant City
  payload += campoEmv('62', campoEmv('05', txid)) // Additional Data Field (txid)
  payload += '6304' // CRC16 placeholder

  return payload + calcularCrc16Ccitt(payload)
}
