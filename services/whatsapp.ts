import { apenasDigitos } from '@/utils/telefone'

export interface ResultadoEnvioWhatsapp {
  ok: boolean
  motivo?: 'nao_configurado' | 'telefone_invalido' | 'erro_api'
  erro?: string
}

function normalizarNumeroBrasil(telefone: string): string | null {
  const digitos = apenasDigitos(telefone)
  if (digitos.length < 10) return null
  return digitos.startsWith('55') ? digitos : `55${digitos}`
}

export function whatsappConfigurado(): boolean {
  const metaPronto = Boolean(
    process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN,
  )
  const webhookPronto = Boolean(process.env.WHATSAPP_WEBHOOK_URL)
  return metaPronto || webhookPronto
}

export async function enviarMensagemWhatsapp(entrada: {
  telefone: string
  mensagem: string
}): Promise<ResultadoEnvioWhatsapp> {
  const numero = normalizarNumeroBrasil(entrada.telefone)
  if (!numero) {
    return { ok: false, motivo: 'telefone_invalido', erro: 'Telefone inválido.' }
  }

  // Opção 1: Webhook genérico (Evolution API, Z-API, n8n, etc.)
  const webhookUrl = process.env.WHATSAPP_WEBHOOK_URL
  if (webhookUrl) {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (process.env.WHATSAPP_WEBHOOK_TOKEN) {
        headers.Authorization = `Bearer ${process.env.WHATSAPP_WEBHOOK_TOKEN}`
      }
      const resposta = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          telefone: numero,
          mensagem: entrada.mensagem,
        }),
      })
      if (!resposta.ok) {
        const detalhe = await resposta.text().catch(() => '')
        return {
          ok: false,
          motivo: 'erro_api',
          erro: `Webhook retornou ${resposta.status}: ${detalhe.slice(0, 200)}`,
        }
      }
      return { ok: true }
    } catch (erro) {
      return {
        ok: false,
        motivo: 'erro_api',
        erro: erro instanceof Error ? erro.message : 'Falha ao chamar webhook de WhatsApp.',
      }
    }
  }

  // Opção 2: Meta WhatsApp Cloud API oficial
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN
  if (phoneNumberId && accessToken) {
    const baseUrl = (process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v21.0').replace(
      /\/+$/,
      '',
    )
    try {
      const resposta = await fetch(`${baseUrl}/${phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: numero,
          type: 'text',
          text: {
            preview_url: false,
            body: entrada.mensagem,
          },
        }),
      })
      if (!resposta.ok) {
        const detalhe = await resposta.text().catch(() => '')
        return {
          ok: false,
          motivo: 'erro_api',
          erro: `Meta API retornou ${resposta.status}: ${detalhe.slice(0, 200)}`,
        }
      }
      return { ok: true }
    } catch (erro) {
      return {
        ok: false,
        motivo: 'erro_api',
        erro: erro instanceof Error ? erro.message : 'Falha ao chamar Meta WhatsApp API.',
      }
    }
  }

  return {
    ok: false,
    motivo: 'nao_configurado',
    erro: 'Credenciais de WhatsApp ainda não configuradas nas variáveis de ambiente.',
  }
}
