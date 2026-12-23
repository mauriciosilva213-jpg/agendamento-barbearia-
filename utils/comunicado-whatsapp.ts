import { apenasDigitos } from '@/utils/telefone'

/** Rodapé padrão dos comunicados no WhatsApp (a palavra SAIR faz o descadastro). */
export const RODAPE_SAIR_WHATSAPP = 'Para não receber mais mensagens da BarberGold, responda SAIR.'

/** Primeiro nome para o placeholder {nome}. Sem nome, usa "tudo bem". */
export function primeiroNomeComunicado(nomeCompleto: string): string {
  const limpo = nomeCompleto.trim()
  if (!limpo) return 'tudo bem'
  return limpo.split(/\s+/)[0] ?? limpo
}

/** Texto final do WhatsApp: corpo personalizado + link do painel + rodapé SAIR. */
export function montarTextoWhatsappComunicado(
  nome: string,
  corpo: string,
  urlPainel: string,
): string {
  const texto = corpo.replaceAll('{nome}', primeiroNomeComunicado(nome)).trim()
  return [texto, '', `Acesse seu painel: ${urlPainel}/entrar`, RODAPE_SAIR_WHATSAPP].join('\n')
}

/** Link wa.me que abre a conversa com o texto já preenchido. Retorna null se o telefone for inválido. */
export function linkWhatsappComunicado(telefone: string, texto: string): string | null {
  const digitos = apenasDigitos(telefone)
  if (digitos.length < 10) return null
  const numero = digitos.startsWith('55') ? digitos : `55${digitos}`
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}
