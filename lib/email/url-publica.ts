import 'server-only'

/** URL base pública do app (sem barra final). */
export function obterUrlPublicaApp(): string {
  return (process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000').replace(/\/$/, '')
}

/** URL absoluta de um asset em /public. */
export function urlAssetPublico(caminho: string): string {
  const normalizado = caminho.startsWith('/') ? caminho : `/${caminho}`
  return `${obterUrlPublicaApp()}${normalizado}`
}
