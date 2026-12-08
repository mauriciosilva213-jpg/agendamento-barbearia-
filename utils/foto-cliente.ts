import { apenasDigitos } from '@/utils/telefone'

/**
 * Foto opcional do cliente, guardada somente no navegador (localStorage).
 * Nada é enviado ao servidor nem gravado no banco. A chave usa o telefone normalizado,
 * pois é o identificador já usado pelo app para o cliente.
 */

const PREFIXO_CHAVE = 'barbergold_foto_cliente:'
const TAMANHO_SAIDA = 256
const TAMANHO_MAXIMO_ENTRADA = 8 * 1024 * 1024
const QUALIDADE_JPEG = 0.85

export function chaveFotoCliente(telefone: string): string | null {
  const digitos = apenasDigitos(telefone)
  if (digitos.length < 10) return null
  return `${PREFIXO_CHAVE}${digitos}`
}

export function lerFotoCliente(telefone: string): string | null {
  const chave = chaveFotoCliente(telefone)
  if (!chave) return null
  try {
    return window.localStorage.getItem(chave)
  } catch {
    return null
  }
}

export function salvarFotoCliente(telefone: string, dataUrl: string): void {
  const chave = chaveFotoCliente(telefone)
  if (!chave) throw new Error('Informe um telefone válido antes de adicionar a foto.')
  try {
    window.localStorage.setItem(chave, dataUrl)
  } catch {
    throw new Error('Não foi possível guardar a foto neste navegador (armazenamento cheio).')
  }
}

export function removerFotoCliente(telefone: string): void {
  const chave = chaveFotoCliente(telefone)
  if (!chave) return
  try {
    window.localStorage.removeItem(chave)
  } catch {
    // ignora falha de leitura/escrita do storage
  }
}

/** Move a foto local quando o telefone do cliente muda. */
export function migrarFotoCliente(telefoneAntigo: string, telefoneNovo: string): void {
  const antigo = apenasDigitos(telefoneAntigo)
  const novo = apenasDigitos(telefoneNovo)
  if (!antigo || !novo || antigo === novo) return
  const foto = lerFotoCliente(antigo)
  if (!foto) return
  if (!lerFotoCliente(novo)) {
    try {
      salvarFotoCliente(novo, foto)
    } catch {
      return
    }
  }
  removerFotoCliente(antigo)
}

/** Confere a assinatura binária (magic bytes) para aceitar apenas JPEG, PNG ou WebP reais. */
async function formatoImagemPermitido(arquivo: File): Promise<boolean> {
  const cabecalho = new Uint8Array(await arquivo.slice(0, 12).arrayBuffer())
  const jpeg = cabecalho[0] === 0xff && cabecalho[1] === 0xd8 && cabecalho[2] === 0xff
  const png =
    cabecalho[0] === 0x89 &&
    cabecalho[1] === 0x50 &&
    cabecalho[2] === 0x4e &&
    cabecalho[3] === 0x47
  const texto = (inicio: number, fim: number) =>
    String.fromCharCode(...Array.from(cabecalho.slice(inicio, fim)))
  const webp = texto(0, 4) === 'RIFF' && texto(8, 12) === 'WEBP'
  return jpeg || png || webp
}

/**
 * Valida, redimensiona (recorte central 256x256) e converte a imagem para JPEG em data URL.
 * Garante tamanho pequeno para o localStorage e remove metadados EXIF (ex.: GPS) ao redesenhar.
 */
export async function processarFotoCliente(arquivo: File): Promise<string> {
  if (!arquivo.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem (JPEG, PNG ou WebP).')
  }
  if (arquivo.size > TAMANHO_MAXIMO_ENTRADA) {
    throw new Error('A imagem deve ter no máximo 8 MB.')
  }
  if (!(await formatoImagemPermitido(arquivo))) {
    throw new Error('Formato não permitido. Use JPEG, PNG ou WebP.')
  }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(arquivo)
  } catch {
    throw new Error('Não foi possível ler esta imagem. Tente outra foto.')
  }

  const lado = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - lado) / 2
  const sy = (bitmap.height - lado) / 2

  const canvas = document.createElement('canvas')
  canvas.width = TAMANHO_SAIDA
  canvas.height = TAMANHO_SAIDA
  const contexto = canvas.getContext('2d')
  if (!contexto) {
    bitmap.close()
    throw new Error('Seu navegador não permite processar a imagem.')
  }
  contexto.fillStyle = '#FFFFFF'
  contexto.fillRect(0, 0, TAMANHO_SAIDA, TAMANHO_SAIDA)
  contexto.drawImage(bitmap, sx, sy, lado, lado, 0, 0, TAMANHO_SAIDA, TAMANHO_SAIDA)
  bitmap.close()

  return canvas.toDataURL('image/jpeg', QUALIDADE_JPEG)
}
