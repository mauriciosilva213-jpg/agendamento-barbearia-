import 'server-only'

import nodemailer from 'nodemailer'

export type MensagemEmail = {
  para: string
  assunto: string
  html: string
  texto: string
}

function obterRemetente(): string {
  const configurado = process.env.EMAIL_FROM?.trim()
  if (configurado) return configurado
  return 'BarberGold <onboarding@resend.dev>'
}

async function enviarViaResend(mensagem: MensagemEmail): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) throw new Error('RESEND_API_KEY ausente.')

  const resposta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: obterRemetente(),
      to: [mensagem.para],
      subject: mensagem.assunto,
      html: mensagem.html,
      text: mensagem.texto,
    }),
  })

  if (!resposta.ok) {
    const detalhe = await resposta.text().catch(() => '')
    throw new Error(`Falha no Resend (${resposta.status}): ${detalhe.slice(0, 300)}`)
  }
}

async function enviarViaSmtp(mensagem: MensagemEmail): Promise<void> {
  const host = process.env.SMTP_HOST?.trim() || '127.0.0.1'
  const port = Number(process.env.SMTP_PORT?.trim() || '54325')
  const user = process.env.SMTP_USER?.trim() || ''
  const pass = process.env.SMTP_PASS?.trim() || ''
  const secure = process.env.SMTP_SECURE?.trim() === 'true'

  const transporte = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user ? { user, pass } : undefined,
    tls: { rejectUnauthorized: process.env.NODE_ENV === 'production' },
  })

  await transporte.sendMail({
    from: obterRemetente(),
    to: mensagem.para,
    subject: mensagem.assunto,
    html: mensagem.html,
    text: mensagem.texto,
  })
}

export function envioEmailConfigurado(): boolean {
  if (process.env.RESEND_API_KEY?.trim()) return true
  if (process.env.SMTP_HOST?.trim()) return true
  // Em desenvolvimento, tenta o SMTP local do Supabase Inbucket (porta 54325).
  return process.env.NODE_ENV !== 'production'
}

/**
 * Envia e-mail transacional.
 * Prioridade: RESEND_API_KEY → SMTP_* → Inbucket local (dev).
 */
export async function enviarEmailTransacional(mensagem: MensagemEmail): Promise<void> {
  const para = mensagem.para.trim().toLowerCase()
  if (!para) throw new Error('Destinatário de e-mail ausente.')

  const payload: MensagemEmail = {
    ...mensagem,
    para,
  }

  if (process.env.RESEND_API_KEY?.trim()) {
    await enviarViaResend(payload)
    return
  }

  if (process.env.SMTP_HOST?.trim() || process.env.NODE_ENV !== 'production') {
    await enviarViaSmtp(payload)
    return
  }

  throw new Error(
    'Envio de e-mail não configurado. Defina RESEND_API_KEY (ou SMTP_HOST/SMTP_PORT/EMAIL_FROM) nas variáveis de ambiente.',
  )
}
