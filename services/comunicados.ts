import 'server-only'

import {
  gerarTokenDescadastro,
  montarUrlDescadastro,
  verificarTokenDescadastro,
} from '@/lib/confirmacao-email'
import { enviarEmailTransacional, envioEmailConfigurado } from '@/lib/email/enviar'
import { montarEmailComunicado } from '@/lib/email/templates/comunicado'
import { obterUrlPublicaApp } from '@/lib/email/url-publica'
import type { Resultado } from '@/models/tipos'
import { enviarMensagemWhatsapp, whatsappConfigurado } from '@/services/whatsapp'
import { obterRepositorio } from '@/storage'
import { montarTextoWhatsappComunicado } from '@/utils/comunicado-whatsapp'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

const LIMITE_DESTINATARIOS = 300
const INTERVALO_ENVIO_MS = 600
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PALAVRAS_SAIR = new Set(['SAIR', 'PARAR', 'CANCELAR', 'STOP'])

/** Chave de comparação: últimos 11 dígitos (ignora DDI 55 e máscara). */
export function chaveTelefoneDescadastro(telefone: string): string {
  return apenasDigitos(telefone).slice(-11)
}

function chaveEmailDescadastro(email: string): string {
  return email.trim().toLowerCase()
}

async function obterDescadastrados(): Promise<Set<string>> {
  const lista = await obterRepositorio().listarDescadastrosComunicado()
  return new Set(lista)
}

/** Registra um pedido de descadastro vindo do link de e-mail. */
export async function registrarDescadastroPorTokenServico(
  token: string,
): Promise<Resultado<{ contato: string; tipo: 'email' | 'telefone' }>> {
  const contato = verificarTokenDescadastro(token)
  if (!contato) return { ok: false, mensagem: 'Link de descadastro inválido.' }
  const tipo = contato.includes('@') ? 'email' : 'telefone'
  const chave = tipo === 'email' ? chaveEmailDescadastro(contato) : chaveTelefoneDescadastro(contato)
  await obterRepositorio().registrarDescadastroComunicado(chave, tipo)
  return { ok: true, valor: { contato: chave, tipo } }
}

/** Registra descadastro manual feito pelo admin da plataforma (ex.: cliente respondeu SAIR no WhatsApp). */
export async function registrarDescadastroManualServico(
  contato: string,
  tipo: 'email' | 'telefone',
): Promise<Resultado<{ contato: string; tipo: 'email' | 'telefone' }>> {
  const chave =
    tipo === 'email' ? chaveEmailDescadastro(contato) : chaveTelefoneDescadastro(contato)
  if (tipo === 'email' && !REGEX_EMAIL.test(chave)) {
    return { ok: false, mensagem: 'E-mail inválido para descadastro.' }
  }
  if (tipo === 'telefone' && chave.length < 10) {
    return { ok: false, mensagem: 'Telefone inválido para descadastro.' }
  }
  await obterRepositorio().registrarDescadastroComunicado(chave, tipo)
  return { ok: true, valor: { contato: chave, tipo } }
}

/** Trata a resposta "SAIR" recebida pelo WhatsApp. Retorna true se foi um pedido de saída. */
export async function registrarDescadastroPorWhatsappServico(
  telefone: string,
  texto: string,
): Promise<boolean> {
  const palavra = texto.trim().toUpperCase()
  if (!PALAVRAS_SAIR.has(palavra)) return false
  const chave = chaveTelefoneDescadastro(telefone)
  if (chave.length < 10) return false
  await obterRepositorio().registrarDescadastroComunicado(chave, 'telefone')
  return true
}

export type CanalComunicado = 'whatsapp' | 'email' | 'ambos'

export type DestinatarioComunicado = {
  nome: string
  email: string | null
  telefone: string | null
}

export type ResultadoEnvioComunicado = {
  whatsappEnviados: number
  emailEnviados: number
  falhas: string[]
}

function usaWhatsapp(canal: CanalComunicado) {
  return canal === 'whatsapp' || canal === 'ambos'
}

function usaEmail(canal: CanalComunicado) {
  return canal === 'email' || canal === 'ambos'
}

export async function listarDestinatariosTesteServico(): Promise<DestinatarioComunicado[]> {
  const repositorio = obterRepositorio()
  const [solicitacoes, barbearias, descadastrados] = await Promise.all([
    repositorio.listarSolicitacoesCadastro(LIMITE_DESTINATARIOS),
    repositorio.listarBarbearias(),
    obterDescadastrados(),
  ])

  const emailsVistos = new Set<string>()
  const telefonesVistos = new Set<string>()
  const destinatarios: DestinatarioComunicado[] = []

  const adicionar = (nome: string, emailBruto?: string | null, telefoneBruto?: string | null) => {
    const emailLimpo = emailBruto ? chaveEmailDescadastro(emailBruto) : ''
    const emailValido =
      emailLimpo &&
      REGEX_EMAIL.test(emailLimpo) &&
      !emailsVistos.has(emailLimpo) &&
      !descadastrados.has(emailLimpo)
        ? emailLimpo
        : null
    const telDigitos = telefoneBruto ? chaveTelefoneDescadastro(telefoneBruto) : ''
    const telefone =
      telefoneBruto &&
      telefoneValido(telefoneBruto) &&
      !telefonesVistos.has(telDigitos) &&
      !descadastrados.has(telDigitos)
        ? telefoneBruto
        : null
    const email = emailValido
    if (!email && !telefone) return
    if (email) emailsVistos.add(email)
    if (telefone) telefonesVistos.add(telDigitos)
    destinatarios.push({ nome, email, telefone })
  }

  for (const item of solicitacoes) {
    if (item.status === 'rejeitada') continue
    adicionar(item.nomeResponsavel, item.emailConfirmado ? item.email : null, item.telefone)
  }

  for (const barbearia of barbearias) {
    if (barbearia.ficticia) continue
    const [admins, configuracao] = await Promise.all([
      repositorio.listarUsuariosAdmin(barbearia.id).catch(() => []),
      repositorio.obterConfiguracao(barbearia.id).catch(() => null),
    ])
    const telefoneBarbearia = configuracao?.telefoneContato ?? null
    const adminsAtivos = admins.filter((u) => u.ativo)
    if (adminsAtivos.length === 0) {
      adicionar(barbearia.nome, null, telefoneBarbearia)
      continue
    }
    adminsAtivos.forEach((admin, indice) => {
      adicionar(admin.nome || barbearia.nome, admin.email, indice === 0 ? telefoneBarbearia : null)
    })
  }

  return destinatarios
}

function validarConteudo(canal: CanalComunicado, assunto: string, corpo: string): string | null {
  if (usaEmail(canal) && (assunto.trim().length < 5 || assunto.trim().length > 150)) {
    return 'O assunto deve ter entre 5 e 150 caracteres.'
  }
  if (corpo.trim().length < 20 || corpo.trim().length > 4000) {
    return 'A mensagem deve ter entre 20 e 4000 caracteres.'
  }
  if (usaEmail(canal) && !envioEmailConfigurado()) {
    return 'Envio de e-mail não configurado (RESEND_API_KEY ou SMTP_HOST).'
  }
  if (usaWhatsapp(canal) && !whatsappConfigurado()) {
    return 'WhatsApp não configurado (WHATSAPP_WEBHOOK_URL ou WHATSAPP_PHONE_NUMBER_ID + WHATSAPP_ACCESS_TOKEN).'
  }
  return null
}

function montarTextoWhatsapp(nome: string, corpo: string): string {
  return montarTextoWhatsappComunicado(nome, corpo, obterUrlPublicaApp())
}

async function enviarEmailPara(email: string, nome: string, assunto: string, corpo: string) {
  const token = gerarTokenDescadastro(email)
  const mensagem = montarEmailComunicado({
    nomeCliente: nome,
    emailDestino: email,
    assunto,
    corpo,
    urlDescadastro: token ? montarUrlDescadastro(token) : undefined,
  })
  await enviarEmailTransacional({
    para: email,
    assunto: mensagem.assunto,
    html: mensagem.html,
    texto: mensagem.texto,
  })
}

async function enviarWhatsappPara(telefone: string, nome: string, corpo: string) {
  const resultado = await enviarMensagemWhatsapp({ telefone, mensagem: montarTextoWhatsapp(nome, corpo) })
  if (!resultado.ok) throw new Error(resultado.erro ?? 'Falha no WhatsApp.')
}

export async function enviarComunicadoTesteParaServico(
  canal: CanalComunicado,
  contato: { email?: string; telefone?: string },
  assunto: string,
  corpo: string,
): Promise<Resultado<{ destinos: string[] }>> {
  const erro = validarConteudo(canal, assunto, corpo)
  if (erro) return { ok: false, mensagem: erro }

  const email = contato.email?.trim().toLowerCase() ?? ''
  const telefone = contato.telefone?.trim() ?? ''
  if (usaEmail(canal) && !REGEX_EMAIL.test(email)) {
    return { ok: false, mensagem: 'Informe um e-mail válido para o teste.' }
  }
  if (usaWhatsapp(canal) && !telefoneValido(telefone)) {
    return { ok: false, mensagem: 'Informe um WhatsApp válido com DDD para o teste.' }
  }

  const destinos: string[] = []
  try {
    if (usaWhatsapp(canal)) {
      await enviarWhatsappPara(telefone, 'BarberGold', corpo)
      destinos.push(telefone)
    }
    if (usaEmail(canal)) {
      await enviarEmailPara(email, 'BarberGold', assunto, corpo)
      destinos.push(email)
    }
    return { ok: true, valor: { destinos } }
  } catch (falha) {
    console.error('[comunicados] Falha no envio de teste:', falha)
    return {
      ok: false,
      mensagem: `Não foi possível enviar o teste: ${falha instanceof Error ? falha.message : 'erro desconhecido'}`,
    }
  }
}

export async function enviarComunicadoTesteGratisServico(
  canal: CanalComunicado,
  assunto: string,
  corpo: string,
  ator: string,
): Promise<Resultado<ResultadoEnvioComunicado>> {
  const erro = validarConteudo(canal, assunto, corpo)
  if (erro) return { ok: false, mensagem: erro }

  const destinatarios = (await listarDestinatariosTesteServico()).filter(
    (item) => (usaWhatsapp(canal) && item.telefone) || (usaEmail(canal) && item.email),
  )
  if (destinatarios.length === 0) {
    return { ok: false, mensagem: 'Nenhum cadastro elegível para este canal.' }
  }

  let whatsappEnviados = 0
  let emailEnviados = 0
  const falhas: string[] = []
  for (const [indice, destinatario] of destinatarios.entries()) {
    if (indice > 0) await new Promise((resolver) => setTimeout(resolver, INTERVALO_ENVIO_MS))
    if (usaWhatsapp(canal) && destinatario.telefone) {
      try {
        await enviarWhatsappPara(destinatario.telefone, destinatario.nome, corpo)
        whatsappEnviados += 1
      } catch (falha) {
        console.error('[comunicados] WhatsApp falhou para', destinatario.telefone, falha)
        falhas.push(destinatario.telefone)
      }
    }
    if (usaEmail(canal) && destinatario.email) {
      try {
        await enviarEmailPara(destinatario.email, destinatario.nome, assunto, corpo)
        emailEnviados += 1
      } catch (falha) {
        console.error('[comunicados] E-mail falhou para', destinatario.email, falha)
        falhas.push(destinatario.email)
      }
    }
  }

  console.info(
    `[comunicados] ${ator} enviou comunicado (${canal}): ${whatsappEnviados} WhatsApp, ${emailEnviados} e-mail, ${falhas.length} falhas.`,
  )
  return { ok: true, valor: { whatsappEnviados, emailEnviados, falhas } }
}
