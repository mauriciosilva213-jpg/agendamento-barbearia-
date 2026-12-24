import type { Servico } from '@/models/tipos'

const PALAVRAS_IGNORADAS = new Set(['de', 'da', 'do', 'e', 'com', 'completa', 'completo', 'simples'])
const MARCADORES_COMBO = /\+|\scom\s|\se\s|combo|pacote/

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function palavrasChave(nome: string): string[] {
  return normalizar(nome)
    .split(/[^a-z0-9]+/)
    .filter((palavra) => palavra.length > 2 && !PALAVRAS_IGNORADAS.has(palavra))
}

/**
 * Sugere um combo mais completo que inclua o serviço escolhido
 * (ex.: "Corte" → "Corte + Barba"). Retorna o combo mais barato entre os candidatos.
 */
export function sugerirCombo(escolhido: Servico, servicos: Servico[]): Servico | null {
  const chaves = palavrasChave(escolhido.nome)
  if (chaves.length === 0) return null

  const candidatos = servicos.filter((item) => {
    if (item.id === escolhido.id || !item.ativo || item.preco <= escolhido.preco) return false
    const nome = normalizar(item.nome)
    if (!MARCADORES_COMBO.test(nome)) return false
    return chaves.every((chave) => nome.includes(chave))
  })

  if (candidatos.length === 0) return null
  return candidatos.reduce((menor, atual) => (atual.preco < menor.preco ? atual : menor))
}
