import { apenasDigitos } from '@/utils/telefone'

export function textoDivulgacaoVitrine(nomeNegocio: string, link: string) {
  const nome = nomeNegocio.trim() || 'nossa barbearia'
  return `Olá! Agende seu horário na ${nome} pelo link: ${link}`
}

export function textoHorariosLivres(params: {
  nomeNegocio: string
  link: string
  linhas: string[]
}) {
  const nome = params.nomeNegocio.trim() || 'nossa barbearia'
  const corpo =
    params.linhas.length > 0
      ? params.linhas.join('\n')
      : 'Há horários livres nesta semana.'
  return `Olá! Horários livres na ${nome}:\n\n${corpo}\n\nAgende pelo link: ${params.link}`
}

export function linkWhatsAppComTexto(texto: string, telefoneDestino?: string) {
  const digitos = telefoneDestino ? apenasDigitos(telefoneDestino) : ''
  const base = digitos ? `https://wa.me/${digitos}` : 'https://wa.me/'
  return `${base}?text=${encodeURIComponent(texto)}`
}

export async function compartilharTexto(params: {
  titulo: string
  texto: string
  url?: string
}): Promise<'compartilhado' | 'copiado' | 'falhou'> {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title: params.titulo,
        text: params.texto,
        url: params.url,
      })
      return 'compartilhado'
    }
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === 'AbortError') return 'falhou'
  }
  try {
    await navigator.clipboard.writeText(params.texto)
    return 'copiado'
  } catch {
    return 'falhou'
  }
}

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}
