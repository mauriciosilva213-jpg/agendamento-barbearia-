/** Textos de saudação da Maria — fonte única para widget, formulário e chat. */

export const MARIA_NOME = 'Maria'
export const MARIA_STATUS_ONLINE = 'Atendimento BarberGold · online'
export const MARIA_AVATAR = '/brand/maria-assistente.jpg'

export const SAUDACAO_IDENTIDADE = 'Oi! 👋 Eu sou a Maria, da equipe BarberGold.'

/** Prefixo curto das respostas do chat (heurística / API). */
export const SAUDACAO_RESPOSTA = 'Oi! Sou a Maria, da BarberGold.'

/** Card flutuante no site comercial (/para-barbearias, planos, cadastro…). */
export const SAUDACAO_BOAS_VINDAS_COMERCIAL =
  'Oi! 👋 Eu sou a Maria, da equipe BarberGold. Me diz seu nome que eu te ajudo a conhecer a plataforma — leva menos de 1 minuto.'

/** Card flutuante nas páginas da barbearia (agendamento /b/…). */
export const SAUDACAO_BOAS_VINDAS_BARBEARIA =
  'Oi! 👋 Eu sou a Maria, da equipe BarberGold. Posso te ajudar com serviços, preços e horários cadastrados — sem inventar vagas.'

/** Cabeçalho do formulário comercial (mesmo tom da boas-vindas). */
export const SAUDACAO_FORMULARIO = {
  eyebrow: 'Fale com a Maria',
  titulo: 'Confirme seus dados',
  descricao:
    'Revise as informações da conversa e toque em Quero ser contatado para falar com a gente no WhatsApp.',
  beneficios: ['Sem compromisso', 'Leva menos de 1 minuto'] as const,
}

/** Abertura do chat no site comercial — começa pedindo o nome. */
export const SAUDACAO_CHAT_COMERCIAL = [
  SAUDACAO_IDENTIDADE,
  'Vou te fazer umas perguntas rapidinhas pra entender sua barbearia. Leva menos de 1 minuto!',
  'Pra começar, como posso te chamar?',
] as const

export function saudacaoPrazer(nome: string): string {
  const primeiro = nome.trim().split(/\s+/)[0] || nome.trim()
  return `Prazer, ${primeiro}!`
}

export const PERGUNTA_NOME_BARBEARIA = 'Qual é o nome da sua barbearia?'
export const PERGUNTA_WHATSAPP =
  'Show! Qual é o seu WhatsApp com DDD? É por lá que nosso time vai falar com você.'
export const PERGUNTA_CIDADE = 'Anotado! E em qual cidade vocês ficam?'
export const PERGUNTA_PRIVACIDADE =
  'Última coisinha, preciso do seu ok: “Aceito receber contato e concordo com a Política de Privacidade.”'
export const PERGUNTA_PRIVACIDADE_RETRY =
  'Para seguir, preciso do seu ok. Responda “Aceito” se concorda em receber contato e com a Política de Privacidade.'

export function saudacaoPrazerComBarbearia(nome: string): string {
  return `${saudacaoPrazer(nome)} ${PERGUNTA_NOME_BARBEARIA}`
}

export function mensagemAposPrivacidade(nome: string): string {
  const primeiro = nome.trim().split(/\s+/)[0] || nome.trim()
  return `Perfeito, ${primeiro}! Vou abrir o formulário pra você confirmar e falar com a gente no WhatsApp.`
}

/** Abertura do chat nas páginas da barbearia. */
export const SAUDACAO_CHAT_BARBEARIA = [
  SAUDACAO_IDENTIDADE,
  'Posso te ajudar com o que está cadastrado aqui: serviços, preços, expediente, endereço e telefone. Não confirmo vagas nem agendo pelo chat.',
  'O que você gostaria de saber?',
] as const
